const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

const populateCart = async (cart) => {
  return cart.populate({
    path: 'items.product',
    select: 'name price quantity unit category image isAvailable farmer',
    populate: {
      path: 'farmer',
      select: 'name farmName address district village'
    }
  });
};

// @desc    Get current customer's cart
// @route   GET /api/cart
// @access  Private (Customer)
const getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    await populateCart(cart);
    // Filter out items whose underlying product was deleted
    const validItems = cart.items.filter((item) => item.product !== null);
    if (validItems.length !== cart.items.length) {
      cart.items = validItems;
      await cart.save();
    }

    res.json({ cart });
  } catch (error) {
    next(error);
  }
};

// @desc    Add product to cart
// @route   POST /api/cart
// @access  Private (Customer)
const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Valid productId is required' });
    }

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ message: 'Quantity must be a positive whole number' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (!product.isAvailable || product.quantity < 1) {
      return res.status(400).json({ message: 'This product is currently unavailable' });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    const existingItem = cart.items.find(
      (item) => item.product.toString() === productId.toString()
    );

    const newQuantity = existingItem ? existingItem.quantity + qty : qty;
    if (newQuantity > product.quantity) {
      return res.status(400).json({
        message: `Only ${product.quantity} unit(s) available in stock`
      });
    }

    if (existingItem) {
      existingItem.quantity = newQuantity;
    } else {
      cart.items.push({ product: product._id, quantity: qty });
    }

    await cart.save();
    await populateCart(cart);

    res.status(200).json({
      message: 'Product added to cart',
      cart
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update cart item quantity
// @route   PUT /api/cart/:itemId
// @access  Private (Customer)
const updateCartItem = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const { quantity } = req.body;

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ message: 'Quantity must be at least 1' });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    const item = cart.items.find(
      (entry) => entry._id.toString() === itemId || entry.product.toString() === itemId
    );

    if (!item) {
      return res.status(404).json({ message: 'Cart item not found' });
    }

    const product = await Product.findById(item.product);
    if (!product || !product.isAvailable) {
      return res.status(400).json({ message: 'Product is no longer available' });
    }

    if (qty > product.quantity) {
      return res.status(400).json({
        message: `Only ${product.quantity} unit(s) available in stock`
      });
    }

    item.quantity = qty;
    await cart.save();
    await populateCart(cart);

    res.json({
      message: 'Cart updated',
      cart
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove item from cart
// @route   DELETE /api/cart/:itemId
// @access  Private (Customer)
const removeCartItem = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    const initialLength = cart.items.length;
    cart.items = cart.items.filter(
      (entry) => entry._id.toString() !== itemId && entry.product.toString() !== itemId
    );

    if (cart.items.length === initialLength) {
      return res.status(404).json({ message: 'Cart item not found' });
    }

    await cart.save();
    await populateCart(cart);

    res.json({
      message: 'Item removed from cart',
      cart
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem
};
