import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Image as ImageIcon, Loader2, Save } from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { PageLoader } from '../../components/Loader';
import SafeImage from '../../components/SafeImage';
import { getErrorMessage } from '../../utils/format';
import { CATEGORIES } from '../../utils/constants';

const EMPTY_FORM = {
  name: '',
  brand: 'Student Mart',
  category: 'Books',
  price: '',
  oldPrice: '',
  stock: '',
  image: '',
  description: '',
  highlights: '',
  featured: false,
};

const ProductForm = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { notify } = useToast();

  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return undefined;
    let active = true;

    api
      .get(`/products/${id}`)
      .then(({ data }) => {
        if (!active) return;
        const product = data.product;
        setForm({
          name: product.name,
          brand: product.brand || 'Student Mart',
          category: product.category,
          price: String(product.price),
          oldPrice: String(product.oldPrice || ''),
          stock: String(product.stock),
          image: product.image,
          description: product.description,
          highlights: (product.highlights || []).join('\n'),
          featured: Boolean(product.featured),
        });
      })
      .catch((err) => {
        const message = getErrorMessage(err);
        setError(message);
        notify(message, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEdit, notify]);

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name.trim()) return setError('Product name is required.');
    if (!form.description.trim()) return setError('Product description is required.');
    if (!form.image.trim()) return setError('Product image is required.');
    if (form.price === '' || Number(form.price) < 0) return setError('Enter a valid price.');
    if (form.stock === '' || Number(form.stock) < 0) return setError('Enter a valid stock quantity.');
    if (form.oldPrice !== '' && Number(form.oldPrice) < Number(form.price)) {
      return setError('Original price should be higher than the selling price.');
    }

    setSaving(true);
    setError('');

    const payload = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      category: form.category,
      price: Number(form.price),
      oldPrice: form.oldPrice === '' ? 0 : Number(form.oldPrice),
      stock: Number(form.stock),
      image: form.image.trim(),
      description: form.description.trim(),
      highlights: form.highlights
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      featured: form.featured,
    };

    try {
      if (isEdit) {
        await api.put(`/products/${id}`, payload);
        notify('Product updated successfully');
      } else {
        await api.post('/products', payload);
        notify('Product created successfully');
      }
      navigate('/admin/products');
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      notify(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader label="Loading product…" />;

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <Link to="/admin/products" className="back-link">
            <ArrowLeft size={16} /> Back to products
          </Link>
          <span className="eyebrow">{isEdit ? 'Edit product' : 'New product'}</span>
          <h1>{isEdit ? 'Edit product' : 'Add a new product'}</h1>
          <p>{isEdit ? 'Update the details shown in your store.' : 'List a new item for students to shop.'}</p>
        </div>
      </div>

      <form className="admin-form" onSubmit={handleSubmit}>
        <div className="admin-form-main">
          <section className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2>Basic information</h2>
                <p>The name, category and pricing students will see.</p>
              </div>
            </div>
            <div className="form-grid">
              <div className="form-group form-span-2">
                <label htmlFor="name">Product name *</label>
                <input
                  id="name"
                  className="input"
                  value={form.name}
                  onChange={(event) => update('name', event.target.value)}
                  placeholder="e.g. Premium A5 Dotted Notebook"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="brand">Brand</label>
                <input
                  id="brand"
                  className="input"
                  value={form.brand}
                  onChange={(event) => update('brand', event.target.value)}
                  placeholder="Student Mart"
                />
              </div>
              <div className="form-group">
                <label htmlFor="category">Category *</label>
                <select
                  id="category"
                  className="select"
                  value={form.category}
                  onChange={(event) => update('category', event.target.value)}
                >
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="price">Selling price (₹) *</label>
                <input
                  id="price"
                  type="number"
                  min="0"
                  step="1"
                  className="input"
                  value={form.price}
                  onChange={(event) => update('price', event.target.value)}
                  placeholder="399"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="oldPrice">Original price (₹)</label>
                <input
                  id="oldPrice"
                  type="number"
                  min="0"
                  step="1"
                  className="input"
                  value={form.oldPrice}
                  onChange={(event) => update('oldPrice', event.target.value)}
                  placeholder="599"
                />
                <small className="field-hint">Shown struck through next to the selling price.</small>
              </div>
              <div className="form-group">
                <label htmlFor="stock">Stock quantity *</label>
                <input
                  id="stock"
                  type="number"
                  min="0"
                  step="1"
                  className="input"
                  value={form.stock}
                  onChange={(event) => update('stock', event.target.value)}
                  placeholder="25"
                  required
                />
              </div>
              <div className="form-group toggle-group">
                <label className="toggle-row">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(event) => update('featured', event.target.checked)}
                  />
                  <span>
                    <strong>Feature on homepage</strong>
                    <small>Featured products appear in the student favourites section.</small>
                  </span>
                </label>
              </div>
            </div>
          </section>

          <section className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2>Description & highlights</h2>
                <p>Help students understand exactly what they're buying.</p>
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="description">Description *</label>
              <textarea
                id="description"
                className="textarea"
                rows={5}
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
                placeholder="Describe the product, who it's for and why it's great value…"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="highlights">Highlights</label>
              <textarea
                id="highlights"
                className="textarea"
                rows={4}
                value={form.highlights}
                onChange={(event) => update('highlights', event.target.value)}
                placeholder={'One highlight per line, e.g.\n40-hour battery life\nBluetooth 5.3'}
              />
              <small className="field-hint">Each line becomes a checkmark bullet on the product page.</small>
            </div>
          </section>
        </div>

        <aside className="admin-form-side">
          <section className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2>Product image</h2>
                <p>Paste an image URL or local path.</p>
              </div>
            </div>

            <div className="image-preview">
              {form.image ? (
                <SafeImage src={form.image} alt="Product preview" />
              ) : (
                <span className="image-placeholder">
                  <ImageIcon size={28} />
                  Image preview
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="image">Image URL *</label>
              <input
                id="image"
                className="input"
                value={form.image}
                onChange={(event) => update('image', event.target.value)}
                placeholder="/images/products/atomic-habits.jpg"
                required
              />
              <small className="field-hint">
                Use an https image URL or one of the built-in paths like{' '}
                <code>/images/products/atomic-habits.jpg</code>.
              </small>
            </div>

            <div className="sample-images">
              <span>Quick picks</span>
              <div>
                {['atomic-habits.jpg', 'wireless-headphones.jpg', 'dotted-notebook.jpg', 'fleece-hoodie.jpg', 'steel-bottle.jpg'].map(
                  (file) => (
                    <button
                      key={file}
                      type="button"
                      className={form.image === `/images/products/${file}` ? 'active' : ''}
                      onClick={() => update('image', `/images/products/${file}`)}
                      aria-label={`Use ${file}`}
                    >
                      <img src={`/images/products/${file}`} alt="" />
                    </button>
                  )
                )}
              </div>
            </div>
          </section>

          <section className="admin-panel">
            <h2>Publish</h2>
            <p className="publish-note">
              {isEdit
                ? 'Changes go live immediately after saving.'
                : 'The product will be visible in the store right after you publish it.'}
            </p>
            {error && <div className="form-error">{error}</div>}
            <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
              {saving ? <Loader2 size={17} className="spinner" /> : <Save size={17} />}
              {isEdit ? 'Save changes' : 'Publish product'}
            </button>
            <Link to="/admin/products" className="btn btn-outline btn-block form-cancel">
              Cancel
            </Link>
          </section>
        </aside>
      </form>
    </div>
  );
};

export default ProductForm;
