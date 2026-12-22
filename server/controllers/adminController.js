const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');

// @desc    Get admin dashboard summary metrics
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
const getAdminDashboard = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalFarmers,
      pendingFarmersCount,
      totalProducts,
      totalOrders,
      revenueAggregation
    ] = await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      User.countDocuments({ role: 'farmer' }),
      User.countDocuments({ role: 'farmer', farmerApprovalStatus: 'pending' }),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'Cancelled' } } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$totalAmount' },
            deliveredRevenue: {
              $sum: {
                $cond: [{ $eq: ['$orderStatus', 'Delivered'] }, '$totalAmount', 0]
              }
            }
          }
        }
      ])
    ]);

    const revenueSummary = revenueAggregation[0] || { totalRevenue: 0, deliveredRevenue: 0 };

    res.json({
      stats: {
        totalUsers,
        totalFarmers,
        pendingFarmersCount,
        totalProducts,
        totalOrders,
        totalRevenue: Number((revenueSummary.totalRevenue || 0).toFixed(2)),
        deliveredRevenue: Number((revenueSummary.deliveredRevenue || 0).toFixed(2))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all farmer accounts
// @route   GET /api/admin/farmers
// @access  Private (Admin)
const getAllFarmers = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = { role: 'farmer' };
    if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      filter.farmerApprovalStatus = status;
    }

    const farmers = await User.find(filter).select('-password').sort({ createdAt: -1 });
    res.json({ farmers });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve a farmer registration
// @route   PUT /api/admin/farmers/:id/approve
// @access  Private (Admin)
const approveFarmer = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid farmer ID' });
    }

    const farmer = await User.findOne({ _id: id, role: 'farmer' }).select('-password');
    if (!farmer) {
      return res.status(404).json({ message: 'Farmer not found' });
    }

    farmer.farmerApprovalStatus = 'approved';
    await farmer.save();

    res.json({
      message: `Farmer "${farmer.name}" approved successfully`,
      farmer
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject a farmer registration
// @route   PUT /api/admin/farmers/:id/reject
// @access  Private (Admin)
const rejectFarmer = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid farmer ID' });
    }

    const farmer = await User.findOne({ _id: id, role: 'farmer' }).select('-password');
    if (!farmer) {
      return res.status(404).json({ message: 'Farmer not found' });
    }

    farmer.farmerApprovalStatus = 'rejected';
    await farmer.save();

    res.json({
      message: `Farmer "${farmer.name}" rejected`,
      farmer
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all registered users
// @route   GET /api/admin/users
// @access  Private (Admin)
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ users });
  } catch (error) {
    next(error);
  }
};

// @desc    Activate or deactivate a user account
// @route   PUT /api/admin/users/:id/status
// @access  Private (Admin)
const updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    if (id === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot deactivate your own admin account' });
    }

    const user = await User.findById(id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(403).json({ message: 'Cannot change status of an administrator account' });
    }

    const nextStatus =
      req.body.isActive !== undefined ? Boolean(req.body.isActive) : !user.isActive;
    user.isActive = nextStatus;
    await user.save();

    res.json({
      message: `User "${user.name}" ${user.isActive ? 'activated' : 'deactivated'}`,
      user
    });
  } catch (error) {
    next(error);
  }
};

// @desc    View all products across the platform
// @route   GET /api/admin/products
// @access  Private (Admin)
const getAllProductsAdmin = async (req, res, next) => {
  try {
    const products = await Product.find()
      .populate('farmer', 'name email farmerApprovalStatus isActive')
      .sort({ createdAt: -1 });

    res.json({ products });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle or set product availability
// @route   PUT /api/admin/products/:id/availability
// @access  Private (Admin)
const updateProductAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const product = await Product.findById(id).populate('farmer', 'name email');
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const nextAvailability =
      req.body.isAvailable !== undefined ? Boolean(req.body.isAvailable) : !product.isAvailable;
    product.isAvailable = nextAvailability;
    await product.save();

    res.json({
      message: `Product "${product.name}" marked as ${product.isAvailable ? 'available' : 'unavailable'}`,
      product
    });
  } catch (error) {
    next(error);
  }
};

// @desc    View all orders across the platform
// @route   GET /api/admin/orders
// @access  Private (Admin)
const getAllOrdersAdmin = async (req, res, next) => {
  try {
    const orders = await Order.find()
      .populate('customer', 'name email phone')
      .populate('farmer', 'name email phone')
      .sort({ createdAt: -1 });

    res.json({ orders });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminDashboard,
  getAllFarmers,
  approveFarmer,
  rejectFarmer,
  getAllUsers,
  updateUserStatus,
  getAllProductsAdmin,
  updateProductAvailability,
  getAllOrdersAdmin
};
