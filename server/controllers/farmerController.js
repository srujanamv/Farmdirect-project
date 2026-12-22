const mongoose = require('mongoose');
const Product = require('../models/Product');
const Order = require('../models/Order');

// @desc    Get farmer's own products
// @route   GET /api/farmer/products
// @access  Private (Farmer)
const getFarmerProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ farmer: req.user._id }).sort({ createdAt: -1 });
    res.json({ products });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a new product (approved farmers only)
// @route   POST /api/farmer/products
// @access  Private (Approved Farmer)
const createFarmerProduct = async (req, res, next) => {
  try {
    const { name, description, price, quantity, unit, category, image, isAvailable, harvestDate } =
      req.body;

    if (!name || !description || price === undefined || quantity === undefined || !category) {
      return res.status(400).json({
        message: 'Name, description, price, quantity, and category are required'
      });
    }

    const numericPrice = Number(price);
    const numericQuantity = Number(quantity);

    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      return res.status(400).json({ message: 'Price must be a non-negative number' });
    }

    if (Number.isNaN(numericQuantity) || numericQuantity < 0) {
      return res.status(400).json({ message: 'Quantity must be a non-negative number' });
    }

    const product = await Product.create({
      name: name.trim(),
      description: description.trim(),
      price: numericPrice,
      quantity: numericQuantity,
      unit: unit || 'kg',
      category,
      image: image ? image.trim() : '',
      farmer: req.user._id,
      isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : numericQuantity > 0,
      ...(harvestDate ? { harvestDate: new Date(harvestDate) } : {})
    });

    res.status(201).json({
      message: 'Product added successfully',
      product
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update farmer's product
// @route   PUT /api/farmer/products/:id
// @access  Private (Approved Farmer)
const updateFarmerProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only update your own products' });
    }

    const { name, description, price, quantity, unit, category, image, isAvailable, harvestDate } =
      req.body;

    if (price !== undefined && (Number.isNaN(Number(price)) || Number(price) < 0)) {
      return res.status(400).json({ message: 'Price must be a non-negative number' });
    }

    if (quantity !== undefined && (Number.isNaN(Number(quantity)) || Number(quantity) < 0)) {
      return res.status(400).json({ message: 'Quantity must be a non-negative number' });
    }

    if (name !== undefined) product.name = name.trim();
    if (description !== undefined) product.description = description.trim();
    if (price !== undefined) product.price = Number(price);
    if (quantity !== undefined) product.quantity = Number(quantity);
    if (unit !== undefined) product.unit = unit;
    if (category !== undefined) product.category = category;
    if (image !== undefined) product.image = image.trim();
    if (isAvailable !== undefined) product.isAvailable = Boolean(isAvailable);
    if (harvestDate) product.harvestDate = new Date(harvestDate);

    const updatedProduct = await product.save();
    res.json({
      message: 'Product updated successfully',
      product: updatedProduct
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete farmer's product
// @route   DELETE /api/farmer/products/:id
// @access  Private (Approved Farmer)
const deleteFarmerProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own products' });
    }

    await product.deleteOne();
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get orders containing the logged-in farmer's products
// @route   GET /api/farmer/orders
// @access  Private (Farmer)
const getFarmerOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ farmer: req.user._id })
      .populate('customer', 'name email phone address')
      .populate('items.product', 'name category unit')
      .sort({ createdAt: -1 });

    const totalRevenue = orders
      .filter((o) => o.orderStatus !== 'Cancelled')
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    const deliveredRevenue = orders
      .filter((o) => o.orderStatus === 'Delivered')
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    res.json({
      orders,
      salesStats: {
        totalOrders: orders.length,
        pendingOrders: orders.filter((o) => o.orderStatus === 'Pending').length,
        deliveredOrders: orders.filter((o) => o.orderStatus === 'Delivered').length,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        deliveredRevenue: Number(deliveredRevenue.toFixed(2))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update order fulfilment status
// @route   PUT /api/farmer/orders/:id/status
// @access  Private (Farmer)
const updateFarmerOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { orderStatus, paymentStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }

    const allowedStatuses = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
    if (orderStatus && !allowedStatuses.includes(orderStatus)) {
      return res.status(400).json({ message: 'Invalid order status value' });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only manage orders for your own farm products' });
    }

    if (orderStatus) {
      order.orderStatus = orderStatus;
      if (orderStatus === 'Delivered' && !paymentStatus) {
        order.paymentStatus = 'Paid';
      }
    }

    if (paymentStatus && ['Pending', 'Paid', 'Failed'].includes(paymentStatus)) {
      order.paymentStatus = paymentStatus;
    }

    const updatedOrder = await order.save();
    await updatedOrder.populate('customer', 'name email phone address');

    res.json({
      message: 'Order status updated successfully',
      order: updatedOrder
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get comprehensive farmer analytics & insights (6-month trend, top products, low stock)
// @route   GET /api/farmer/analytics
// @access  Private (Farmer)
const getFarmerAnalytics = async (req, res, next) => {
  try {
    const [products, orders] = await Promise.all([
      Product.find({ farmer: req.user._id }).sort({ createdAt: -1 }),
      Order.find({ farmer: req.user._id })
        .populate('customer', 'name email phone')
        .sort({ createdAt: -1 })
    ]);

    const activeProducts = products.filter((p) => p.isAvailable && p.quantity > 0);
    const lowStockProducts = products.filter((p) => p.quantity > 0 && p.quantity <= 10);

    const nonCancelledOrders = orders.filter((o) => o.orderStatus !== 'Cancelled');
    const deliveredOrders = orders.filter((o) => o.orderStatus === 'Delivered');
    const pendingOrders = orders.filter((o) =>
      ['Pending', 'Confirmed', 'Shipped'].includes(o.orderStatus)
    );

    const totalRevenue = nonCancelledOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const deliveredRevenue = deliveredOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);

    // 6-month revenue & order trend
    const now = new Date();
    const monthBuckets = [];
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const label = dt.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
      monthBuckets.push({ key, label, revenue: 0, orders: 0 });
    }

    const bucketMap = new Map(monthBuckets.map((b) => [b.key, b]));
    for (const order of nonCancelledOrders) {
      const d = new Date(order.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket.revenue = Number((bucket.revenue + Number(order.totalAmount || 0)).toFixed(2));
        bucket.orders += 1;
      }
    }

    // Top-selling products
    const productStatsMap = new Map();
    for (const order of nonCancelledOrders) {
      for (const item of order.items) {
        const key = item.name;
        if (!productStatsMap.has(key)) {
          productStatsMap.set(key, {
            name: item.name,
            unit: item.unit || 'kg',
            qtySold: 0,
            revenue: 0
          });
        }
        const entry = productStatsMap.get(key);
        entry.qtySold += Number(item.quantity || 0);
        entry.revenue = Number((entry.revenue + Number(item.price || 0) * Number(item.quantity || 0)).toFixed(2));
      }
    }

    const topProducts = Array.from(productStatsMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    res.json({
      analytics: {
        totalProducts: products.length,
        activeProducts: activeProducts.length,
        lowStockCount: lowStockProducts.length,
        lowStockProducts: lowStockProducts.map((p) => ({
          _id: p._id,
          name: p.name,
          quantity: p.quantity,
          unit: p.unit || 'kg'
        })),
        totalOrders: orders.length,
        pendingOrders: pendingOrders.length,
        completedOrders: deliveredOrders.length,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        deliveredRevenue: Number(deliveredRevenue.toFixed(2)),
        monthlyChart: monthBuckets,
        topProducts,
        recentTransactions: orders.slice(0, 6)
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getFarmerProducts,
  createFarmerProduct,
  updateFarmerProduct,
  deleteFarmerProduct,
  getFarmerOrders,
  updateFarmerOrderStatus,
  getFarmerAnalytics
};
