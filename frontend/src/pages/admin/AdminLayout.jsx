import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  Store,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const NAV_LINKS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/users', label: 'Users', icon: Users },
];

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const handleLogout = () => {
    logout();
    notify('Logged out of the admin console', 'info');
    navigate('/');
  };

  const initials = (user?.name || 'A')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar ${open ? 'open' : ''}`}>
        <div className="admin-brand-row">
          <Link to="/" className="admin-brand">
            <span className="brand-mark">
              <ShoppingBag size={19} />
            </span>
            <span>
              Student<span>Mart</span>
            </span>
          </Link>
          <button type="button" className="admin-close" onClick={() => setOpen(false)} aria-label="Close sidebar">
            <X size={20} />
          </button>
        </div>
        <span className="admin-console-label">Admin console</span>

        <nav className="admin-nav">
          {NAV_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={19} />
                <span>{link.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar-foot">
          <Link to="/" className="admin-side-link">
            <Store size={18} /> Back to store
          </Link>
          <button type="button" className="admin-side-link" onClick={handleLogout}>
            <LogOut size={18} /> Log out
          </button>
          <div className="admin-side-user">
            <span className="avatar small">{initials}</span>
            <div>
              <strong>{user?.name}</strong>
              <span>{user?.email}</span>
            </div>
          </div>
        </div>
      </aside>

      {open && <div className="admin-backdrop" onClick={() => setOpen(false)} />}

      <div className="admin-main">
        <header className="admin-topbar">
          <button type="button" className="icon-btn admin-menu-btn" onClick={() => setOpen(true)} aria-label="Open admin menu">
            <Menu size={22} />
          </button>
          <div className="admin-topbar-title">
            <span>Admin console</span>
            <strong>Manage your store</strong>
          </div>
          <div className="admin-topbar-actions">
            <Link to="/" className="btn btn-outline btn-sm admin-view-store">
              <ArrowLeft size={15} /> View store
            </Link>
            <span className="avatar small">{initials}</span>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
