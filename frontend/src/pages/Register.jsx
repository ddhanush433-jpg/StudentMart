import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/format';
import AuthLayout from '../components/AuthLayout';

const Register = () => {
  const { user, register } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [agree, setAgree] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const rawFrom = location.state?.from;
  const from = typeof rawFrom === 'string' && rawFrom.startsWith('/') ? rawFrom : null;

  if (user) {
    return <Navigate to={from || (user.role === 'admin' ? '/admin' : '/')} replace />;
  }

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name.trim()) return setError('Please enter your full name.');
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError('Please enter a valid email address.');
    if (form.password.length < 6) return setError('Password must be at least 6 characters long.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    if (!agree) return setError('Please accept the community guidelines to continue.');

    setSubmitting(true);
    setError('');
    try {
      const created = await register(form.name.trim(), form.email.trim(), form.password);
      notify(`Welcome to Student Mart, ${created.name.split(' ')[0]}!`);
      navigate(from || '/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Join the campus store"
      title="Your student setup starts here."
      subtitle="Create a free account to shop student-priced essentials, save favourites and track every order."
    >
      <div className="auth-card-head">
        <span className="eyebrow">Create account</span>
        <h2>Join Student Mart</h2>
        <p>It takes less than a minute — no student ID required.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="name">Full name</label>
          <div className="input-icon-wrap">
            <User size={17} />
            <input
              id="name"
              className="input"
              value={form.name}
              onChange={(event) => updateField('name', event.target.value)}
              placeholder="Aarav Sharma"
              autoComplete="name"
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="email">Email address</label>
          <div className="input-icon-wrap">
            <Mail size={17} />
            <input
              id="email"
              type="email"
              className="input"
              value={form.email}
              onChange={(event) => updateField('email', event.target.value)}
              placeholder="you@college.edu"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div className="form-grid auth-form-grid">
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="input-icon-wrap">
              <Lock size={17} />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className="input"
                value={form.password}
                onChange={(event) => updateField('password', event.target.value)}
                placeholder="Min. 6 characters"
                autoComplete="new-password"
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
          <div className="form-group">
            <label htmlFor="confirm">Confirm password</label>
            <div className="input-icon-wrap">
              <Lock size={17} />
              <input
                id="confirm"
                type={showPassword ? 'text' : 'password'}
                className="input"
                value={form.confirm}
                onChange={(event) => updateField('confirm', event.target.value)}
                placeholder="Repeat password"
                autoComplete="new-password"
                required
              />
            </div>
          </div>
        </div>

        <label className="check-row auth-agree">
          <input type="checkbox" checked={agree} onChange={(event) => setAgree(event.target.checked)} />
          <span>I agree to the Student Mart community guidelines and fair-use policy.</span>
        </label>

        {error && <div className="form-error">{error}</div>}

        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 size={18} className="spinner" /> Creating account…
            </>
          ) : (
            'Create my account'
          )}
        </button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login" state={{ from }}>Log in</Link>
      </p>
    </AuthLayout>
  );
};

export default Register;
