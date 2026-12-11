# Student Mart

A complete MERN e-commerce store for college students — React + Vite storefront,
Node/Express REST API, MongoDB persistence, JWT authentication, and a full admin
dashboard with real CRUD operations.

The project is not a mockup: every product, user, cart, wishlist, order and
dashboard figure comes from MongoDB.

---

## Features

### Storefront
- Home page with hero, category shortcuts, featured products and popular picks
- Search, category filtering, sorting, price range filters and pagination
- Product details with images, highlights, specs, stock, ratings and related items
- Registration / login with JWT (token persisted in `localStorage`)
- Server-side cart per user: add, update quantity, remove, clear
- Wishlist: toggle items, dedicated wishlist page, live badge counts
- Checkout with saved-address prefill, shipping/payment selection and validation
- Order placement with 3 payment options: Card, UPI and Cash on Delivery
- Order confirmation, order history with status tabs, order details and cancellation
- Student profile dashboard with academic details (USN, college, branch, year, semester), profile photo, account stats and saved shipping address
- Toast notifications, loading skeletons, empty states, 404 page
- Responsive layout (mobile → desktop) built with plain CSS (no UI framework)

### Admin dashboard
- Dashboard with revenue, orders, products, users, low-stock and status breakdown
- Product management: create, edit, delete, pagination and search
- Order management: filter by status, update status (Processing → Shipped →
  Delivered / Cancelled) with automatic restocking on cancellation
- User management: promote/demote admins, delete users (cascades to their data)
- Admin-only routes protected on both client and server

---

## Tech stack

| Layer     | Technology                                                        |
| --------- | ----------------------------------------------------------------- |
| Frontend  | React 18, Vite 6, React Router 6, Axios, lucide-react             |
| Backend   | Node.js, Express 4, Mongoose 8, JWT, bcryptjs                     |
| Database  | MongoDB                                                           |
| Tooling   | Helmet, CORS, Morgan, dotenv, nodemon                             |
| Styling   | Hand-written CSS split by feature under `frontend/src/styles/`    |

---

## Project structure

```
Default Project/
├── backend/
│   ├── config/         # MongoDB connection
│   ├── controllers/    # auth, products, cart, wishlist, orders, admin
│   ├── data/           # 30-product seed catalogue + demo users
│   ├── middleware/     # auth/admin guards, error handling
│   ├── models/         # User, Product, Cart, Wishlist, Order
│   ├── routes/         # /api/* route definitions
│   ├── utils/          # async wrapper, JWT helpers
│   ├── seed.js         # resets and reseeds the database
│   └── server.js       # Express app + static SPA serving
└── frontend/
    ├── public/images/products/   # local product images
    └── src/
        ├── api/        # Axios instance with auth interceptor
        ├── components/ # navbar, footer, cards, dialogs, loaders…
        ├── context/    # Auth, Cart, Wishlist, Toast providers
        ├── pages/      # storefront, auth and admin pages
        ├── styles/     # base, header, home, catalog, checkout, account, admin
        └── utils/      # formatting, constants
```

---

## Getting started

### Prerequisites
- Node.js 18+
- MongoDB running locally on `mongodb://127.0.0.1:27017`

> On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

### 1. Backend

```bash
cd backend
npm install
copy .env.example .env      # macOS/Linux: cp .env.example .env
npm run seed                # creates demo users + 30 products
npm run dev                 # http://localhost:5000
```

`backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/student_mart
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### 2. Frontend (development)

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

Vite proxies `/api` and `/images` to `http://localhost:5000`, so run the backend
alongside it.

### 3. Production build

```bash
cd frontend
npm run build               # outputs frontend/dist
cd ../backend
npm start                   # serves the SPA + API on http://localhost:5000
```

The Express server automatically serves `frontend/dist` and falls back to
`index.html` for client-side routes when a build exists.

---

## Demo accounts

| Role    | Email                     | Password    |
| ------- | ------------------------- | ----------- |
| Admin   | admin@studentmart.com     | Admin@123   |
| Student | student@studentmart.com   | Student@123 |

Run `npm run seed` in `backend/` at any time to reset products, users, carts,
wishlists and orders back to this clean demo state.

---

## API overview

All endpoints are prefixed with `/api`.

| Method | Endpoint                        | Access | Description                        |
| ------ | ------------------------------- | ------ | ---------------------------------- |
| GET    | `/health`                       | Public | Service health check               |
| POST   | `/auth/register`                | Public | Create account, returns JWT        |
| POST   | `/auth/login`                   | Public | Log in, returns JWT                |
| GET    | `/auth/me`                      | User   | Current profile                    |
| PUT    | `/auth/profile`                 | User   | Update profile, academic details, photo, address |
| GET    | `/products`                     | Public | Search, filter, sort, paginate     |
| GET    | `/products/categories`          | Public | Category counts                    |
| GET    | `/products/:id`                 | Public | Product details                    |
| POST   | `/products`                     | Admin  | Create product                     |
| PUT    | `/products/:id`                 | Admin  | Update product                     |
| DELETE | `/products/:id`                 | Admin  | Delete product + cart/wishlist refs|
| GET    | `/cart`                         | User   | Get current user's cart            |
| POST   | `/cart`                         | User   | Add item / increment quantity      |
| PUT    | `/cart/:productId`              | User   | Set quantity                       |
| DELETE | `/cart/:productId`              | User   | Remove item                        |
| DELETE | `/cart`                         | User   | Clear cart                         |
| GET    | `/wishlist`                     | User   | Get wishlist                       |
| POST   | `/wishlist/:productId`          | User   | Toggle wishlist item               |
| GET    | `/orders/mine`                  | User   | Current user's orders              |
| GET    | `/orders/:id`                   | User   | Order details (owner or admin)     |
| POST   | `/orders`                       | User   | Place order from cart              |
| PUT    | `/orders/:id/cancel`            | User   | Cancel a Processing order          |
| GET    | `/admin/stats`                  | Admin  | Dashboard aggregates               |
| GET    | `/admin/users`                  | Admin  | List users with order stats        |
| PUT    | `/admin/users/:id/role`         | Admin  | Promote / demote admin             |
| DELETE | `/admin/users/:id`              | Admin  | Delete user and their data         |
| GET    | `/admin/orders`                 | Admin  | List orders (optional `?status=`)  |
| PUT    | `/admin/orders/:id/status`      | Admin  | Update order status                |

---

## Business rules

- Prices are in INR and stored in MongoDB.
- Shipping is free for orders of ₹499 or more, otherwise ₹49.
- Taxes are included in listed prices.
- Payments are simulated: Card/UPI orders are marked paid, Cash on Delivery
  stays pending. No real payment gateway is integrated.
- Cancelling an order restocks each product exactly once.
- Deleting a product removes it from all carts and wishlists.

---

## Scripts

| Location  | Command         | Purpose                              |
| --------- | --------------- | ------------------------------------ |
| backend   | `npm run dev`   | Start API with nodemon               |
| backend   | `npm start`     | Start API (also serves built SPA)    |
| backend   | `npm run seed`  | Reset database and insert demo data  |
| frontend  | `npm run dev`   | Start Vite dev server                |
| frontend  | `npm run build` | Production build to `frontend/dist`  |
| frontend  | `npm run preview` | Preview the production build       |
