import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const FREE_SHIPPING_THRESHOLD = 499;
const SHIPPING_FEE = 49;
const PAYMENT_METHODS = ['Card', 'UPI', 'Cash on Delivery'];
const SHIPPING_FIELDS = ['fullName', 'phone', 'line1', 'city', 'state', 'postalCode'];
const PIN_REGEX = /^\d{6}$/;
const NOMINATIM_ENDPOINT = 'https://nominatim.openstreetmap.org/reverse';
const GEOCODE_USER_AGENT = 'StudentMart/1.0 (support@studentmart.com)';

const round2 = (num) => Math.round(num * 100) / 100;

const pickText = (...values) =>
  values.find((value) => typeof value === 'string' && value.trim())?.trim() || '';

const trimText = (value) => (typeof value === 'string' ? value.trim() : '');

export const restockOrder = async (order) => {
  if (!order) return;
  await Promise.all(
    order.items.map((item) =>
      Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } }).catch(
        () => null
      )
    )
  );
};

// @desc    Resolve coordinates into a delivery address
// @route   GET /api/orders/geocode?lat=..&lng=..
export const reverseGeocode = asyncHandler(async (req, res) => {
  const latitude = Number(req.query.lat);
  const longitude = Number(req.query.lng);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    res.status(400);
    throw new Error('Valid latitude and longitude are required');
  }

  const url = new URL(NOMINATIM_ENDPOINT);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('lat', String(latitude));
  url.searchParams.set('lon', String(longitude));
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('accept-language', 'en');

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': GEOCODE_USER_AGENT,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(9000),
    });

    if (!response.ok) {
      throw new Error(`Geocoder responded with ${response.status}`);
    }

    const data = await response.json();
    const address = data.address || {};
    const houseNumber = pickText(address.house_number);
    const street = pickText(
      address.road,
      address.pedestrian,
      address.footway,
      address.path,
      address.residential
    );
    const area = pickText(
      address.neighbourhood,
      address.suburb,
      address.quarter,
      address.city_district,
      address.residential,
      address.village
    );
    const city = pickText(
      address.city,
      address.town,
      address.municipality,
      address.village,
      address.county
    );
    const state = pickText(address.state, address.state_district, address.county);
    const postalCode = pickText(address.postcode);

    res.json({
      location: {
        latitude,
        longitude,
        houseNumber,
        street,
        area,
        city,
        state,
        postalCode,
        country: pickText(address.country) || 'India',
        displayName: pickText(data.display_name),
      },
    });
  } catch (error) {
    console.error('Reverse geocode failed:', error.message);
    res.status(502);
    throw new Error('Could not resolve your location. Please enter the address manually.');
  }
});

// @desc    Place an order from the current cart
// @route   POST /api/orders
export const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress = {}, paymentMethod } = req.body;

  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    res.status(400);
    throw new Error('Please select a valid payment method');
  }

  const houseNumber = trimText(shippingAddress.houseNumber);
  const street = trimText(shippingAddress.street);
  const area = trimText(shippingAddress.area);
  const line1 =
    trimText(shippingAddress.line1) ||
    [houseNumber, street, area].filter(Boolean).join(', ');

  const normalizedAddress = {
    fullName: trimText(shippingAddress.fullName),
    phone: trimText(shippingAddress.phone),
    houseNumber,
    street,
    area,
    line1,
    city: trimText(shippingAddress.city),
    state: trimText(shippingAddress.state),
    postalCode: trimText(shippingAddress.postalCode),
    country: trimText(shippingAddress.country) || 'India',
  };

  const missingField = SHIPPING_FIELDS.find((field) => !normalizedAddress[field]);
  if (missingField) {
    res.status(400);
    throw new Error('Please complete all required shipping address fields');
  }

  if (!PIN_REGEX.test(normalizedAddress.postalCode)) {
    res.status(400);
    throw new Error('Please enter a valid 6-digit PIN code');
  }

  const phoneDigits = normalizedAddress.phone.replace(/\D/g, '');
  if (phoneDigits.length < 10 || phoneDigits.length > 13) {
    res.status(400);
    throw new Error('Please enter a valid phone number');
  }

  const hasLatitude =
    shippingAddress.latitude !== undefined &&
    shippingAddress.latitude !== null &&
    shippingAddress.latitude !== '';
  const hasLongitude =
    shippingAddress.longitude !== undefined &&
    shippingAddress.longitude !== null &&
    shippingAddress.longitude !== '';

  let latitude = null;
  let longitude = null;

  if (hasLatitude || hasLongitude) {
    latitude = Number(shippingAddress.latitude);
    longitude = Number(shippingAddress.longitude);
    if (
      !hasLatitude ||
      !hasLongitude ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    ) {
      res.status(400);
      throw new Error('Invalid delivery location');
    }
  }

  const locationSource =
    shippingAddress.locationSource === 'Current Location' ? 'Current Location' : 'Manual';

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
  const cartItems = (cart?.items || []).filter((item) => item.product);

  if (!cartItems.length) {
    res.status(400);
    throw new Error('Your cart is empty');
  }

  const items = [];
  let itemsPrice = 0;

  for (const item of cartItems) {
    const product = item.product;
    if (item.quantity > product.stock) {
      res.status(400);
      throw new Error(
        product.stock === 0
          ? `${product.name} is out of stock`
          : `Only ${product.stock} unit(s) of ${product.name} available`
      );
    }

    items.push({
      product: product._id,
      name: product.name,
      image: product.image,
      price: product.price,
      quantity: item.quantity,
    });
    itemsPrice += product.price * item.quantity;
  }

  itemsPrice = round2(itemsPrice);
  const shippingPrice = itemsPrice >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const totalPrice = round2(itemsPrice + shippingPrice);
  const paidOnline = paymentMethod === 'Card' || paymentMethod === 'UPI';

  const order = await Order.create({
    user: req.user._id,
    items,
    shippingAddress: {
      ...normalizedAddress,
      latitude,
      longitude,
      locationSource,
    },
    paymentMethod,
    itemsPrice,
    shippingPrice,
    totalPrice,
    isPaid: paidOnline,
    paidAt: paidOnline ? new Date() : undefined,
    status: 'Processing',
  });

  // Decrement stock safely: only update docs that still have enough stock.
  await Promise.all(
    items.map((item) =>
      Product.updateOne(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } }
      )
    )
  );

  if (cart) {
    cart.items = [];
    await cart.save();
  }

  res.status(201).json({
    order,
    message: paidOnline
      ? 'Payment successful and order placed'
      : 'Order placed successfully. Pay on delivery.',
  });
});

// @desc    Get logged-in user's orders
// @route   GET /api/orders/mine
export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ orders });
});

// @desc    Get single order (owner or admin)
// @route   GET /api/orders/:id
export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  const isOwner = order.user?._id?.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('You are not allowed to view this order');
  }

  res.json({ order });
});

// @desc    Cancel an order (owner or admin)
// @route   PUT /api/orders/:id/cancel
export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  const isOwner = order.user.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('You are not allowed to cancel this order');
  }

  if (order.status === 'Delivered') {
    res.status(400);
    throw new Error('Delivered orders cannot be cancelled');
  }

  if (order.status === 'Shipped') {
    res.status(400);
    throw new Error('Shipped orders cannot be cancelled. Please contact support.');
  }

  if (order.status === 'Cancelled') {
    res.status(400);
    throw new Error('Order is already cancelled');
  }

  order.status = 'Cancelled';
  order.cancelledAt = new Date();
  await order.save();
  await restockOrder(order);

  res.json({ order, message: 'Order cancelled successfully' });
});
