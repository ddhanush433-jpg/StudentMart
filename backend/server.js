import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import wishlistRoutes from './routes/wishlistRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ---------- Core middleware ----------
app.use(helmet({ crossOriginResourcePolicy: false }));

const STATIC_ALLOWED_ORIGINS = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
].filter(Boolean);

app.use((req, res, next) => {
  // Requests from the built SPA are same-origin, and browsers still attach an
  // Origin header to module scripts and non-GET fetches, so allow our own host.
  const selfOrigin = `${req.protocol}://${req.get('host')}`;
  cors({
    credentials: true,
    origin: (origin, callback) => {
      const isDevLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin || '');
      if (!origin || origin === selfOrigin || STATIC_ALLOWED_ORIGINS.includes(origin) || isDevLocalhost) {
        return callback(null, true);
      }
      return callback(null, false);
    },
  })(req, res, next);
});
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// ---------- API routes ----------
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Student Mart API', time: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// ---------- Serve the built React app (production) ----------
const clientDist = path.resolve(__dirname, '../frontend/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api).*/, (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// ---------- Error handling ----------
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`🚀 Student Mart API running at http://localhost:${PORT}`);
  });
};

start();

export default app;
