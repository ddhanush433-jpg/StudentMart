import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) cart = await Cart.create({ user: userId, items: [] });
  return cart;
};

const populateCart = async (cart) => {
  await cart.populate('items.product');
  // Remove dangling products (deleted by an admin) defensively
  const before = cart.items.length;
  cart.items = cart.items.filter((item) => item.product);
  if (cart.items.length !== before) await cart.save();
  return cart;
};

const serialiseCart = (cart) => ({
  _id: cart._id,
  items: cart.items.map((item) => ({
    product: item.product,
    quantity: item.quantity,
  })),
});

// @desc    Get current user's cart
// @route   GET /api/cart
export const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  await populateCart(cart);
  res.json({ cart: serialiseCart(cart) });
});

// @desc    Add a product to the cart
// @route   POST /api/cart
export const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity } = req.body;
  const qty = Math.max(1, parseInt(quantity, 10) || 1);

  if (!productId) {
    res.status(400);
    throw new Error('Product id is required');
  }

  const product = await Product.findById(productId);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  if (product.stock < 1) {
    res.status(400);
    throw new Error('This product is out of stock');
  }

  const cart = await getOrCreateCart(req.user._id);
  const existing = cart.items.find((item) => item.product.toString() === productId);
  const nextQty = (existing?.quantity || 0) + qty;

  if (nextQty > product.stock) {
    res.status(400);
    throw new Error(`Only ${product.stock} unit(s) of ${product.name} available`);
  }

  if (existing) {
    existing.quantity = nextQty;
  } else {
    cart.items.push({ product: productId, quantity: qty });
  }

  await cart.save();
  await populateCart(cart);

  res.status(201).json({ cart: serialiseCart(cart), message: `${product.name} added to cart` });
});

// @desc    Update quantity of an item in the cart
// @route   PUT /api/cart/:productId
export const updateCartItem = asyncHandler(async (req, res) => {
  const quantity = parseInt(req.body.quantity, 10);

  if (!Number.isFinite(quantity) || quantity < 1) {
    res.status(400);
    throw new Error('Quantity must be at least 1');
  }

  const product = await Product.findById(req.params.productId);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  if (quantity > product.stock) {
    res.status(400);
    throw new Error(`Only ${product.stock} unit(s) of ${product.name} available`);
  }

  const cart = await getOrCreateCart(req.user._id);
  const item = cart.items.find((i) => i.product.toString() === req.params.productId);

  if (!item) {
    res.status(404);
    throw new Error('Item is not in your cart');
  }

  item.quantity = quantity;
  await cart.save();
  await populateCart(cart);

  res.json({ cart: serialiseCart(cart), message: 'Cart updated' });
});

// @desc    Remove an item from the cart
// @route   DELETE /api/cart/:productId
export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = cart.items.filter((i) => i.product.toString() !== req.params.productId);
  await cart.save();
  await populateCart(cart);
  res.json({ cart: serialiseCart(cart), message: 'Item removed from cart' });
});

// @desc    Clear the cart
// @route   DELETE /api/cart
export const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = [];
  await cart.save();
  res.json({ cart: { _id: cart._id, items: [] }, message: 'Cart cleared' });
});
