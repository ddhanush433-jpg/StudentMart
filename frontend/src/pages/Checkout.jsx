import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Banknote,
  Check,
  CreditCard,
  Crosshair,
  Loader2,
  LocateFixed,
  Lock,
  MapPin,
  Pencil,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import SafeImage from '../components/SafeImage';
import EmptyState from '../components/EmptyState';
import { PageLoader } from '../components/Loader';
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FEE } from '../utils/constants';
import { formatINR, getErrorMessage } from '../utils/format';

const PAYMENT_OPTIONS = [
  {
    id: 'Card',
    label: 'Credit / Debit card',
    description: 'Visa, Mastercard, RuPay',
    icon: CreditCard,
  },
  {
    id: 'UPI',
    label: 'UPI',
    description: 'Google Pay, PhonePe, Paytm',
    icon: Smartphone,
  },
  {
    id: 'Cash on Delivery',
    label: 'Cash on delivery',
    description: 'Pay when your order arrives',
    icon: Banknote,
  },
];

const ADDRESS_FIELDS = ['fullName', 'phone', 'street', 'area', 'city', 'state', 'postalCode'];

const composeLine = (form) =>
  [form.houseNumber, form.street, form.area]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');

const Checkout = () => {
  const navigate = useNavigate();
  const { user, updateProfile } = useAuth();
  const { items, subtotal, loading, refresh } = useCart();
  const { notify } = useToast();

  const [addressMode, setAddressMode] = useState('manual');
  const [form, setForm] = useState(() => ({
    fullName: user?.address?.fullName || user?.name || '',
    phone: user?.phone || user?.address?.phone || '',
    houseNumber: '',
    street: user?.address?.line1 || '',
    area: '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    postalCode: user?.address?.postalCode || '',
    country: user?.address?.country || 'India',
  }));
  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('Card');
  const [card, setCard] = useState({ number: '', name: '', expiry: '', cvv: '' });
  const [upi, setUpi] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const total = subtotal + shipping;
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const composedLine = composeLine(form);

  const addressComplete = useMemo(
    () => ADDRESS_FIELDS.every((field) => String(form[field] || '').trim()),
    [form]
  );
  const phoneValid = useMemo(
    () => /^\d{10}$/.test(String(form.phone || '').replace(/\D/g, '').slice(-10)),
    [form.phone]
  );
  const pinValid = useMemo(() => /^\d{6}$/.test(String(form.postalCode || '').trim()), [form.postalCode]);
  const addressReady = addressComplete && phoneValid && pinValid;

  if (loading) return <PageLoader label="Preparing checkout…" />;

  if (!items.length) {
    return (
      <div className="container page">
        <EmptyState
          icon={ShoppingBag}
          title="Nothing to check out"
          text="Your cart is empty. Add a few products before placing an order."
          actionLabel="Browse products"
          actionTo="/products"
        />
      </div>
    );
  }

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError('');
  };

  const chooseManual = () => {
    setAddressMode('manual');
    setCoords(null);
    setError('');
  };

  const editAddress = () => {
    setAddressMode('manual');
    document.getElementById('deliveryAddress')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleUseCurrentLocation = () => {
    setError('');
    if (!navigator.geolocation) {
      notify('Location is not supported by this browser. Please enter your address manually.', 'error');
      chooseManual();
      return;
    }

    setAddressMode('current');
    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      async ({ coords: position }) => {
        setCoords({ latitude: position.latitude, longitude: position.longitude });
        try {
          const { data } = await api.get('/orders/geocode', {
            params: { lat: position.latitude, lng: position.longitude },
          });
          const location = data.location || {};
          setForm((current) => ({
            ...current,
            fullName: current.fullName || user?.name || '',
            phone: current.phone || user?.phone || '',
            houseNumber: location.houseNumber || current.houseNumber || '',
            street: location.street || location.area || '',
            area: location.area || location.street || '',
            city: location.city || '',
            state: location.state || '',
            postalCode: location.postalCode || '',
            country: location.country || 'India',
          }));
          notify('Location detected — review your delivery address');
        } catch (geoError) {
          notify(getErrorMessage(geoError), 'error');
          setAddressMode('manual');
        } finally {
          setLocating(false);
        }
      },
      (geoError) => {
        setLocating(false);
        setCoords(null);
        setAddressMode('manual');
        notify(
          geoError.code === 1
            ? 'Location permission denied. Please enter your address manually.'
            : 'Could not fetch your location. Please enter your address manually.',
          'error'
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const validate = () => {
    if (!addressReady) {
      if (!addressComplete) return 'Please complete all required delivery address fields.';
      if (!phoneValid) return 'Please enter a valid 10-digit phone number.';
      return 'Please enter a valid 6-digit PIN code.';
    }
    if (paymentMethod === 'Card') {
      const number = card.number.replace(/\s/g, '');
      if (!/^\d{16}$/.test(number)) return 'Enter a valid 16-digit card number (demo).';
      if (!card.name.trim()) return 'Enter the name on the card.';
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry)) return 'Enter card expiry as MM/YY.';
      if (!/^\d{3,4}$/.test(card.cvv)) return 'Enter a valid CVV.';
    }
    if (paymentMethod === 'UPI' && !/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(upi.trim())) {
      return 'Enter a valid UPI ID (for example, name@okhdfcbank).';
    }
    return '';
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (locating) return;

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      notify(validationError, 'error');
      return;
    }

    setSubmitting(true);
    setError('');

    const shippingAddress = {
      ...form,
      line1: composedLine,
      latitude: coords?.latitude ?? null,
      longitude: coords?.longitude ?? null,
      locationSource: coords ? 'Current Location' : 'Manual',
    };

    try {
      const { data } = await api.post('/orders', {
        shippingAddress,
        paymentMethod,
      });

      // Save the delivery details to the profile for next time (best-effort)
      try {
        await updateProfile({
          phone: form.phone,
          address: {
            fullName: form.fullName,
            phone: form.phone,
            line1: composedLine,
            city: form.city,
            state: form.state,
            postalCode: form.postalCode,
            country: form.country,
          },
        });
      } catch {
        /* non-critical */
      }

      await refresh();
      notify(
        paymentMethod === 'Cash on Delivery'
          ? 'Order placed! Pay when it arrives.'
          : 'Payment successful — your order is confirmed!'
      );
      navigate(`/orders/${data.order._id}?placed=1`, { replace: true });
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      notify(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="checkout-page page">
      <div className="container">
        <nav className="breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/cart">Cart</Link>
          <span>/</span>
          <span>Checkout</span>
        </nav>

        <div className="page-head">
          <div>
            <span className="eyebrow">Secure checkout</span>
            <h1>Complete your order</h1>
            <p>Choose where to deliver, then pick how you'd like to pay.</p>
          </div>
          <span className="checkout-secure">
            <Lock size={15} /> 256-bit secure session
          </span>
        </div>

        <form className="checkout-layout" onSubmit={handleSubmit} noValidate>
          <div className="checkout-main">
            <section className="card-panel" id="deliveryAddress">
              <div className="panel-head">
                <span className="panel-step">1</span>
                <div>
                  <h2>Delivery address</h2>
                  <p>Use your exact current location or enter the address yourself.</p>
                </div>
              </div>

              <div className="address-methods" role="radiogroup" aria-label="Delivery address method">
                <button
                  type="button"
                  role="radio"
                  aria-checked={addressMode === 'current'}
                  className={`address-method ${addressMode === 'current' ? 'active' : ''}`}
                  onClick={handleUseCurrentLocation}
                  disabled={locating}
                >
                  <span className="address-method-icon">
                    {locating ? <Loader2 size={19} className="spinner" /> : <Crosshair size={19} />}
                  </span>
                  <span className="address-method-copy">
                    <strong>Use current location</strong>
                    <span>{locating ? 'Fetching your exact location…' : 'Pinpoint your delivery spot'}</span>
                  </span>
                  <span className="address-radio">{addressMode === 'current' && <Check size={13} />}</span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={addressMode === 'manual'}
                  className={`address-method ${addressMode === 'manual' ? 'active' : ''}`}
                  onClick={chooseManual}
                >
                  <span className="address-method-icon">
                    <Pencil size={19} />
                  </span>
                  <span className="address-method-copy">
                    <strong>Enter address manually</strong>
                    <span>House, street, area, city, state, PIN</span>
                  </span>
                  <span className="address-radio">{addressMode === 'manual' && <Check size={13} />}</span>
                </button>
              </div>

              {coords && (
                <div className="location-status">
                  <LocateFixed size={17} />
                  <div>
                    <strong>Exact location captured</strong>
                    <span>
                      Lat {coords.latitude.toFixed(5)}, Lng {coords.longitude.toFixed(5)} · Add anything
                      that's missing below, then place your order.
                    </span>
                  </div>
                </div>
              )}

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="fullName">Full name *</label>
                  <input
                    id="fullName"
                    className="input"
                    value={form.fullName}
                    onChange={(event) => updateField('fullName', event.target.value)}
                    autoComplete="name"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="phone">Phone number *</label>
                  <input
                    id="phone"
                    className="input"
                    value={form.phone}
                    onChange={(event) => updateField('phone', event.target.value)}
                    autoComplete="tel"
                    placeholder="98765 43210"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="houseNumber">House / flat / room no.</label>
                  <input
                    id="houseNumber"
                    className="input"
                    value={form.houseNumber}
                    onChange={(event) => updateField('houseNumber', event.target.value)}
                    autoComplete="address-line1"
                    placeholder="Room 204"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="area">Area / locality *</label>
                  <input
                    id="area"
                    className="input"
                    value={form.area}
                    onChange={(event) => updateField('area', event.target.value)}
                    placeholder="Ganga Hostel, IIT Campus"
                    required
                  />
                </div>
                <div className="form-group form-span-2">
                  <label htmlFor="street">Street / road *</label>
                  <input
                    id="street"
                    className="input"
                    value={form.street}
                    onChange={(event) => updateField('street', event.target.value)}
                    autoComplete="address-line2"
                    placeholder="3rd Cross Road"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="city">City *</label>
                  <input
                    id="city"
                    className="input"
                    value={form.city}
                    onChange={(event) => updateField('city', event.target.value)}
                    autoComplete="address-level2"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="state">State *</label>
                  <input
                    id="state"
                    className="input"
                    value={form.state}
                    onChange={(event) => updateField('state', event.target.value)}
                    autoComplete="address-level1"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="postalCode">PIN code *</label>
                  <input
                    id="postalCode"
                    className="input"
                    value={form.postalCode}
                    onChange={(event) => updateField('postalCode', event.target.value)}
                    autoComplete="postal-code"
                    inputMode="numeric"
                    placeholder="560001"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="country">Country *</label>
                  <input
                    id="country"
                    className="input"
                    value={form.country}
                    onChange={(event) => updateField('country', event.target.value)}
                    autoComplete="country-name"
                    required
                  />
                </div>
              </div>
            </section>

            <section className="card-panel">
              <div className="panel-head">
                <span className="panel-step">2</span>
                <div>
                  <h2>Payment method</h2>
                  <p>All transactions are encrypted and secure.</p>
                </div>
              </div>

              <div className="payment-options">
                {PAYMENT_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const active = paymentMethod === option.id;
                  return (
                    <button
                      type="button"
                      key={option.id}
                      className={`payment-option ${active ? 'active' : ''}`}
                      onClick={() => setPaymentMethod(option.id)}
                      aria-pressed={active}
                    >
                      <span className="payment-icon">
                        <Icon size={19} />
                      </span>
                      <span className="payment-label">
                        <strong>{option.label}</strong>
                        <span>{option.description}</span>
                      </span>
                      <span className="payment-radio">{active && <Check size={13} />}</span>
                    </button>
                  );
                })}
              </div>

              {paymentMethod === 'Card' && (
                <div className="payment-fields">
                  <div className="form-grid">
                    <div className="form-group form-span-2">
                      <label htmlFor="cardNumber">Card number (demo)</label>
                      <input
                        id="cardNumber"
                        className="input"
                        inputMode="numeric"
                        value={card.number}
                        onChange={(event) =>
                          setCard((current) => ({
                            ...current,
                            number: event.target.value
                              .replace(/\D/g, '')
                              .slice(0, 16)
                              .replace(/(\d{4})(?=\d)/g, '$1 '),
                          }))
                        }
                        placeholder="4242 4242 4242 4242"
                        autoComplete="cc-number"
                      />
                    </div>
                    <div className="form-group form-span-2">
                      <label htmlFor="cardName">Name on card</label>
                      <input
                        id="cardName"
                        className="input"
                        value={card.name}
                        onChange={(event) => setCard((current) => ({ ...current, name: event.target.value }))}
                        autoComplete="cc-name"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="expiry">Expiry (MM/YY)</label>
                      <input
                        id="expiry"
                        className="input"
                        value={card.expiry}
                        onChange={(event) => {
                          const digits = event.target.value.replace(/\D/g, '').slice(0, 4);
                          const formatted = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
                          setCard((current) => ({ ...current, expiry: formatted }));
                        }}
                        placeholder="08/29"
                        autoComplete="cc-exp"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="cvv">CVV</label>
                      <input
                        id="cvv"
                        className="input"
                        type="password"
                        inputMode="numeric"
                        value={card.cvv}
                        onChange={(event) =>
                          setCard((current) => ({ ...current, cvv: event.target.value.replace(/\D/g, '').slice(0, 4) }))
                        }
                        placeholder="123"
                        autoComplete="cc-csc"
                      />
                    </div>
                  </div>
                  <p className="demo-note">
                    <ShieldCheck size={14} /> Demo checkout — no real payment is processed or stored.
                  </p>
                </div>
              )}

              {paymentMethod === 'UPI' && (
                <div className="payment-fields">
                  <div className="form-group">
                    <label htmlFor="upi">UPI ID</label>
                    <input
                      id="upi"
                      className="input"
                      value={upi}
                      onChange={(event) => setUpi(event.target.value)}
                      placeholder="yourname@okhdfcbank"
                    />
                  </div>
                  <p className="demo-note">
                    <ShieldCheck size={14} /> Demo checkout — in production this would open your UPI app.
                  </p>
                </div>
              )}

              {paymentMethod === 'Cash on Delivery' && (
                <div className="payment-fields">
                  <p className="demo-note">
                    <Banknote size={14} /> Keep {formatINR(total)} ready at delivery. Our agent will collect it at your door.
                  </p>
                </div>
              )}
            </section>
          </div>

          <aside className="checkout-summary">
            <div className="card-panel">
              <div className="summary-head">
                <h2>Order summary</h2>
                <Link to="/cart" className="text-link">
                  Edit cart
                </Link>
              </div>

              <div className="delivery-review">
                <div className="delivery-review-head">
                  <span>
                    <MapPin size={14} /> Deliver to
                  </span>
                  <button type="button" className="text-link" onClick={editAddress}>
                    Edit
                  </button>
                </div>
                {addressReady ? (
                  <>
                    <strong>{form.fullName}</strong>
                    <p>
                      {composedLine}
                      <br />
                      {form.city}, {form.state} {form.postalCode}
                      <br />
                      {form.country}
                    </p>
                    <span className="delivery-review-phone">{form.phone}</span>
                    <span className={`delivery-source ${coords ? 'located' : ''}`}>
                      {coords ? (
                        <>
                          <Crosshair size={12} /> Current location
                        </>
                      ) : (
                        <>
                          <Pencil size={12} /> Manual address
                        </>
                      )}
                    </span>
                  </>
                ) : (
                  <p className="delivery-review-empty">
                    Select or enter a valid delivery address to continue.
                  </p>
                )}
              </div>

              <div className="checkout-items">
                {items.map(({ product, quantity }) => (
                  <div className="checkout-item" key={product._id}>
                    <div className="checkout-item-media">
                      <SafeImage src={product.image} alt={product.name} />
                      <span className="checkout-qty">{quantity}</span>
                    </div>
                    <div className="checkout-item-info">
                      <strong>{product.name}</strong>
                      <span>{product.category}</span>
                    </div>
                    <span className="checkout-item-price">{formatINR(product.price * quantity)}</span>
                  </div>
                ))}
              </div>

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

              {error && <div className="form-error">{error}</div>}

              <button
                type="submit"
                className="btn btn-primary btn-block btn-lg"
                disabled={submitting || locating || !addressReady}
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="spinner" /> Placing order…
                  </>
                ) : (
                  <>
                    {paymentMethod === 'Cash on Delivery' ? 'Place order' : 'Pay securely'} · {formatINR(total)}
                    <ArrowRight size={17} />
                  </>
                )}
              </button>

              {!addressReady && !error && (
                <p className="checkout-address-hint">
                  Add a valid delivery address to place your order.
                </p>
              )}

              <div className="secure-note">
                <Lock size={15} />
                <span>Prices and stock are verified on our server before payment.</span>
              </div>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
};

export default Checkout;
