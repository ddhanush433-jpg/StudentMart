import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Loader2, Package, Plus, Search, Trash2, X } from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { TableSkeleton } from '../../components/Loader';
import EmptyState from '../../components/EmptyState';
import ConfirmDialog from '../../components/ConfirmDialog';
import Pagination from '../../components/Pagination';
import SafeImage from '../../components/SafeImage';
import { formatDate, formatINR, getErrorMessage } from '../../utils/format';
import { CATEGORIES } from '../../utils/constants';

const AdminProducts = () => {
  const { notify } = useToast();
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/products', {
        params: {
          page,
          limit: 10,
          sort: 'newest',
          keyword: query || undefined,
          category: category || undefined,
        },
      });
      setProducts(data.products);
      setPages(data.pages);
      setTotal(data.total);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      notify(message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, query, category, notify]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const submitSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setQuery(searchInput.trim());
  };

  const clearFilters = () => {
    setSearchInput('');
    setQuery('');
    setCategory('');
    setPage(1);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${deleteTarget._id}`);
      notify('Product deleted successfully');
      setDeleteTarget(null);
      if (products.length === 1 && page > 1) setPage(page - 1);
      else fetchProducts();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Catalog</span>
          <h1>Products</h1>
          <p>{total} product{total === 1 ? '' : 's'} in your store.</p>
        </div>
        <Link to="/admin/products/new" className="btn btn-primary">
          <Plus size={17} /> Add product
        </Link>
      </div>

      <div className="admin-toolbar">
        <form className="admin-search" onSubmit={submitSearch} role="search">
          <Search size={17} />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by name, category or brand…"
            aria-label="Search products"
          />
          <button type="submit" className="btn btn-primary btn-sm">
            Search
          </button>
        </form>

        <select
          className="select admin-filter-select"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by category"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        {(query || category) && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
            <X size={15} /> Clear
          </button>
        )}
      </div>

      <div className="admin-panel no-pad">
        {error ? (
          <div className="inline-error">
            <p>{error}</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={fetchProducts}>
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="admin-pad">
            <TableSkeleton rows={6} cols={5} />
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={Package}
            title={query || category ? 'No products match your filters' : 'No products yet'}
            text={
              query || category
                ? 'Try a different search term or category.'
                : 'Add your first product to start selling to students.'
            }
          >
            {query || category ? (
              <button type="button" className="btn btn-outline" onClick={clearFilters}>
                Clear filters
              </button>
            ) : (
              <Link to="/admin/products/new" className="btn btn-primary">
                <Plus size={16} /> Add product
              </Link>
            )}
          </EmptyState>
        ) : (
          <>
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Added</th>
                    <th className="align-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product._id}>
                      <td>
                        <div className="table-product">
                          <SafeImage src={product.image} alt={product.name} />
                          <div>
                            <span className="table-primary">{product.name}</span>
                            <span className="table-sub">
                              {product.brand}
                              {product.featured && <em className="mini-tag">Featured</em>}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>{product.category}</td>
                      <td>
                        <span className="table-strong">{formatINR(product.price)}</span>
                        {product.oldPrice > product.price && (
                          <span className="table-sub strike">{formatINR(product.oldPrice)}</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`stock-pill ${
                            product.stock === 0 ? 'out' : product.stock <= 5 ? 'low' : 'ok'
                          }`}
                        >
                          {product.stock === 0 ? 'Out of stock' : `${product.stock} in stock`}
                        </span>
                      </td>
                      <td className="nowrap">{formatDate(product.createdAt)}</td>
                      <td className="align-right">
                        <div className="table-actions">
                          <Link
                            to={`/admin/products/${product._id}/edit`}
                            className="table-action-btn"
                            aria-label={`Edit ${product.name}`}
                            title="Edit product"
                          >
                            <Edit3 size={16} />
                          </Link>
                          <button
                            type="button"
                            className="table-action-btn danger"
                            onClick={() => setDeleteTarget(product)}
                            aria-label={`Delete ${product.name}`}
                            title="Delete product"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="admin-table-foot">
              <span>
                Page {page} of {pages} · {total} products
              </span>
              <Pagination page={page} pages={pages} onChange={setPage} />
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this product?"
        message={`“${deleteTarget?.name}” will be removed from the store, carts and wishlists. This cannot be undone.`}
        confirmLabel="Delete product"
        danger
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default AdminProducts;
