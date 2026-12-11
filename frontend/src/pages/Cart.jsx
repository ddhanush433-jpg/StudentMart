import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Loader2,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import SafeImage from '../components/SafeImage';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import { PageLoader } from '../components/Loader';
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FEE } from '../utils/constants';
import { formatINR } from '../utils/format';

const Cart = () => {
  const navigate = useNavigate();
  const { items, subtotal, loading, busyId, updateItem, removeItem, clearCart } = useCart();
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  if (loading) return <PageLoader label="Loading your cart…" />;

  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const total = subtotal + shipping;
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  if (!items.length) {
    return (
      <div className="container page">
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          text="Looks like you haven't added anything yet. Explore the campus store and find something you'll love."
          actionLabel="Start shopping"
          actionTo="/products"
        />
      </div>
    );
  }

  const handleClear = async () => {
    setClearing(true);
    const done = await clearCart();
    setClearing(false);
    if (done) setConfirmClear(false);
  };

  return (
    <div className="cart-page page">
      <div className="container">
        <nav className="breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <span>Shopping cart</span>
        </nav>

        <div className="page-head">
          <div>
            <span className="eyebrow">Your bag</span>
            <h1>Shopping cart</h1>
            <p>
              {count} item{count === 1 ? '' : 's'} ready for checkout
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm danger-text" onClick={() => setConfirmClear(true)}>
            <Trash2 size={15} /> Clear cart
          </button>
        </div>

        <div className="cart-layout">
          <div className="cart-items">
            <div className="free-ship">
              <div className="free-ship-head">
                <Truck size={17} />
                {remaining > 0 ? (
                  <span>
                    Add <strong>{formatINR(remaining)}</strong> more to unlock free delivery
                  </span>
                ) : (
                  <span>You've unlocked free delivery!</span>
                )}
              </div>
              <div className="progress">
                <span style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%` }} />
              </div>
            </div>

            {items.map(({ product, quantity }) => (
              <div className="cart-item" key={product._id}>
                <Link to={`/products/${product._id}`} className="cart-item-media">
                  <SafeImage src={product.image} alt={product.name} />
                </Link>

                <div className="cart-item-info">
                  <span className="product-cat">{product.category}</span>
                  <Link to={`/products/${product._id}`} className="cart-item-name">
                    {product.name}
                  </Link>
                  <span className="cart-unit-price">{formatINR(product.price)} each</span>
                  {product.stock <= 5 && <span className="cart-stock-note">Only {product.stock} left</span>}
                </div>

                <div className="qty-control">
                  <button
                    type="button"
                    onClick={() => updateItem(product._id, quantity - 1)}
                    disabled={quantity <= 1 || busyId === product._id}
                    aria-label={`Decrease quantity of ${product.name}`}
                  >
                    <Minus size={15} />
                  </button>
                  <span>{busyId === product._id ? <Loader2 size={14} className="spinner" /> : quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateItem(product._id, quantity + 1)}
                    disabled={quantity >= product.stock || busyId === product._id}
                    aria-label={`Increase quantity of ${product.name}`}
                  >
                    <Plus size={15} />
                  </button>
                </div>

                <div className="cart-line-total">{formatINR(product.price * quantity)}</div>

                <button
                  type="button"
                  className="cart-remove"
                  onClick={() => removeItem(product._id)}
                  disabled={busyId === product._id}
                  aria-label={`Remove ${product.name} from cart`}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}

            <Link to="/products" className="continue-link">
              <ArrowRight size={16} className="flip-x" /> Continue shopping
            </Link>
          </div>

          <aside className="cart-summary">
            <h2>Order summary</h2>
            <div className="summary-row">
              <span>Subtotal ({count} items)</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Shipping</span>
              <span>{shipping === 0 ? <span className="free-text">Free</span> : formatINR(shipping)}</span>
            </div>
            <div className="summary-row muted">
              <span>Taxes</span>
              <span>Included</span>
            </div>
            <div className="summary-total">
              <span>Total</span>
              <strong>{formatINR(total)}</strong>
            </div>

            <button type="button" className="btn btn-primary btn-block btn-lg" onClick={() => navigate('/checkout')}>
              Proceed to checkout <ArrowRight size={18} />
            </button>

            <div className="secure-note">
              <ShieldCheck size={16} />
              <span>Secure checkout · JWT-protected account</span>
            </div>

            <div className="payment-icons">
              <span><Lock size={12} /> Visa</span>
              <span>Mastercard</span>
              <span>UPI</span>
              <span>COD</span>
            </div>
          </aside>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear your cart?"
        message="All items will be removed from your cart. This can't be undone."
        confirmLabel="Clear cart"
        danger
        loading={clearing}
        onCancel={() => setConfirmClear(false)}
        onConfirm={handleClear}
      />
    </div>
  );
};

export default Cart;
