import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Loader2,
  Package,
  ShoppingBag,
} from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import { PageLoader } from '../components/Loader';
import { formatDate, formatINR, getErrorMessage, shortId, statusTone } from '../utils/format';
import { ORDER_STATUSES } from '../utils/constants';

const TABS = ['All', ...ORDER_STATUSES];

const Orders = () => {
  const { notify } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('All');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/orders/mine');
      setOrders(data.orders);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const { data } = await api.put(`/orders/${cancelTarget._id}/cancel`);
      setOrders((current) => current.map((order) => (order._id === data.order._id ? data.order : order)));
      notify('Order cancelled successfully');
      setCancelTarget(null);
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    } finally {
      setCancelling(false);
    }
  };

  const filtered = tab === 'All' ? orders : orders.filter((order) => order.status === tab);
  const counts = orders.reduce(
    (acc, order) => {
      acc.All += 1;
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    },
    { All: 0 }
  );

  if (loading) return <PageLoader label="Loading your orders…" />;

  return (
    <div className="orders-page page">
      <div className="container">
        <nav className="breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <span>My orders</span>
        </nav>

        <div className="page-head">
          <div>
            <span className="eyebrow">Order history</span>
            <h1>My orders</h1>
            <p>Track deliveries, review past purchases and manage your orders.</p>
          </div>
        </div>

        {error ? (
          <div className="inline-error">
            <p>{error}</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={fetchOrders}>
              Try again
            </button>
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No orders yet"
            text="When you place an order, it will show up here with live status updates."
            actionLabel="Start shopping"
            actionTo="/products"
          />
        ) : (
          <>
            <div className="tabs order-tabs" role="tablist" aria-label="Filter orders">
              {TABS.map((status) => (
                <button
                  key={status}
                  type="button"
                  role="tab"
                  aria-selected={tab === status}
                  className={`tab ${tab === status ? 'active' : ''}`}
                  onClick={() => setTab(status)}
                >
                  {status}
                  <span className="tab-count">{counts[status] || 0}</span>
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div className="inline-empty">No {tab.toLowerCase()} orders found.</div>
            ) : (
              <div className="orders-list">
                {filtered.map((order) => {
                  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
                  return (
                    <article className="order-card" key={order._id}>
                      <div className="order-card-head">
                        <div className="order-head-id">
                          <span className="order-icon">
                            <Package size={17} />
                          </span>
                          <div>
                            <strong>Order #SM-{shortId(order._id)}</strong>
                            <span>
                              <CalendarDays size={13} /> {formatDate(order.createdAt)}
                            </span>
                          </div>
                        </div>
                        <span className={`status-badge ${statusTone(order.status)}`}>{order.status}</span>
                      </div>

                      <div className="order-card-body">
                        <div className="order-thumbs">
                          {order.items.slice(0, 4).map((item, index) => (
                            <img key={`${item.product}-${index}`} src={item.image} alt={item.name} onError={(event) => { event.currentTarget.src = '/images/placeholder.svg'; }} />
                          ))}
                          {order.items.length > 4 && <span className="more-thumb">+{order.items.length - 4}</span>}
                        </div>

                        <div className="order-facts">
                          <span><strong>{itemCount}</strong> item{itemCount === 1 ? '' : 's'}</span>
                          <span className="order-fact-divider" />
                          <span>Payment: <strong>{order.isPaid ? 'Paid' : order.paymentMethod}</strong></span>
                          <span className="order-fact-divider" />
                          <span>Total: <strong>{formatINR(order.totalPrice)}</strong></span>
                        </div>
                      </div>

                      <div className="order-card-foot">
                        <span className="order-items-preview">
                          {order.items.slice(0, 2).map((item) => item.name).join(', ')}
                          {order.items.length > 2 ? ` +${order.items.length - 2} more` : ''}
                        </span>
                        <div className="order-actions">
                          {order.status === 'Processing' && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm danger-text"
                              onClick={() => setCancelTarget(order)}
                            >
                              Cancel order
                            </button>
                          )}
                          <Link to={`/orders/${order._id}`} className="btn btn-outline btn-sm">
                            View details <ArrowRight size={15} />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this order?"
        message="The items will be returned to stock and this action can't be undone."
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        danger
        loading={cancelling}
        onCancel={() => setCancelTarget(null)}
        onConfirm={handleCancel}
      />
    </div>
  );
};

export default Orders;
