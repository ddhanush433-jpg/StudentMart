import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Heart,
  Loader2,
  Minus,
  PackageX,
  Plus,
  RotateCcw,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import api from '../api/axios';
import SafeImage from '../components/SafeImage';
import Rating from '../components/Rating';
import ProductCard from '../components/ProductCard';
import { PageLoader } from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { discountPercent, formatINR, getErrorMessage, shortId } from '../utils/format';

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { addItem, updateItem, items } = useCart();
  const { toggle, isWishlisted, busyId: wishlistBusyId } = useWishlist();
  const { notify } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [buying, setBuying] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    api
      .get(`/products/${id}`)
      .then(({ data }) => {
        if (!active) return;
        setProduct(data.product);
        setQty(1);
        document.title = `${data.product.name} · Student Mart`;
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!product) return undefined;
    let active = true;

    api
      .get('/products', { params: { category: product.category, limit: 6 } })
      .then(({ data }) => {
        if (!active) return;
        setRelated(data.products.filter((item) => item._id !== product._id).slice(0, 4));
      })
      .catch(() => setRelated([]));

    return () => {
      active = false;
    };
  }, [product]);

  useEffect(
    () => () => {
      document.title = 'Student Mart — Everything for Campus Life';
    },
    []
  );

  const requireLogin = () => {
    if (user) return false;
    notify('Please log in to continue', 'info');
    navigate('/login', { state: { from: `/products/${id}` } });
    return true;
  };

  const handleAdd = async () => {
    if (requireLogin()) return;
    setAdding(true);
    await addItem(product._id, qty);
    setAdding(false);
  };

  const handleBuyNow = async () => {
    if (requireLogin()) return;
    setBuying(true);
    const existing = items.find((item) => item.product?._id === product._id);
    let success = true;
    if (existing) {
      // Keep whatever is already in the cart; only top it up if the shopper
      // selected more units than the cart currently holds.
      if (existing.quantity < qty) success = await updateItem(product._id, qty);
    } else {
      success = await addItem(product._id, qty, { silent: true });
    }
    setBuying(false);
    if (success) {
      notify('Added to cart - let\'s check out', 'info');
      navigate('/checkout');
    }
  };

  const handleWishlist = async () => {
    if (requireLogin()) return;
    await toggle(product._id);
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      notify('Product link copied to clipboard');
    } catch {
      notify('Could not copy the link', 'error');
    }
  };

  if (loading) return <PageLoader label="Loading product…" />;

  if (error || !product) {
    return (
      <div className="container page">
        <EmptyState
          icon={PackageX}
          title="Product not found"
          text="This product may have been removed or the link is incorrect."
          actionLabel="Back to products"
          actionTo="/products"
        />
      </div>
    );
  }

  const discount = discountPercent(product);
  const outOfStock = product.stock === 0;
  const wishlisted = isWishlisted(product._id);
  const toggling = wishlistBusyId === product._id;
  const deliveryDate = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  return (
    <div className="product-details page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to={`/products?category=${encodeURIComponent(product.category)}`}>{product.category}</Link>
          <span>/</span>
          <span className="breadcrumb-current">{product.name}</span>
        </nav>

        <button type="button" className="back-link" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} /> Back
        </button>

        <div className="pd-grid">
          <div className="pd-media">
            <div className="pd-image-wrap">
              <SafeImage src={product.image} alt={product.name} className="pd-image" />
              {discount > 0 && <span className="discount-badge">-{discount}%</span>}
            </div>
            <div className="pd-thumbs">
              <SafeImage src={product.image} alt="" className="pd-thumb active" />
              <div className="pd-thumb-note">
                <ShieldCheck size={17} />
                <span>Genuine product, quality checked</span>
              </div>
            </div>
          </div>

          <div className="pd-info">
            <span className="product-cat">{product.category}</span>
            <h1>{product.name}</h1>

            <div className="pd-rating-row">
              <Rating rating={product.rating} count={product.numReviews} showValue size={16} />
              <span className="pd-rating-sep">•</span>
              <span className={`stock-pill ${outOfStock ? 'out' : product.stock <= 5 ? 'low' : 'ok'}`}>
                {outOfStock ? 'Out of stock' : product.stock <= 5 ? `Only ${product.stock} left` : 'In stock'}
              </span>
            </div>

            <div className="pd-price-block">
              <span className="pd-price">{formatINR(product.price)}</span>
              {product.oldPrice > product.price && (
                <span className="pd-old-price">{formatINR(product.oldPrice)}</span>
              )}
              {discount > 0 && <span className="pd-save">You save {formatINR(product.oldPrice - product.price)}</span>}
            </div>
            <p className="pd-tax-note">Inclusive of all taxes · Free delivery over ₹499</p>

            <p className="pd-description">{product.description}</p>

            {product.highlights?.length > 0 && (
              <ul className="pd-highlights">
                {product.highlights.map((highlight) => (
                  <li key={highlight}>
                    <Check size={15} /> {highlight}
                  </li>
                ))}
              </ul>
            )}

            <div className="pd-qty-row">
              <span className="pd-label">Quantity</span>
              <div className="qty-control">
                <button
                  type="button"
                  onClick={() => setQty((value) => Math.max(1, value - 1))}
                  disabled={qty <= 1}
                  aria-label="Decrease quantity"
                >
                  <Minus size={16} />
                </button>
                <span aria-live="polite">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((value) => Math.min(product.stock, value + 1))}
                  disabled={qty >= product.stock}
                  aria-label="Increase quantity"
                >
                  <Plus size={16} />
                </button>
              </div>
              <span className="pd-stock-note">{product.stock} available</span>
            </div>

            <div className="pd-actions">
              <button
                type="button"
                className="btn btn-primary btn-lg pd-cart-btn"
                onClick={handleAdd}
                disabled={adding || outOfStock}
              >
                {adding ? <Loader2 size={19} className="spinner" /> : <ShoppingCart size={19} />}
                {outOfStock ? 'Out of stock' : 'Add to cart'}
              </button>
              <button
                type="button"
                className="btn btn-dark btn-lg"
                onClick={handleBuyNow}
                disabled={buying || outOfStock}
              >
                {buying ? <Loader2 size={19} className="spinner" /> : null}
                Buy now
              </button>
              <button
                type="button"
                className={`btn btn-outline btn-lg pd-wishlist ${wishlisted ? 'active' : ''}`}
                onClick={handleWishlist}
                disabled={toggling}
                aria-pressed={wishlisted}
                aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              >
                {toggling ? <Loader2 size={19} className="spinner" /> : <Heart size={19} fill={wishlisted ? 'currentColor' : 'none'} />}
                <span className="pd-wishlist-label">{wishlisted ? 'Saved' : 'Wishlist'}</span>
              </button>
            </div>

            <div className="pd-benefits">
              <div>
                <span className="pd-benefit-icon">
                  <Truck size={18} />
                </span>
                <div>
                  <strong>Delivery by {deliveryDate}</strong>
                  <span>Free over ₹499 · 2–5 business days</span>
                </div>
              </div>
              <div>
                <span className="pd-benefit-icon">
                  <RotateCcw size={18} />
                </span>
                <div>
                  <strong>7-day replacement</strong>
                  <span>Damaged or defective? We'll replace it.</span>
                </div>
              </div>
            </div>

            <div className="pd-meta">
              <span>Brand: <strong>{product.brand || 'Student Mart'}</strong></span>
              <span>SKU: <strong>SM-{shortId(product._id)}</strong></span>
              <span>Category: <strong>{product.category}</strong></span>
              <button type="button" className="share-btn" onClick={handleShare}>
                <Share2 size={15} /> Share
              </button>
            </div>
          </div>
        </div>

        <section className="pd-specs">
          <h2>Product details</h2>
          <p>{product.description}</p>
          <div className="spec-grid">
            <div>
              <span>Brand</span>
              <strong>{product.brand || 'Student Mart'}</strong>
            </div>
            <div>
              <span>Category</span>
              <strong>{product.category}</strong>
            </div>
            <div>
              <span>Available units</span>
              <strong>{product.stock}</strong>
            </div>
            <div>
              <span>Customer rating</span>
              <strong>{Number(product.rating).toFixed(1)} / 5 ({product.numReviews} reviews)</strong>
            </div>
          </div>
        </section>

        {related.length > 0 && (
          <section className="section related-section">
            <div className="section-head">
              <div>
                <span className="eyebrow">You may also like</span>
                <h2>More from {product.category}</h2>
              </div>
              <Link to={`/products?category=${encodeURIComponent(product.category)}`} className="text-link">
                View category
              </Link>
            </div>
            <div className="product-grid">
              {related.map((item) => (
                <ProductCard key={item._id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default ProductDetails;
