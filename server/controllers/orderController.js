const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');

// @desc    Place order from cart (grouped by farmer so each farmer fulfils their own order)
// @route   POST /api/orders
// @access  Private (Customer)
const placeOrder = async (req, res, next) => {
  try {
    const { deliveryAddress, paymentMethod = 'Cash on Delivery' } = req.body;

    const finalAddress = (deliveryAddress || req.user.address || '').trim();
    if (!finalAddress) {
      return res.status(400).json({ message: 'Delivery address is required to place an order' });
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty' });
    }

    const validItems = cart.items.filter((item) => item.product !== null);
    if (validItems.length === 0) {
      return res.status(400).json({ message: 'No valid products found in your cart' });
    }

    // Validate stock and availability for every item before creating orders
    for (const item of validItems) {
      const product = item.product;
      if (!product.isAvailable) {
        return res.status(400).json({
          message: `"${product.name}" is currently unavailable. Please remove it from your cart.`
        });
      }
      if (item.quantity > product.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for "${product.name}". Only ${product.quantity} left.`
        });
      }
    }

    // Group items by farmer ID
    const itemsByFarmer = new Map();
    for (const item of validItems) {
      const farmerId = item.product.farmer.toString();
      if (!itemsByFarmer.has(farmerId)) {
        itemsByFarmer.set(farmerId, []);
      }
      itemsByFarmer.get(farmerId).push(item);
    }

    const createdOrders = [];

    for (const [farmerId, farmerItems] of itemsByFarmer.entries()) {
      const orderItems = farmerItems.map((item) => ({
        product: item.product._id,
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity,
        unit: item.product.unit || 'kg',
        image: item.product.image || ''
      }));

      const totalAmount = orderItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );

      const order = await Order.create({
        customer: req.user._id,
        items: orderItems,
        farmer: farmerId,
        totalAmount: Number(totalAmount.toFixed(2)),
        deliveryAddress: finalAddress,
        paymentMethod: paymentMethod === 'Cash on Delivery' ? 'Cash on Delivery' : 'Cash on Delivery',
        paymentStatus: 'Pending',
        orderStatus: 'Pending'
      });

      // Decrement stock for purchased products
      for (const item of farmerItems) {
        const product = await Product.findById(item.product._id);
        if (product) {
          product.quantity = Math.max(0, product.quantity - item.quantity);
          if (product.quantity === 0) {
            product.isAvailable = false;
          }
          await product.save();
        }
      }

      await order.populate('farmer', 'name email phone address');
      createdOrders.push(order);
    }

    // Clear customer's cart
    cart.items = [];
    await cart.save();

    res.status(201).json({
      message: 'Order placed successfully',
      orders: createdOrders
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged-in customer's previous orders
// @route   GET /api/orders/my
// @access  Private (Customer)
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ customer: req.user._id })
      .populate('farmer', 'name farmName phone address district village')
      .populate('items.product', 'name category image unit')
      .sort({ createdAt: -1 });

    const activeOrders = orders.filter((o) =>
      ['Pending', 'Confirmed', 'Shipped'].includes(o.orderStatus)
    ).length;
    const deliveredOrders = orders.filter((o) => o.orderStatus === 'Delivered').length;
    const nonCancelled = orders.filter((o) => o.orderStatus !== 'Cancelled');
    const totalSpent = nonCancelled.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    const categoryMap = new Map();
    const farmMap = new Map();

    for (const ord of nonCancelled) {
      if (ord.farmer) {
        const fid = ord.farmer._id.toString();
        if (!farmMap.has(fid)) {
          farmMap.set(fid, {
            farmerId: fid,
            name: ord.farmer.farmName || ord.farmer.name,
            location: ord.farmer.district || ord.farmer.address || '',
            orderCount: 0,
            totalSpent: 0
          });
        }
        const fEntry = farmMap.get(fid);
        fEntry.orderCount += 1;
        fEntry.totalSpent = Number((fEntry.totalSpent + Number(ord.totalAmount || 0)).toFixed(2));
      }

      for (const item of ord.items) {
        const cat = item.product?.category || 'Produce';
        const lineTotal = Number(item.price || 0) * Number(item.quantity || 0);
        categoryMap.set(cat, Number(((categoryMap.get(cat) || 0) + lineTotal).toFixed(2)));
      }
    }

    const categoryBreakdown = Array.from(categoryMap.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    const topFarms = Array.from(farmMap.values())
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 4);

    res.json({
      orders,
      customerInsights: {
        totalOrders: orders.length,
        activeOrders,
        deliveredOrders,
        totalSpent: Number(totalSpent.toFixed(2)),
        categoryBreakdown,
        topFarms
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  placeOrder,
  getMyOrders
};
