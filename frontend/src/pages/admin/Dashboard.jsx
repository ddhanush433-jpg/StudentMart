import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  IndianRupee,
  Loader2,
  Package,
  Plus,
  ShoppingBag,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { PageLoader } from '../../components/Loader';
import SafeImage from '../../components/SafeImage';
import {
  formatDate,
  formatINR,
  getErrorMessage,
  shortId,
  statusTone,
} from '../../utils/format';
import { ORDER_STATUSES } from '../../utils/constants';

const Dashboard = () => {
  const { notify } = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/stats');
      setStats(data);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      notify(message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  if (loading) return <PageLoader label="Loading dashboard…" />;

  if (error || !stats) {
    return (
      <div className="admin-panel inline-error">
        <p>{error || 'Unable to load dashboard statistics.'}</p>
        <button type="button" className="btn btn-primary btn-sm" onClick={fetchStats}>
          Try again
        </button>
      </div>
    );
  }

  const { totals, ordersByStatus, recentOrders, lowStock, topProducts, salesLast7Days } = stats;
  const maxRevenue = Math.max(...salesLast7Days.map((day) => day.revenue), 1);
  const weekRevenue = salesLast7Days.reduce((sum, day) => sum + day.revenue, 0);
  const totalStatusOrders = Object.values(ordersByStatus).reduce((sum, value) => sum + value, 0);
  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Overview</span>
          <h1>Dashboard</h1>
          <p>{today} · Here's how Student Mart is doing.</p>
        </div>
        <Link to="/admin/products/new" className="btn btn-primary">
          <Plus size={17} /> Add product
        </Link>
      </div>

      <div className="admin-stat-grid">
        <div className="admin-stat-card stat-indigo">
          <div className="stat-icon"><Wallet size={20} /></div>
          <div>
            <span className="stat-label">Total revenue</span>
            <strong className="stat-value">{formatINR(totals.revenue)}</strong>
            <span className="stat-sub">Excludes cancelled orders</span>
          </div>
        </div>
        <div className="admin-stat-card stat-blue">
          <div className="stat-icon"><ShoppingBag size={20} /></div>
          <div>
            <span className="stat-label">Total orders</span>
            <strong className="stat-value">{totals.orders}</strong>
            <span className="stat-sub">{totals.pendingOrders} awaiting action</span>
          </div>
        </div>
        <div className="admin-stat-card stat-emerald">
          <div className="stat-icon"><Users size={20} /></div>
          <div>
            <span className="stat-label">Students</span>
            <strong className="stat-value">{totals.users}</strong>
            <span className="stat-sub">Registered customers</span>
          </div>
        </div>
        <div className="admin-stat-card stat-amber">
          <div className="stat-icon"><Package size={20} /></div>
          <div>
            <span className="stat-label">Products</span>
            <strong className="stat-value">{totals.products}</strong>
            <span className="stat-sub">{totals.lowStock} low on stock</span>
          </div>
        </div>
      </div>

      <div className="admin-dash-grid">
        <section className="admin-panel chart-panel span-2">
          <div className="admin-panel-head">
            <div>
              <h2>Revenue overview</h2>
              <p>Last 7 days · {formatINR(weekRevenue)} earned</p>
            </div>
            <span className="trend-pill">
              <TrendingUp size={14} /> Live
            </span>
          </div>

          <div className="bar-chart">
            {salesLast7Days.map((day) => (
              <div className="bar-col" key={day.date} title={`${day.label}: ${formatINR(day.revenue)} (${day.orders} orders)`}>
                <div className="bar-value">{day.revenue ? formatINR(day.revenue) : ''}</div>
                <div className="bar-track">
                  <div
                    className={`bar-fill ${day.revenue ? '' : 'empty'}`}
                    style={{ height: `${day.revenue ? Math.max(8, (day.revenue / maxRevenue) * 100) : 3}%` }}
                  />
                </div>
                <span className="bar-label">{day.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="admin-panel status-panel">
          <div className="admin-panel-head">
            <div>
              <h2>Order status</h2>
              <p>{totalStatusOrders} orders in total</p>
            </div>
          </div>
          <div className="status-breakdown">
            {ORDER_STATUSES.map((status) => {
              const count = ordersByStatus[status] || 0;
              const percent = totalStatusOrders ? Math.round((count / totalStatusOrders) * 100) : 0;
              return (
                <div key={status} className="status-row">
                  <div className="status-row-head">
                    <span className={`status-dot ${statusTone(status)}`} />
                    <span>{status}</span>
                    <strong>{count}</strong>
                  </div>
                  <div className="status-bar">
                    <span className={`status-bar-fill ${statusTone(status)}`} style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <Link to="/admin/orders" className="text-link status-link">
            Manage orders <ArrowRight size={15} />
          </Link>
        </section>

        <section className="admin-panel span-2">
          <div className="admin-panel-head">
            <div>
              <h2>Recent orders</h2>
              <p>The latest purchases from your store</p>
            </div>
            <Link to="/admin/orders" className="text-link">
              View all <ArrowRight size={15} />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="inline-empty">No orders yet. Orders will appear here as students shop.</div>
          ) : (
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order._id}>
                      <td>
                        <Link to={`/orders/${order._id}`} className="table-link">
                          #SM-{shortId(order._id)}
                        </Link>
                      </td>
                      <td>
                        <span className="table-primary">{order.user?.name || 'Deleted user'}</span>
                        <span className="table-sub">{order.user?.email || '—'}</span>
                      </td>
                      <td className="nowrap">{formatDate(order.createdAt)}</td>
                      <td className="table-strong">{formatINR(order.totalPrice)}</td>
                      <td>
                        <span className={`status-badge ${statusTone(order.status)}`}>{order.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head">
            <div>
              <h2>Low stock</h2>
              <p>Restock these soon</p>
            </div>
            <Link to="/admin/products" className="text-link">
              All products
            </Link>
          </div>

          {lowStock.length === 0 ? (
            <div className="inline-empty small">All products are well stocked.</div>
          ) : (
            <div className="low-stock-list">
              {lowStock.map((product) => (
                <Link to={`/admin/products/${product._id}/edit`} className="low-stock-item" key={product._id}>
                  <SafeImage src={product.image} alt={product.name} />
                  <div>
                    <strong>{product.name}</strong>
                    <span>{product.category}</span>
                  </div>
                  <span className={`stock-pill ${product.stock === 0 ? 'out' : 'low'}`}>
                    {product.stock === 0 ? 'Out' : `${product.stock} left`}
                  </span>
                </Link>
              ))}
            </div>
          )}

          {totals.lowStock > 0 && (
            <div className="low-stock-alert">
              <AlertTriangle size={16} /> {totals.lowStock} product{totals.lowStock === 1 ? '' : 's'} need attention
            </div>
          )}
        </section>

        <section className="admin-panel span-3">
          <div className="admin-panel-head">
            <div>
              <h2>Top selling products</h2>
              <p>Ranked by revenue across all completed orders</p>
            </div>
          </div>

          {topProducts.length === 0 ? (
            <div className="inline-empty">No sales data yet — your best sellers will show up here.</div>
          ) : (
            <div className="top-products-grid">
              {topProducts.map((product, index) => (
                <div className="top-product" key={product._id}>
                  <span className="top-rank">#{index + 1}</span>
                  <SafeImage src={product.image} alt={product.name} />
                  <div className="top-product-info">
                    <strong>{product.name}</strong>
                    <span>{product.sold} sold</span>
                  </div>
                  <span className="top-revenue">{formatINR(product.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="admin-quick-actions">
        <h2>Quick actions</h2>
        <div>
          <Link to="/admin/products/new" className="quick-action">
            <span><Plus size={18} /></span>
            <div><strong>Add a product</strong><span>List something new for students</span></div>
          </Link>
          <Link to="/admin/orders" className="quick-action">
            <span><ShoppingBag size={18} /></span>
            <div><strong>Process orders</strong><span>Update packing & delivery status</span></div>
          </Link>
          <Link to="/admin/users" className="quick-action">
            <span><Users size={18} /></span>
            <div><strong>Manage users</strong><span>View customers and admin access</span></div>
          </Link>
          <Link to="/admin/products" className="quick-action">
            <span><IndianRupee size={18} /></span>
            <div><strong>Review pricing</strong><span>Update prices and stock levels</span></div>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
