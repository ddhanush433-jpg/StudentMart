import { Link } from 'react-router-dom';
import { CheckCircle2, ShoppingBag, Sparkles } from 'lucide-react';

const AuthLayout = ({ children, eyebrow = 'Built for campus life', title, subtitle }) => (
  <div className="auth-page">
    <aside className="auth-visual">
      <Link to="/" className="brand brand-light">
        <span className="brand-mark">
          <ShoppingBag size={21} />
        </span>
        <span className="brand-text">
          Student<span>Mart</span>
        </span>
      </Link>

      <div className="auth-visual-body">
        <span className="pill pill-light">
          <Sparkles size={14} /> {eyebrow}
        </span>
        <h1>{title}</h1>
        <p>{subtitle}</p>

        <ul className="auth-points">
          <li>
            <CheckCircle2 size={18} /> Student-friendly prices across 6 categories
          </li>
          <li>
            <CheckCircle2 size={18} /> Free delivery on orders above ₹499
          </li>
          <li>
            <CheckCircle2 size={18} /> Secure JWT checkout & order tracking
          </li>
        </ul>

        <div className="auth-showcase" aria-hidden="true">
          <div className="showcase-card showcase-one">
            <img src="/images/products/wireless-headphones.jpg" alt="" />
            <div>
              <span>Wireless Headphones</span>
              <strong>₹1,499</strong>
            </div>
          </div>
          <div className="showcase-card showcase-two">
            <img src="/images/products/laptop-backpack.jpg" alt="" />
            <div>
              <span>Urban Backpack</span>
              <strong>₹1,299</strong>
            </div>
          </div>
          <div className="showcase-badge">
            <strong>30+</strong>
            <span>campus picks</span>
          </div>
        </div>
      </div>

      <p className="auth-copyright">© {new Date().getFullYear()} Student Mart · Built for campus life</p>
    </aside>

    <main className="auth-form-side">
      <Link to="/" className="auth-mobile-brand">
        <span className="brand-mark">
          <ShoppingBag size={19} />
        </span>
        <span className="brand-text">
          Student<span>Mart</span>
        </span>
      </Link>
      <div className="auth-card">{children}</div>
    </main>
  </div>
);

export default AuthLayout;
