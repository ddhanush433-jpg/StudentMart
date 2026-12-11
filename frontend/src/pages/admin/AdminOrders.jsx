import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  IndianRupee,
  Loader2,
  Package,
  Search,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { TableSkeleton } from '../../components/Loader';
import EmptyState from '../../components/EmptyState';
import ConfirmDialog from '../../components/ConfirmDialog';
import {
  formatDate,
  formatINR,
  getErrorMessage,
  shortId,
  statusTone,
} from '../../utils/format';
import { ORDER_STATUSES } from '../../utils/constants';

const TABS = ['All', ...ORDER_STATUSES];

const AdminOrders = () => {
  const { notify } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('All');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [cancelDialog, setCancelDialog] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/orders');
      setOrders(data.orders);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      notify(message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const updateStatus = async (order, status) => {
    setUpdatingId(order._id);
    try {
      const { data } = await api.put(`/admin/orders/${order._id}/status`, { status });
      setOrders((current) => current.map((item) => (item._id === order._id ? { ...item, ...data.order } : item)));
      notify(data.message || `Order marked as ${status}`);
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleStatusChange = (order, status) => {
    if (status === order.status) return;
    if (status === 'Cancelled') {
      setCancelDialog({ order, status });
      return;
    }
    updateStatus(order, status);
  };

  const confirmCancel = async () => {
    if (!cancelDialog) return;
    setCancelling(true);
    await updateStatus(cancelDialog.order, 'Cancelled');
    setCancelling(false);
    setCancelDialog(null);
  };

  const counts = orders.reduce(
    (acc, order) => {
      acc.All += 1;
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    },
    { All: 0 }
  );

  const revenue = orders
    .filter((order) => order.status !== 'Cancelled')
    .reduce((sum, order) => sum + order.totalPrice, 0);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (tab !== 'All' && order.status !== tab) return false;
      if (!term) return true;
      return (
        shortId(order._id).toLowerCase().includes(term) ||
        order._id.toLowerCase().includes(term) ||
        (order.user?.name || '').toLowerCase().includes(term) ||
        (order.user?.email || '').toLowerCase().includes(term)
      );
    });
  }, [orders, tab, search]);

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Fulfilment</span>
          <h1>Orders</h1>
          <p>Track payments and keep deliveries moving.</p>
        </div>
      </div>

      <div className="admin-inline-stats">
        <div>
          <span className="inline-stat-icon indigo"><ShoppingBag size={17} /></span>
          <div><span>Total orders</span><strong>{orders.length}</strong></div>
        </div>
        <div>
          <span className="inline-stat-icon amber"><Package size={17} /></span>
          <div><span>Processing</span><strong>{counts.Processing || 0}</strong></div>
        </div>
        <div>
          <span className="inline-stat-icon blue"><Truck size={17} /></span>
          <div><span>Delivered</span><strong>{counts.Delivered || 0}</strong></div>
        </div>
        <div>
          <span className="inline-stat-icon emerald"><IndianRupee size={17} /></span>
          <div><span>Net revenue</span><strong>{formatINR(revenue)}</strong></div>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={17} />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search order ID, student name or email…"
            aria-label="Search orders"
          />
          {search && (
            <button type="button" className="icon-btn search-clear" onClick={() => setSearch('')} aria-label="Clear search">
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="tabs admin-tabs" role="tablist" aria-label="Filter orders by status">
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

      <div className="admin-panel no-pad">
        {error ? (
          <div className="inline-error">
            <p>{error}</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={fetchOrders}>
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="admin-pad">
            <TableSkeleton rows={6} cols={6} />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No orders found"
            text={orders.length === 0 ? 'Orders will appear here as students check out.' : 'Try a different status or search term.'}
          />
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Student</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th className="align-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => {
                  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
                  const locked = order.status === 'Cancelled' || order.status === 'Delivered';
                  return (
                    <tr key={order._id}>
                      <td>
                        <span className="table-primary mono">#SM-{shortId(order._id)}</span>
                        <span className={`status-badge sm ${statusTone(order.status)}`}>{order.status}</span>
                      </td>
                      <td>
                        <span className="table-primary">{order.user?.name || 'Deleted user'}</span>
                        <span className="table-sub">{order.user?.email || '—'}</span>
                      </td>
                      <td className="nowrap">{formatDate(order.createdAt)}</td>
                      <td>{itemCount}</td>
                      <td className="table-strong">{formatINR(order.totalPrice)}</td>
                      <td>
                        <span className={`pay-chip ${order.isPaid ? 'paid' : 'pending'}`}>
                          {order.isPaid ? 'Paid' : 'Pending'}
                        </span>
                        <span className="table-sub">{order.paymentMethod}</span>
                      </td>
                      <td>
                        <div className="status-select-wrap">
                          <select
                            className={`select select-sm status-select ${statusTone(order.status)}`}
                            value={order.status}
                            onChange={(event) => handleStatusChange(order, event.target.value)}
                            disabled={locked || updatingId === order._id}
                            aria-label={`Update status for order ${shortId(order._id)}`}
                          >
                            {ORDER_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                          {updatingId === order._id && <Loader2 size={15} className="spinner status-spinner" />}
                        </div>
                      </td>
                      <td className="align-right">
                        <Link to={`/orders/${order._id}`} className="table-action-btn wide" title="View order">
                          View <ArrowRight size={14} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(cancelDialog)}
        title="Cancel this order?"
        message={`Order #SM-${shortId(cancelDialog?.order?._id || '')} will be cancelled and items returned to stock. Paid amounts are refunded within 5–7 business days.`}
        confirmLabel="Cancel order"
        danger
        loading={cancelling}
        onCancel={() => setCancelDialog(null)}
        onConfirm={confirmCancel}
      />
    </div>
  );
};

export default AdminOrders;
