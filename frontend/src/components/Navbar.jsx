import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { count: cartCount } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { notify } = useToast();

  const [term, setTerm] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setTerm(location.pathname === '/products' ? params.get('keyword') || '' : '');
    setMenuOpen(false);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const searchParams = new URLSearchParams(location.search);
  const activeCategory = location.pathname === '/products' ? searchParams.get('category') : null;

  const submitSearch = (event) => {
    event.preventDefault();
    const keyword = term.trim();
    navigate(keyword ? `/products?keyword=${encodeURIComponent(keyword)}` : '/products');
    setMobileOpen(false);
  };

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    setMobileOpen(false);
    notify('You have been logged out', 'info');
    navigate('/');
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <header className="site-header">
      <div className="announce">
        <div className="container announce-inner">
          <span className="announce-text">
            <Sparkles size={14} /> Mid-semester campus sale — up to 60% off study essentials
          </span>
          <Link to="/products?sort=price-asc" className="announce-link">
            Shop deals <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      <div className="navbar">
        <div className="container nav-inner">
          <button
            type="button"
            className="icon-btn menu-btn"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileOpen}
          >
            <Menu size={22} />
          </button>

          <Link to="/" className="brand" aria-label="Student Mart home">
            <span className="brand-mark">
              <ShoppingBag size={21} />
            </span>
            <span className="brand-text">
              Student<span>Mart</span>
            </span>
          </Link>

          <form className="search-form" onSubmit={submitSearch} role="search">
            <Search size={18} className="search-icon" />
            <input
              type="search"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Search books, headphones, hoodies…"
              aria-label="Search products"
            />
            <button type="submit" className="search-submit">
              Search
            </button>
          </form>

          <div className="nav-actions">
            <Link to="/wishlist" className="icon-btn nav-icon" aria-label={`Wishlist (${wishlistCount} items)`}>
              <Heart size={21} />
              {wishlistCount > 0 && <span className="badge-count">{wishlistCount}</span>}
            </Link>

            <Link to="/cart" className="icon-btn nav-icon" aria-label={`Cart (${cartCount} items)`}>
              <ShoppingCart size={21} />
              {cartCount > 0 && <span className="badge-count">{cartCount}</span>}
            </Link>

            {user ? (
              <div className="user-menu" ref={menuRef}>
                <button
                  type="button"
                  className="user-trigger"
                  onClick={() => setMenuOpen((open) => !open)}
                  aria-expanded={menuOpen}
                  aria-haspopup="true"
                >
                  <span className="avatar small">{initials}</span>
                  <span className="user-trigger-name">{user.name.split(' ')[0]}</span>
                  <ChevronDown size={15} className={menuOpen ? 'rotate' : ''} />
                </button>

                {menuOpen && (
                  <div className="dropdown">
                    <div className="dropdown-head">
                      <span className="avatar small">{initials}</span>
                      <div>
                        <strong>{user.name}</strong>
                        <span>{user.email}</span>
                      </div>
                    </div>
                    <Link to="/profile" className="dropdown-item">
                      <User size={16} /> My profile
                    </Link>
                    <Link to="/orders" className="dropdown-item">
                      <Package size={16} /> My orders
                    </Link>
                    <Link to="/wishlist" className="dropdown-item">
                      <Heart size={16} /> Wishlist
                    </Link>
                    {user.role === 'admin' && (
                      <Link to="/admin" className="dropdown-item">
                        <LayoutDashboard size={16} /> Admin dashboard
                      </Link>
                    )}
                    <div className="dropdown-divider" />
                    <button type="button" className="dropdown-item danger" onClick={handleLogout}>
                      <LogOut size={16} /> Log out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="auth-actions">
                <Link to="/login" className="btn btn-ghost btn-sm">
                  Log in
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>

        <nav className="cat-bar" aria-label="Product categories">
          <div className="container cat-bar-inner">
            <Link
              to="/products"
              className={`cat-link ${location.pathname === '/products' && !activeCategory ? 'active' : ''}`}
            >
              All products
            </Link>
            {CATEGORIES.map((category) => (
              <Link
                key={category}
                to={`/products?category=${encodeURIComponent(category)}`}
                className={`cat-link ${activeCategory === category ? 'active' : ''}`}
              >
                {category}
              </Link>
            ))}
            <Link to="/products?sort=price-asc" className="cat-link deal-link">
              Deals
            </Link>
          </div>
        </nav>
      </div>

      {mobileOpen && (
        <>
          <div className="mobile-backdrop" onClick={() => setMobileOpen(false)} />
          <aside className="mobile-menu" aria-label="Mobile navigation">
            <div className="mobile-menu-head">
              <Link to="/" className="brand" onClick={() => setMobileOpen(false)}>
                <span className="brand-mark">
                  <ShoppingBag size={19} />
                </span>
                <span className="brand-text">
                  Student<span>Mart</span>
                </span>
              </Link>
              <button type="button" className="icon-btn" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                <X size={22} />
              </button>
            </div>

            <form className="mobile-search" onSubmit={submitSearch} role="search">
              <Search size={17} />
              <input
                type="search"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="Search products…"
                aria-label="Search products"
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Go
              </button>
            </form>

            {user ? (
              <div className="mobile-user">
                <span className="avatar">{initials}</span>
                <div>
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>
              </div>
            ) : (
              <div className="mobile-auth">
                <Link to="/login" className="btn btn-outline" onClick={() => setMobileOpen(false)}>
                  Log in
                </Link>
                <Link to="/register" className="btn btn-primary" onClick={() => setMobileOpen(false)}>
                  Sign up
                </Link>
              </div>
            )}

            <div className="mobile-links">
              <span className="mobile-label">Shop by category</span>
              {CATEGORIES.map((category) => (
                <Link
                  key={category}
                  to={`/products?category=${encodeURIComponent(category)}`}
                  className="mobile-link"
                  onClick={() => setMobileOpen(false)}
                >
                  {category}
                </Link>
              ))}
            </div>

            <div className="mobile-links">
              <span className="mobile-label">My account</span>
              <Link to="/wishlist" className="mobile-link" onClick={() => setMobileOpen(false)}>
                Wishlist <span className="mobile-count">{wishlistCount}</span>
              </Link>
              <Link to="/cart" className="mobile-link" onClick={() => setMobileOpen(false)}>
                Cart <span className="mobile-count">{cartCount}</span>
              </Link>
              {user && (
                <>
                  <Link to="/orders" className="mobile-link" onClick={() => setMobileOpen(false)}>
                    My orders
                  </Link>
                  <Link to="/profile" className="mobile-link" onClick={() => setMobileOpen(false)}>
                    Profile
                  </Link>
                  {user.role === 'admin' && (
                    <Link to="/admin" className="mobile-link" onClick={() => setMobileOpen(false)}>
                      Admin dashboard
                    </Link>
                  )}
                  <button type="button" className="mobile-link danger" onClick={handleLogout}>
                    Log out
                  </button>
                </>
              )}
            </div>
          </aside>
        </>
      )}
    </header>
  );
};

export default Navbar;
