const mongoose = require('mongoose');
const Product = require('../models/Product');
const Review = require('../models/Review');
const User = require('../models/User');
const Order = require('../models/Order');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getFarmerLocationLabel = (farmer) => {
  if (!farmer) return '';
  if (farmer.village && farmer.district) return `${farmer.village}, ${farmer.district}`;
  if (farmer.district) return farmer.district;
  return farmer.address || '';
};

// @desc    Public real-time platform stats for homepage
// @route   GET /api/products/stats
// @access  Public
const getPublicStats = async (req, res, next) => {
  try {
    const approvedFarmers = await User.find({
      role: 'farmer',
      farmerApprovalStatus: 'approved',
      isActive: true
    }).select('_id district address');

    const approvedFarmerIds = approvedFarmers.map((f) => f._id);

    const [activeProducts, fulfilledOrders] = await Promise.all([
      Product.countDocuments({
        isAvailable: true,
        quantity: { $gt: 0 },
        farmer: { $in: approvedFarmerIds }
      }),
      Order.countDocuments({ orderStatus: { $nin: ['Cancelled'] } })
    ]);

    const districtSet = new Set(
      approvedFarmers
        .map((f) => (f.district || f.address || '').trim())
        .filter(Boolean)
    );

    res.json({
      stats: {
        verifiedFarmers: approvedFarmers.length,
        activeProducts,
        fulfilledOrders,
        districtsCount: districtSet.size
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Browse available agricultural products with search, location, category, price, and sort
// @route   GET /api/products
// @access  Public
const getProducts = async (req, res, next) => {
  try {
    const { search, category, location, minPrice, maxPrice, sort = 'newest', farmerId } =
      req.query;

    const approvedFarmers = await User.find({
      role: 'farmer',
      farmerApprovalStatus: 'approved',
      isActive: true
    }).select('_id name farmName district village address');

    // Collect distinct locations for the location filter dropdown
    const locationSet = new Set();
    approvedFarmers.forEach((f) => {
      if (f.district && f.district.trim()) locationSet.add(f.district.trim());
      else if (f.address && f.address.trim()) locationSet.add(f.address.trim());
    });
    const locations = Array.from(locationSet).sort((a, b) => a.localeCompare(b));

    let eligibleFarmers = approvedFarmers;

    if (location && location !== 'All' && location.trim()) {
      const locLower = location.trim().toLowerCase();
      eligibleFarmers = eligibleFarmers.filter((f) => {
        const fields = [f.district, f.village, f.address].filter(Boolean).join(' ').toLowerCase();
        return fields.includes(locLower);
      });
    }

    if (farmerId && mongoose.Types.ObjectId.isValid(farmerId)) {
      eligibleFarmers = eligibleFarmers.filter((f) => f._id.toString() === farmerId);
    }

    const eligibleFarmerIds = eligibleFarmers.map((f) => f._id);

    const filter = {
      isAvailable: true,
      farmer: { $in: eligibleFarmerIds }
    };

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) {
      filter.price = { ...(filter.price || {}), $gte: Number(minPrice) };
    }
    if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
      filter.price = { ...(filter.price || {}), $lte: Number(maxPrice) };
    }

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      const matchingFarmerIds = eligibleFarmers
        .filter((f) =>
          [f.name, f.farmName, f.district, f.village, f.address].some(
            (val) => val && regex.test(val)
          )
        )
        .map((f) => f._id);

      filter.$or = [
        { name: regex },
        { description: regex },
        ...(matchingFarmerIds.length > 0 ? [{ farmer: { $in: matchingFarmerIds } }] : [])
      ];
    }

    let sortStage = { createdAt: -1 };
    if (sort === 'price_asc') sortStage = { price: 1, createdAt: -1 };
    else if (sort === 'price_desc') sortStage = { price: -1, createdAt: -1 };
    else if (sort === 'harvest') sortStage = { harvestDate: -1, createdAt: -1 };

    const products = await Product.find(filter)
      .populate('farmer', 'name farmName phone address district village farmerApprovalStatus')
      .sort(sortStage);

    res.json({ products, locations });
  } catch (error) {
    next(error);
  }
};

// @desc    Smart price comparison across multiple approved farmers offering the same crop
// @route   GET /api/products/compare
// @access  Public
const compareProducts = async (req, res, next) => {
  try {
    const { q, location } = req.query;

    const approvedFarmers = await User.find({
      role: 'farmer',
      farmerApprovalStatus: 'approved',
      isActive: true
    }).select('_id district village address');

    let eligibleFarmers = approvedFarmers;
    if (location && location !== 'All' && location.trim()) {
      const locLower = location.trim().toLowerCase();
      eligibleFarmers = eligibleFarmers.filter((f) =>
        [f.district, f.village, f.address].filter(Boolean).join(' ').toLowerCase().includes(locLower)
      );
    }

    const filter = {
      isAvailable: true,
      quantity: { $gt: 0 },
      farmer: { $in: eligibleFarmers.map((f) => f._id) }
    };

    if (q && q.trim()) {
      filter.name = new RegExp(escapeRegex(q.trim()), 'i');
    }

    const products = await Product.find(filter)
      .populate('farmer', 'name farmName district village address phone')
      .sort({ price: 1, harvestDate: -1 });

    const groupsMap = new Map();
    for (const prod of products) {
      const key = (prod.normalizedName || prod.name || '').trim().toLowerCase();
      if (!key) continue;
      if (!groupsMap.has(key)) {
        groupsMap.set(key, []);
      }
      groupsMap.get(key).push(prod);
    }

    // Prioritize crops offered by multiple farmers, or all matching crops if user searched
    const groups = [];
    for (const [cropKey, offers] of groupsMap.entries()) {
      if (offers.length > 1 || (q && q.trim())) {
        groups.push({
          cropName: offers[0].name,
          normalizedName: cropKey,
          offersCount: offers.length,
          lowestPrice: offers[0].price,
          highestPrice: offers[offers.length - 1].price,
          offers
        });
      }
    }

    groups.sort((a, b) => b.offersCount - a.offersCount || a.cropName.localeCompare(b.cropName));

    res.json({ groups });
  } catch (error) {
    next(error);
  }
};

// @desc    Public farmer storefront profile, products, and reviews
// @route   GET /api/products/farmer/:farmerId
// @access  Public
const getPublicFarmerProfile = async (req, res, next) => {
  try {
    const { farmerId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(farmerId)) {
      return res.status(400).json({ message: 'Invalid farmer ID' });
    }

    const farmer = await User.findOne({
      _id: farmerId,
      role: 'farmer',
      farmerApprovalStatus: 'approved',
      isActive: true
    }).select('name farmName phone address district village bio createdAt');

    if (!farmer) {
      return res.status(404).json({ message: 'Approved farmer profile not found' });
    }

    const products = await Product.find({
      farmer: farmer._id,
      isAvailable: true
    })
      .populate('farmer', 'name farmName phone address district village')
      .sort({ createdAt: -1 });

    const productIds = products.map((p) => p._id);
    const reviews = await Review.find({ product: { $in: productIds } })
      .populate('customer', 'name')
      .populate('product', 'name')
      .sort({ createdAt: -1 })
      .limit(15);

    const averageRating =
      reviews.length > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
        : 0;

    res.json({
      farmer: {
        ...farmer.toObject(),
        locationLabel: getFarmerLocationLabel(farmer)
      },
      products,
      reviews,
      averageRating,
      reviewCount: reviews.length
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product details with reviews and multi-farmer price comparisons
// @route   GET /api/products/:id
// @access  Public
const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const product = await Product.findById(id).populate(
      'farmer',
      'name farmName email phone address district village bio farmerApprovalStatus isActive'
    );

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const normalized = (product.normalizedName || product.name || '').trim().toLowerCase();

    const approvedFarmers = await User.find({
      role: 'farmer',
      farmerApprovalStatus: 'approved',
      isActive: true
    }).select('_id');

    const [reviews, comparisons] = await Promise.all([
      Review.find({ product: id }).populate('customer', 'name').sort({ createdAt: -1 }),
      normalized
        ? Product.find({
            normalizedName: normalized,
            isAvailable: true,
            quantity: { $gt: 0 },
            farmer: { $in: approvedFarmers.map((f) => f._id) }
          })
            .populate('farmer', 'name farmName district village address')
            .sort({ price: 1, harvestDate: -1 })
        : Promise.resolve([])
    ]);

    const averageRating =
      reviews.length > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
        : 0;

    res.json({
      product,
      reviews,
      comparisons,
      averageRating,
      reviewCount: reviews.length
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create or update product review by a customer
// @route   POST /api/products/:id/reviews
// @access  Private (Customer)
const addProductReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const numericRating = Number(rating);
    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    if (!comment || !comment.trim()) {
      return res.status(400).json({ message: 'Review comment is required' });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const existingReview = await Review.findOne({
      customer: req.user._id,
      product: id
    });

    if (existingReview) {
      existingReview.rating = numericRating;
      existingReview.comment = comment.trim();
      await existingReview.save();

      const updatedReview = await existingReview.populate('customer', 'name');
      return res.json({
        message: 'Review updated successfully',
        review: updatedReview
      });
    }

    const review = await Review.create({
      customer: req.user._id,
      product: id,
      rating: numericRating,
      comment: comment.trim()
    });

    const populatedReview = await review.populate('customer', 'name');
    res.status(201).json({
      message: 'Review submitted successfully',
      review: populatedReview
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicStats,
  getProducts,
  compareProducts,
  getPublicFarmerProfile,
  getProductById,
  addProductReview
};
