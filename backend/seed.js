import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Product from './models/Product.js';
import Cart from './models/Cart.js';
import Wishlist from './models/Wishlist.js';
import Order from './models/Order.js';
import { seedUsers, seedProducts } from './data/seedData.js';

const run = async () => {
  try {
    await connectDB();

    console.log('🧹 Clearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      Cart.deleteMany({}),
      Wishlist.deleteMany({}),
      Order.deleteMany({}),
    ]);

    console.log('👤 Creating demo users...');
    for (const user of seedUsers) {
      await User.create(user);
    }

    console.log('🛍️  Inserting products...');
    await Product.insertMany(seedProducts);

    console.log('\n✅ Seed complete!');
    console.log('--------------------------------------------------');
    console.log('Admin  → admin@studentmart.com  / Admin@123');
    console.log('Student→ student@studentmart.com / Student@123');
    console.log('--------------------------------------------------\n');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
