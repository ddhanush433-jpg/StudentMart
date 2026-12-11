import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgePercent,
  BookOpen,
  Headphones,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import api from '../api/axios';
import ProductCard from '../components/ProductCard';
import CategoryIcon from '../components/CategoryIcon';
import { ProductGridSkeleton } from '../components/Loader';
import { CATEGORIES, CATEGORY_BLURBS } from '../utils/constants';
import { getErrorMessage } from '../utils/format';
import { useToast } from '../context/ToastContext';

const Home = () => {
  const navigate = useNavigate();
  const { notify } = useToast();
  const [featured, setFeatured] = useState([]);
  const [trending, setTrending] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadHome = () => {
    setLoading(true);
    Promise.all([
      api.get('/products', { params: { featured: 'true', limit: 8 } }),
      api.get('/products', { params: { sort: 'popular', limit: 4 } }),
      api.get('/products/categories'),
    ])
      .then(([featuredRes, trendingRes, categoryRes]) => {
        setFeatured(featuredRes.data.products);
        setTrending(trendingRes.data.products);
        setCategories(categoryRes.data.categories);
      })
      .catch((error) => notify(getErrorMessage(error), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHome();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submitSearch = (event) => {
    event.preventDefault();
    navigate(search.trim() ? `/products?keyword=${encodeURIComponent(search.trim())}` : '/products');
  };

  const categoryCards = CATEGORIES.map((name) => ({
    name,
    count: categories.find((cat) => cat.name === name)?.count || 0,
  }));

  return (
    <div className="home">
      {/* ---------------- Hero ---------------- */}
      <section className="hero">
        <div className="hero-glow hero-glow-one" />
        <div className="hero-glow hero-glow-two" />
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="pill">
              <Sparkles size={14} /> Built for campus life
            </span>
            <h1>
              Everything you need for college, <span>in one place.</span>
            </h1>
            <p>
              Textbooks, tech, stationery and everyday essentials — student-priced and
              delivered straight to your hostel door.
            </p>

            <form className="hero-search" onSubmit={submitSearch} role="search">
              <BookOpen size={19} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="What are you looking for today?"
                aria-label="Search products"
              />
              <button type="submit" className="btn btn-primary">
                Search
              </button>
            </form>

            <div className="hero-tags">
              <span>Popular:</span>
              {['Headphones', 'DSA books', 'Notebooks', 'Hoodies'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className="tag"
                  onClick={() => navigate(`/products?keyword=${encodeURIComponent(tag)}`)}
                >
                  {tag}
                </button>
              ))}
            </div>

            <div className="hero-stats">
              <div>
                <strong>30+</strong>
                <span>Curated products</span>
              </div>
              <div>
                <strong>6</strong>
                <span>Campus categories</span>
              </div>
              <div>
                <strong>₹499+</strong>
                <span>Free shipping</span>
              </div>
            </div>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="hero-image-card">
              <img src="/images/products/wireless-headphones.jpg" alt="" />
              <div className="hero-product-tag">
                <span>Campus favourite</span>
                <strong>Wireless Headphones</strong>
                <div>
                  <Star size={13} fill="currentColor" /> 4.6 · ₹1,499
                </div>
              </div>
            </div>

            <div className="float-card float-top">
              <span className="float-icon">
                <Star size={17} />
              </span>
              <div>
                <strong>4.8 / 5 average</strong>
                <span>Loved by students</span>
              </div>
            </div>

            <div className="float-card float-bottom">
              <span className="float-icon green">
                <Truck size={17} />
              </span>
              <div>
                <strong>Free delivery</strong>
                <span>On orders over ₹499</span>
              </div>
            </div>

            <span className="float-pill">
              <BadgePercent size={15} /> Up to <strong>60%</strong> off
            </span>
          </div>
        </div>
      </section>

      {/* ---------------- Categories ---------------- */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Shop by category</span>
              <h2>Set up your semester</h2>
              <p>Everything for class, hostel and everything in between.</p>
            </div>
            <Link to="/products" className="text-link">
              Browse all products <ArrowRight size={16} />
            </Link>
          </div>

          <div className="cat-grid">
            {categoryCards.map((category) => (
              <Link
                key={category.name}
                to={`/products?category=${encodeURIComponent(category.name)}`}
                className={`cat-card cat-${category.name.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <span className="cat-icon">
                  <CategoryIcon category={category.name} size={24} />
                </span>
                <div>
                  <h3>{category.name}</h3>
                  <p>{CATEGORY_BLURBS[category.name]}</p>
                  <span className="cat-count">{category.count} products</span>
                </div>
                <ArrowRight size={17} className="cat-arrow" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Featured ---------------- */}
      <section className="section section-soft">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Student favourites</span>
              <h2>Handpicked for your campus kit</h2>
              <p>Most-loved picks from across every category.</p>
            </div>
            <Link to="/products" className="text-link">
              View all <ArrowRight size={16} />
            </Link>
          </div>

          {loading ? (
            <ProductGridSkeleton count={8} />
          ) : featured.length ? (
            <div className="product-grid">
              {featured.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <div className="inline-empty">No featured products yet. Check back soon!</div>
          )}
        </div>
      </section>

      {/* ---------------- Deal banner ---------------- */}
      <section className="section">
        <div className="container">
          <div className="deal-banner">
            <div className="deal-copy">
              <span className="deal-tag">
                <BadgePercent size={15} /> Mid-semester sale
              </span>
              <h2>Study smarter. Spend less.</h2>
              <p>
                Up to 60% off notebooks, pens and desk essentials. Build a distraction-free
                study zone without blowing your monthly budget.
              </p>
              <div className="deal-actions">
                <Link to="/products?category=Stationery" className="btn btn-light">
                  Shop stationery <ArrowRight size={16} />
                </Link>
                <Link to="/products?sort=price-asc" className="btn btn-outline-light">
                  See best prices
                </Link>
              </div>
            </div>
            <div className="deal-visual">
              <img src="/images/products/led-desk-lamp.jpg" alt="Study desk lamp" />
              <span className="deal-badge">SAVE 50%</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Trending ---------------- */}
      <section className="section section-soft">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Trending now</span>
              <h2>What students are buying</h2>
            </div>
            <Link to="/products?sort=popular" className="text-link">
              More popular picks <ArrowRight size={16} />
            </Link>
          </div>

          {loading ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <div className="product-grid">
              {trending.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ---------------- Why us ---------------- */}
      <section className="section">
        <div className="container">
          <div className="feature-strip">
            <div className="feature-item">
              <span className="feature-icon">
                <Truck size={21} />
              </span>
              <div>
                <h4>Student-friendly shipping</h4>
                <p>Free delivery on all orders above ₹499.</p>
              </div>
            </div>
            <div className="feature-item">
              <span className="feature-icon">
                <ShieldCheck size={21} />
              </span>
              <div>
                <h4>Secure checkout</h4>
                <p>Server-verified totals and protected sessions.</p>
              </div>
            </div>
            <div className="feature-item">
              <span className="feature-icon">
                <RotateCcw size={21} />
              </span>
              <div>
                <h4>Easy replacements</h4>
                <p>Damaged item? We'll sort it within 7 days.</p>
              </div>
            </div>
            <div className="feature-item">
              <span className="feature-icon">
                <Headphones size={21} />
              </span>
              <div>
                <h4>Campus support</h4>
                <p>Real humans on email and phone, Mon–Sat.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="section section-last">
        <div className="container">
          <div className="cta-band">
            <div>
              <h2>Ready to upgrade your campus setup?</h2>
              <p>Join thousands of students shopping smarter with Student Mart.</p>
            </div>
            <Link to="/products" className="btn btn-light">
              Start shopping <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
