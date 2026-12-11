import Wishlist from '../models/Wishlist.js';
import Product from '../models/Product.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const getOrCreateWishlist = async (userId) => {
  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) wishlist = await Wishlist.create({ user: userId, products: [] });
  return wishlist;
};

// @desc    Get current user's wishlist
// @route   GET /api/wishlist
export const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await getOrCreateWishlist(req.user._id);

  await wishlist.populate('products');
  wishlist.products = wishlist.products.filter(Boolean);
  await wishlist.save();

  res.json({ wishlist });
});

// @desc    Toggle a product in the wishlist
// @route   POST /api/wishlist/:productId
export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const product = await Product.findById(productId);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  const wishlist = await getOrCreateWishlist(req.user._id);
  const index = wishlist.products.findIndex((id) => id.toString() === productId);

  let added;
  if (index >= 0) {
    wishlist.products.splice(index, 1);
    added = false;
  } else {
    wishlist.products.push(productId);
    added = true;
  }

  await wishlist.save();
  await wishlist.populate('products');

  res.json({
    wishlist,
    added,
    message: added ? `${product.name} added to wishlist` : `${product.name} removed from wishlist`,
  });
});

// @desc    Remove a product from the wishlist
// @route   DELETE /api/wishlist/:productId
export const removeFromWishlist = asyncHandler(async (req, res) => {
  const wishlist = await getOrCreateWishlist(req.user._id);

  wishlist.products = wishlist.products.filter(
    (id) => id.toString() !== req.params.productId
  );
  await wishlist.save();
  await wishlist.populate('products');

  res.json({ wishlist, message: 'Removed from wishlist' });
});
