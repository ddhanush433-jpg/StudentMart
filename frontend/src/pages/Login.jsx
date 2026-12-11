import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/format';
import AuthLayout from '../components/AuthLayout';

const Login = () => {
  const { user, login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const rawFrom = location.state?.from;
  const from = typeof rawFrom === 'string' && rawFrom.startsWith('/') ? rawFrom : null;

  if (user) {
    return <Navigate to={from || (user.role === 'admin' ? '/admin' : '/')} replace />;
  }

  const fillDemo = (role) => {
    if (role === 'admin') {
      setEmail('admin@studentmart.com');
      setPassword('Admin@123');
    } else {
      setEmail('student@studentmart.com');
      setPassword('Student@123');
    }
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedIn = await login(email.trim(), password);
      notify(`Welcome back, ${loggedIn.name.split(' ')[0]}!`);
      navigate(from || (loggedIn.role === 'admin' ? '/admin' : '/'), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Campus life, sorted."
      subtitle="Your books, tech and everyday essentials are one login away. Pick up right where you left off."
    >
      <div className="auth-card-head">
        <span className="eyebrow">Log in</span>
        <h2>Welcome back to Student Mart</h2>
        <p>Enter your details to access your cart, wishlist and orders.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="email">Email address</label>
          <div className="input-icon-wrap">
            <Mail size={17} />
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@college.edu"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <div className="input-icon-wrap">
            <Lock size={17} />
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              className="input"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="eye-btn"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        {error && <div className="form-error">{error}</div>}

        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 size={18} className="spinner" /> Logging in…
            </>
          ) : (
            'Log in'
          )}
        </button>

        <div className="secure-note auth-secure-note">
          <ShieldCheck size={15} />
          <span>Protected with JWT authentication</span>
        </div>
      </form>

      <div className="demo-box">
        <div className="demo-box-head">
          <strong>Try a demo account</strong>
          <span>Instant demo credentials — no signup needed</span>
        </div>
        <div className="demo-buttons">
          <button type="button" onClick={() => fillDemo('student')}>
            <span>Student demo</span>
            <small>student@studentmart.com</small>
          </button>
          <button type="button" onClick={() => fillDemo('admin')}>
            <span>Admin demo</span>
            <small>admin@studentmart.com</small>
          </button>
        </div>
      </div>

      <p className="auth-switch">
        New to Student Mart? <Link to="/register" state={{ from }}>Create an account</Link>
      </p>
    </AuthLayout>
  );
};

export default Login;
