import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import Wishlist from '../models/Wishlist.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { restockOrder } from './orderController.js';

const ORDER_STATUSES = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];

// @desc    Dashboard statistics
// @route   GET /api/admin/stats
export const getStats = asyncHandler(async (req, res) => {
  const [totalUsers, totalProducts, totalOrders, revenueAgg, ordersByStatus, recentOrders, lowStock] =
    await Promise.all([
      User.countDocuments({ role: 'user' }),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        { $group: { _id: null, revenue: { $sum: '$totalPrice' } } },
      ]),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Order.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name email'),
      Product.find({ stock: { $lte: 5 } }).sort({ stock: 1 }).limit(5),
    ]);

  const statusMap = ordersByStatus.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  const pendingOrders = statusMap.Processing || 0;
  const totalRevenue = revenueAgg[0]?.revenue || 0;

  const topProducts = await Order.aggregate([
    { $match: { status: { $ne: 'Cancelled' } } },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.product',
        name: { $first: '$items.name' },
        image: { $first: '$items.image' },
        sold: { $sum: '$items.quantity' },
        revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
      },
    },
    { $sort: { revenue: -1 } },
    { $limit: 5 },
  ]);

  const startOfWeek = new Date();
  startOfWeek.setHours(0, 0, 0, 0);
  startOfWeek.setDate(startOfWeek.getDate() - 6);

  const salesAgg = await Order.aggregate([
    { $match: { createdAt: { $gte: startOfWeek }, status: { $ne: 'Cancelled' } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        revenue: { $sum: '$totalPrice' },
        orders: { $sum: 1 },
      },
    },
  ]);

  const salesLookup = salesAgg.reduce((acc, item) => {
    acc[item._id] = item;
    return acc;
  }, {});

  const salesLast7Days = Array.from({ length: 7 }).map((_, index) => {
    const day = new Date(startOfWeek);
    day.setDate(startOfWeek.getDate() + index);
    const key = day.toISOString().slice(0, 10);
    return {
      date: key,
      label: day.toLocaleDateString('en-US', { weekday: 'short' }),
      revenue: salesLookup[key]?.revenue || 0,
      orders: salesLookup[key]?.orders || 0,
    };
  });

  res.json({
    totals: {
      users: totalUsers,
      products: totalProducts,
      orders: totalOrders,
      revenue: totalRevenue,
      pendingOrders,
      lowStock: lowStock.length,
    },
    ordersByStatus: ORDER_STATUSES.reduce((acc, status) => {
      acc[status] = statusMap[status] || 0;
      return acc;
    }, {}),
    recentOrders,
    lowStock,
    topProducts,
    salesLast7Days,
  });
});

// @desc    List all users with order stats
// @route   GET /api/admin/users
export const getUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).lean();

  const stats = await Order.aggregate([
    {
      $group: {
        _id: '$user',
        orderCount: { $sum: 1 },
        totalSpent: {
          $sum: { $cond: [{ $ne: ['$status', 'Cancelled'] }, '$totalPrice', 0] },
        },
      },
    },
  ]);

  const statsMap = stats.reduce((acc, item) => {
    acc[item._id.toString()] = item;
    return acc;
  }, {});

  res.json({
    users: users.map((user) => ({
      ...user,
      orderCount: statsMap[user._id.toString()]?.orderCount || 0,
      totalSpent: statsMap[user._id.toString()]?.totalSpent || 0,
    })),
  });
});

// @desc    Update a user's role
// @route   PUT /api/admin/users/:id/role
export const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;

  if (!['user', 'admin'].includes(role)) {
    res.status(400);
    throw new Error('Role must be either user or admin');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  if (user._id.toString() === req.user._id.toString()) {
    res.status(400);
    throw new Error('You cannot change your own role');
  }

  if (user.role === 'admin' && role !== 'admin') {
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount <= 1) {
      res.status(400);
      throw new Error('At least one admin account must remain');
    }
  }

  user.role = role;
  await user.save();

  res.json({ user: user.toSafeJSON(), message: `Role updated to ${role}` });
});

// @desc    Delete a user and their store data
// @route   DELETE /api/admin/users/:id
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  if (user._id.toString() === req.user._id.toString()) {
    res.status(400);
    throw new Error('You cannot delete your own account');
  }

  if (user.role === 'admin') {
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount <= 1) {
      res.status(400);
      throw new Error('At least one admin account must remain');
    }
  }

  await Promise.all([
    user.deleteOne(),
    Cart.deleteOne({ user: user._id }),
    Wishlist.deleteOne({ user: user._id }),
    Order.deleteMany({ user: user._id }),
  ]);

  res.json({ message: 'User deleted successfully' });
});

// @desc    List all orders (admin)
// @route   GET /api/admin/orders
export const getAllOrders = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && ORDER_STATUSES.includes(status)) filter.status = status;

  const orders = await Order.find(filter)
    .sort({ createdAt: -1 })
    .populate('user', 'name email');

  res.json({ orders });
});

// @desc    Update an order's status (admin)
// @route   PUT /api/admin/orders/:id/status
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  if (!ORDER_STATUSES.includes(status)) {
    res.status(400);
    throw new Error('Invalid order status');
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  if (order.status === 'Cancelled' && status !== 'Cancelled') {
    res.status(400);
    throw new Error('Cancelled orders cannot be reopened');
  }

  if (order.status === 'Delivered' && status !== 'Delivered') {
    res.status(400);
    throw new Error('Delivered orders cannot be changed');
  }

  const becomingCancelled = status === 'Cancelled' && order.status !== 'Cancelled';

  order.status = status;

  if (status === 'Delivered') {
    order.isDelivered = true;
    order.deliveredAt = new Date();
    if (order.paymentMethod === 'Cash on Delivery') {
      order.isPaid = true;
      order.paidAt = new Date();
    }
  }

  if (becomingCancelled) {
    order.cancelledAt = new Date();
  }

  await order.save();

  if (becomingCancelled) {
    await restockOrder(order);
  }

  await order.populate('user', 'name email');

  res.json({ order, message: `Order marked as ${status}` });
});
