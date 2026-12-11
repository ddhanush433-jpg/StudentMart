import Product, { CATEGORIES } from '../models/Product.js';
import Cart from '../models/Cart.js';
import Wishlist from '../models/Wishlist.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const escapeRegex = (text = '') => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseNumber = (value, fallback) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
};

const normalizeHighlights = (highlights) => {
  if (Array.isArray(highlights)) {
    return highlights.map((h) => String(h).trim()).filter(Boolean);
  }
  if (typeof highlights === 'string') {
    return highlights
      .split('\n')
      .map((h) => h.trim())
      .filter(Boolean);
  }
  return [];
};

// @desc    Get products with search, filters, sorting & pagination
// @route   GET /api/products
export const getProducts = asyncHandler(async (req, res) => {
  const {
    keyword = '',
    category = '',
    minPrice,
    maxPrice,
    sort = 'newest',
    featured,
    inStock,
  } = req.query;

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(60, Math.max(1, parseInt(req.query.limit, 10) || 12));

  const filter = {};

  if (keyword.trim()) {
    const rx = new RegExp(escapeRegex(keyword.trim()), 'i');
    filter.$or = [{ name: rx }, { description: rx }, { category: rx }, { brand: rx }];
  }

  if (category && CATEGORIES.includes(category)) {
    filter.category = category;
  }

  const min = parseNumber(minPrice, null);
  const max = parseNumber(maxPrice, null);
  if (min !== null || max !== null) {
    filter.price = {};
    if (min !== null) filter.price.$gte = min;
    if (max !== null) filter.price.$lte = max;
  }

  if (featured === 'true') filter.featured = true;
  if (inStock === 'true') filter.stock = { $gt: 0 };

  const sortOptions = {
    newest: { createdAt: -1 },
    'price-asc': { price: 1 },
    'price-desc': { price: -1 },
    rating: { rating: -1, numReviews: -1 },
    popular: { numReviews: -1 },
    name: { name: 1 },
  };

  const total = await Product.countDocuments(filter);
  const products = await Product.find(filter)
    .sort(sortOptions[sort] || sortOptions.newest)
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({
    products,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    total,
  });
});

// @desc    Get category counts for the storefront
// @route   GET /api/products/categories
export const getCategories = asyncHandler(async (req, res) => {
  const counts = await Product.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);

  const countMap = counts.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  res.json({
    categories: CATEGORIES.map((name) => ({ name, count: countMap[name] || 0 })),
  });
});

// @desc    Get a single product
// @route   GET /api/products/:id
export const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  res.json({ product });
});

// @desc    Create a product (admin)
// @route   POST /api/products
export const createProduct = asyncHandler(async (req, res) => {
  const { name, description, price, oldPrice, category, image, brand, stock, featured, highlights } =
    req.body;

  const product = await Product.create({
    name,
    description,
    price: parseNumber(price, 0),
    oldPrice: parseNumber(oldPrice, 0),
    category,
    image,
    brand: brand?.trim() || 'Student Mart',
    stock: parseNumber(stock, 0),
    featured: Boolean(featured),
    highlights: normalizeHighlights(highlights),
  });

  res.status(201).json({ product, message: 'Product created successfully' });
});

// @desc    Update a product (admin)
// @route   PUT /api/products/:id
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  const { name, description, price, oldPrice, category, image, brand, stock, featured, highlights } =
    req.body;

  if (name !== undefined) product.name = name;
  if (description !== undefined) product.description = description;
  if (price !== undefined) product.price = parseNumber(price, product.price);
  if (oldPrice !== undefined) product.oldPrice = parseNumber(oldPrice, product.oldPrice);
  if (category !== undefined) product.category = category;
  if (image !== undefined) product.image = image;
  if (brand !== undefined) product.brand = brand?.trim() || 'Student Mart';
  if (stock !== undefined) product.stock = parseNumber(stock, product.stock);
  if (featured !== undefined) product.featured = Boolean(featured);
  if (highlights !== undefined) product.highlights = normalizeHighlights(highlights);

  const updated = await product.save();

  res.json({ product: updated, message: 'Product updated successfully' });
});

// @desc    Delete a product (admin)
// @route   DELETE /api/products/:id
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  await Promise.all([
    product.deleteOne(),
    Cart.updateMany({}, { $pull: { items: { product: product._id } } }),
    Wishlist.updateMany({}, { $pull: { products: product._id } }),
  ]);

  res.json({ message: 'Product deleted successfully' });
});
