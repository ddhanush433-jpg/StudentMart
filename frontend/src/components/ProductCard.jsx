import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Heart, Loader2, Minus, Plus, ShoppingCart } from 'lucide-react';
import SafeImage from './SafeImage';
import Rating from './Rating';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { discountPercent, formatINR } from '../utils/format';

const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { addItem, busyId } = useCart();
  const { toggle, isWishlisted, busyId: wishlistBusyId } = useWishlist();
  const { notify } = useToast();

  const discount = discountPercent(product);
  const wishlisted = isWishlisted(product._id);
  const adding = busyId === product._id;
  const toggling = wishlistBusyId === product._id;
  const outOfStock = product.stock === 0;
  const [qty, setQty] = useState(1);

  const changeQty = (delta) => {
    setQty((current) => Math.min(Math.max(1, current + delta), Math.max(1, product.stock)));
  };

  const redirectToLogin = (message) => {
    notify(message, 'info');
    navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
  };

  const handleAdd = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!user) return redirectToLogin('Please log in to add items to your cart');
    if (outOfStock) return;
    const success = await addItem(product._id, qty);
    if (success) setQty(1);
  };

  const handleWishlist = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!user) return redirectToLogin('Please log in to save items to your wishlist');
    await toggle(product._id);
  };

  return (
    <article className="product-card">
      <div className="product-media">
        <Link to={`/products/${product._id}`} aria-label={`View ${product.name}`}>
          <SafeImage src={product.image} alt={product.name} className="product-image" />
        </Link>

        {discount > 0 && <span className="discount-badge">-{discount}%</span>}

        <button
          type="button"
          className={`heart-btn ${wishlisted ? 'active' : ''}`}
          onClick={handleWishlist}
          disabled={toggling}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          aria-pressed={wishlisted}
        >
          {toggling ? <Loader2 size={17} className="spinner" /> : <Heart size={17} fill={wishlisted ? 'currentColor' : 'none'} />}
        </button>

        {outOfStock && <span className="sold-out-overlay">Out of stock</span>}
      </div>

      <div className="product-body">
        <span className="product-cat">{product.category}</span>
        <Link to={`/products/${product._id}`} className="product-name">
          {product.name}
        </Link>
        <Rating rating={product.rating} count={product.numReviews} />
        <div className="product-foot">
          <div className="price-stack">
            <span className="price">{formatINR(product.price)}</span>
            {product.oldPrice > product.price && (
              <span className="old-price">{formatINR(product.oldPrice)}</span>
            )}
          </div>
          <div className="product-actions">
            <div className="qty-control qty-control-sm" role="group" aria-label={`Quantity for ${product.name}`}>
              <button
                type="button"
                onClick={() => changeQty(-1)}
                disabled={outOfStock || adding || qty <= 1}
                aria-label={`Decrease quantity of ${product.name}`}
              >
                <Minus size={14} />
              </button>
              <span aria-live="polite">{qty}</span>
              <button
                type="button"
                onClick={() => changeQty(1)}
                disabled={outOfStock || adding || qty >= product.stock}
                aria-label={`Increase quantity of ${product.name}`}
              >
                <Plus size={14} />
              </button>
            </div>
            <button
              type="button"
              className="add-btn"
              onClick={handleAdd}
              disabled={adding || outOfStock}
              aria-label={`Add ${qty} ${product.name} to cart`}
            >
              {adding ? <Loader2 size={16} className="spinner" /> : <ShoppingCart size={16} />}
              <span>{outOfStock ? 'Sold out' : 'Add'}</span>
            </button>
          </div>
        </div>
        {!outOfStock && product.stock <= 5 && (
          <span className="low-stock">Only {product.stock} left</span>
        )}
      </div>
    </article>
  );
};

export default ProductCard;
