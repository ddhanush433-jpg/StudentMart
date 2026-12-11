import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  CreditCard,
  Crosshair,
  MapPin,
  PackageX,
  Truck,
  XCircle,
} from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import { PageLoader } from '../components/Loader';
import SafeImage from '../components/SafeImage';
import {
  formatDate,
  formatDateTime,
  formatINR,
  getErrorMessage,
  shortId,
  statusTone,
} from '../utils/format';

const STEPS = ['Processing', 'Shipped', 'Delivered'];

const OrderDetails = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { notify } = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const fetchOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/orders/${id}`);
      setOrder(data.order);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const { data } = await api.put(`/orders/${id}/cancel`);
      setOrder(data.order);
      notify('Order cancelled successfully');
      setConfirmCancel(false);
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <PageLoader label="Loading order…" />;

  if (error || !order) {
    return (
      <div className="container page">
        <EmptyState
          icon={PackageX}
          title="Order not found"
          text="We couldn't load this order. Check the link or head back to your order history."
          actionLabel="My orders"
          actionTo="/orders"
        />
      </div>
    );
  }

  const justPlaced = searchParams.get('placed') === '1';
  const currentStep = order.status === 'Cancelled' ? -1 : STEPS.indexOf(order.status);
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="order-details-page page">
      <div className="container">
        <nav className="breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/orders">My orders</Link>
          <span>/</span>
          <span>#SM-{shortId(order._id)}</span>
        </nav>

        {justPlaced && (
          <div className="success-banner">
            <span className="success-icon">
              <CheckCircle2 size={24} />
            </span>
            <div>
              <h2>Thank you — your order is confirmed!</h2>
              <p>
                We've received your order and will start preparing it right away. You'll get
                delivery updates here.
              </p>
            </div>
            <Link to="/products" className="btn btn-outline btn-sm">
              Continue shopping
            </Link>
          </div>
        )}

        <div className="page-head order-details-head">
          <div>
            <button type="button" className="back-link" onClick={() => window.history.back()}>
              <ArrowLeft size={16} /> Back
            </button>
            <h1>Order #SM-{shortId(order._id)}</h1>
            <p>
              Placed on {formatDateTime(order.createdAt)} · {itemCount} item{itemCount === 1 ? '' : 's'}
            </p>
          </div>
          <div className="order-head-actions">
            <span className={`status-badge lg ${statusTone(order.status)}`}>{order.status}</span>
            {order.status === 'Processing' && (
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setConfirmCancel(true)}>
                Cancel order
              </button>
            )}
          </div>
        </div>

        {order.status === 'Cancelled' ? (
          <div className="cancelled-banner">
            <XCircle size={20} />
            <div>
              <strong>This order was cancelled</strong>
              <span>
                Cancelled on {order.cancelledAt ? formatDate(order.cancelledAt) : '—'}. Any online
                payment is refunded to the original method within 5–7 business days.
              </span>
            </div>
          </div>
        ) : (
          <div className="order-timeline">
            {STEPS.map((step, index) => {
              const done = index <= currentStep;
              const isCurrent = index === currentStep;
              const icons = { Processing: Check, Shipped: Truck, Delivered: Check };
              const Icon = icons[step];
              return (
                <div key={step} className={`timeline-step ${done ? 'done' : ''} ${isCurrent ? 'current' : ''}`}>
                  <span className="timeline-dot">
                    {done ? <Icon size={15} /> : <span className="timeline-empty" />}
                  </span>
                  <div>
                    <strong>{step}</strong>
                    <span>
                      {step === 'Processing' && 'Order confirmed and being packed'}
                      {step === 'Shipped' && 'On its way to you'}
                      {step === 'Delivered' && (order.deliveredAt ? formatDate(order.deliveredAt) : 'Delivered to your address')}
                    </span>
                  </div>
                  {index < STEPS.length - 1 && <span className="timeline-line" />}
                </div>
              );
            })}
          </div>
        )}

        <div className="order-details-grid">
          <div className="order-details-main">
            <section className="card-panel">
              <h2>Items in this order</h2>
              <div className="order-detail-items">
                {order.items.map((item) => (
                  <div className="order-detail-item" key={item.product}>
                    <Link to={`/products/${item.product}`} className="order-detail-media">
                      <SafeImage src={item.image} alt={item.name} />
                    </Link>
                    <div className="order-detail-info">
                      <Link to={`/products/${item.product}`}>{item.name}</Link>
                      <span>Qty: {item.quantity} · {formatINR(item.price)} each</span>
                    </div>
                    <span className="order-detail-price">{formatINR(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="card-panel">
              <h2>Delivery address</h2>
              <div className="address-block">
                <MapPin size={18} />
                <div>
                  <strong>{order.shippingAddress.fullName}</strong>
                  <p>
                    {order.shippingAddress.line1}
                    <br />
                    {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}
                    <br />
                    {order.shippingAddress.country}
                  </p>
                  <span>Phone: {order.shippingAddress.phone}</span>
                  <div className="address-meta">
                    {order.shippingAddress.locationSource === 'Current Location' && (
                      <span className="address-source">
                        <Crosshair size={12} /> Current location
                      </span>
                    )}
                    {Number.isFinite(order.shippingAddress.latitude) &&
                      Number.isFinite(order.shippingAddress.longitude) && (
                        <a
                          className="address-map-link"
                          href={`https://www.openstreetmap.org/?mlat=${order.shippingAddress.latitude}&mlon=${order.shippingAddress.longitude}#map=18/${order.shippingAddress.latitude}/${order.shippingAddress.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <MapPin size={12} /> View on map
                        </a>
                      )}
                  </div>
                </div>
              </div>
            </section>
          </div>

          <aside className="order-details-side">
            <section className="card-panel">
              <h2>Order summary</h2>
              <div className="summary-row">
                <span>Items ({itemCount})</span>
                <span>{formatINR(order.itemsPrice)}</span>
              </div>
              <div className="summary-row">
                <span>Shipping</span>
                <span>{order.shippingPrice === 0 ? <span className="free-text">Free</span> : formatINR(order.shippingPrice)}</span>
              </div>
              <div className="summary-row muted">
                <span>Taxes</span>
                <span>Included</span>
              </div>
              <div className="summary-total">
                <span>Total</span>
                <strong>{formatINR(order.totalPrice)}</strong>
              </div>
            </section>

            <section className="card-panel">
              <h2>Payment</h2>
              <div className="payment-summary">
                <span className="payment-summary-icon">
                  {order.paymentMethod === 'Cash on Delivery' ? <Truck size={18} /> : <CreditCard size={18} />}
                </span>
                <div>
                  <strong>{order.paymentMethod}</strong>
                  <span className={order.isPaid ? 'paid' : 'unpaid'}>
                    {order.isPaid ? `Paid ${order.paidAt ? `on ${formatDate(order.paidAt)}` : ''}` : 'Payment pending'}
                  </span>
                </div>
              </div>
              <p className="summary-footnote">
                {order.isPaid
                  ? 'Your payment has been captured successfully.'
                  : 'Please keep the exact amount ready at delivery.'}
              </p>
            </section>

            <Link to="/orders" className="btn btn-outline btn-block">
              Back to order history
            </Link>
          </aside>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this order?"
        message="The items will be returned to stock. Online payments are refunded within 5–7 business days."
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        danger
        loading={cancelling}
        onCancel={() => setConfirmCancel(false)}
        onConfirm={handleCancel}
      />
    </div>
  );
};

export default OrderDetails;
