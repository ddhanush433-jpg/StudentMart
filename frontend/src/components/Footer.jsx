import { Link } from 'react-router-dom';
import {
  Github,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  ShoppingBag,
  Twitter,
} from 'lucide-react';
import { CATEGORIES } from '../utils/constants';
import { useAuth } from '../context/AuthContext';

const Footer = () => {
  const { user } = useAuth();
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link to="/" className="brand" aria-label="Student Mart home">
            <span className="brand-mark">
              <ShoppingBag size={21} />
            </span>
            <span className="brand-text">
              Student<span>Mart</span>
            </span>
          </Link>
          <p>
            The campus store built around student budgets. Quality books, tech and everyday
            essentials, delivered to your hostel or apartment.
          </p>
          <div className="social-row">
            <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">
              <Instagram size={17} />
            </a>
            <a href="https://twitter.com" target="_blank" rel="noreferrer" aria-label="Twitter">
              <Twitter size={17} />
            </a>
            <a href="https://linkedin.com" target="_blank" rel="noreferrer" aria-label="LinkedIn">
              <Linkedin size={17} />
            </a>
            <a href="https://github.com" target="_blank" rel="noreferrer" aria-label="GitHub">
              <Github size={17} />
            </a>
          </div>
        </div>

        <div className="footer-col">
          <h4>Shop</h4>
          <Link to="/products">All products</Link>
          {CATEGORIES.map((category) => (
            <Link key={category} to={`/products?category=${encodeURIComponent(category)}`}>
              {category}
            </Link>
          ))}
        </div>

        <div className="footer-col">
          <h4>Your account</h4>
          <Link to="/profile">My profile</Link>
          <Link to="/orders">Order history</Link>
          <Link to="/wishlist">Wishlist</Link>
          <Link to="/cart">Shopping cart</Link>
          {user?.role === 'admin' ? (
            <Link to="/admin">Admin dashboard</Link>
          ) : (
            <Link to="/register">Create an account</Link>
          )}
        </div>

        <div className="footer-col footer-contact">
          <h4>We're here to help</h4>
          <a href="mailto:support@studentmart.com">
            <Mail size={15} /> support@studentmart.com
          </a>
          <a href="tel:+919876543210">
            <Phone size={15} /> +91 98765 43210
          </a>
          <span>
            <MapPin size={15} /> 21 Campus Road, Bengaluru 560001
          </span>
          <span className="footer-hours">Mon–Sat, 9:00 AM – 7:00 PM</span>
        </div>
      </div>

      <div className="container footer-bottom">
        <p>© {year} Student Mart. Built for campus life.</p>
        <div className="pay-badges">
          <span>Visa</span>
          <span>Mastercard</span>
          <span>UPI</span>
          <span>COD</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
