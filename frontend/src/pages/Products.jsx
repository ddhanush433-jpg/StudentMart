import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PackageSearch, SlidersHorizontal, X } from 'lucide-react';
import api from '../api/axios';
import ProductCard from '../components/ProductCard';
import Pagination from '../components/Pagination';
import { ProductGridSkeleton } from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { formatINR, getErrorMessage } from '../utils/format';
import { useToast } from '../context/ToastContext';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest arrivals' },
  { value: 'popular', label: 'Most popular' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
  { value: 'name', label: 'Name: A to Z' },
];

const Products = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { notify } = useToast();

  const queryString = searchParams.toString();
  const keyword = searchParams.get('keyword') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStock = searchParams.get('inStock') === 'true';

  const [products, setProducts] = useState([]);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState([]);
  const [minInput, setMinInput] = useState(minPrice);
  const [maxInput, setMaxInput] = useState(maxPrice);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setMinInput(minPrice);
    setMaxInput(maxPrice);
  }, [minPrice, maxPrice]);

  useEffect(() => {
    api
      .get('/products/categories')
      .then(({ data }) => setCategories(data.categories))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = new URLSearchParams(queryString);
    params.set('limit', '12');
    if (!params.get('page')) params.set('page', '1');

    api
      .get(`/products?${params.toString()}`)
      .then(({ data }) => {
        if (!active) return;
        setProducts(data.products);
        setPages(data.pages);
        setTotal(data.total);
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err));
        setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [queryString]);

  useEffect(() => {
    const title = category || (keyword ? `Search: ${keyword}` : 'All products');
    document.title = `${title} · Student Mart`;
    return () => {
      document.title = 'Student Mart — Everything for Campus Life';
    };
  }, [category, keyword]);

  useEffect(() => {
    document.body.style.overflow = filtersOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [filtersOpen]);

  const updateParams = (updates, { resetPage = true } = {}) => {
    const next = new URLSearchParams(queryString);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === '' || value === null || value === undefined || value === false) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    });
    if (resetPage) next.delete('page');
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchParams(new URLSearchParams());
    setFiltersOpen(false);
  };

  const applyPrice = () => {
    const min = minInput === '' ? '' : Number(minInput);
    const max = maxInput === '' ? '' : Number(maxInput);

    if ((min !== '' && (!Number.isFinite(min) || min < 0)) || (max !== '' && (!Number.isFinite(max) || max < 0))) {
      notify('Please enter valid positive prices', 'error');
      return;
    }
    if (min !== '' && max !== '' && min > max) {
      notify('Minimum price cannot be greater than maximum price', 'error');
      return;
    }

    updateParams({ minPrice: min, maxPrice: max });
  };

  const goToPage = (nextPage) => {
    const next = new URLSearchParams(queryString);
    if (nextPage <= 1) next.delete('page');
    else next.set('page', String(nextPage));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeChips = useMemo(() => {
    const chips = [];
    if (keyword) chips.push({ key: 'keyword', label: `“${keyword}”`, clear: { keyword: '' } });
    if (category) chips.push({ key: 'category', label: category, clear: { category: '' } });
    if (minPrice || maxPrice) {
      chips.push({
        key: 'price',
        label: `${minPrice ? formatINR(minPrice) : '₹0'} – ${maxPrice ? formatINR(maxPrice) : 'No max'}`,
        clear: { minPrice: '', maxPrice: '' },
      });
    }
    if (inStock) chips.push({ key: 'inStock', label: 'In stock', clear: { inStock: '' } });
    if (sort !== 'newest') {
      chips.push({
        key: 'sort',
        label: SORT_OPTIONS.find((option) => option.value === sort)?.label || sort,
        clear: { sort: '' },
      });
    }
    return chips;
  }, [keyword, category, minPrice, maxPrice, inStock, sort]);

  const totalCategoryCount = categories.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="products-page page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <span>{category || 'All products'}</span>
        </nav>

        <div className="page-head">
          <div>
            <span className="eyebrow">Campus store</span>
            <h1>{category || 'All products'}</h1>
            <p>
              {keyword
                ? `Showing results for “${keyword}”${category ? ` in ${category}` : ''}.`
                : 'Find exactly what your semester needs — at student-friendly prices.'}
            </p>
          </div>
        </div>

        <div className="products-toolbar">
          <button type="button" className="btn btn-outline filter-toggle" onClick={() => setFiltersOpen(true)}>
            <SlidersHorizontal size={17} /> Filters
            {activeChips.length > 0 && <span className="filter-count">{activeChips.length}</span>}
          </button>

          <p className="result-count">
            {loading ? 'Loading products…' : `${total} product${total === 1 ? '' : 's'} found`}
          </p>

          <div className="sort-control">
            <label htmlFor="sort">Sort by</label>
            <select
              id="sort"
              className="select"
              value={sort}
              onChange={(event) => updateParams({ sort: event.target.value === 'newest' ? '' : event.target.value })}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="products-layout">
          <aside className={`filters-panel ${filtersOpen ? 'open' : ''}`} aria-label="Product filters">
            <div className="filters-head">
              <h2>Filters</h2>
              <button type="button" className="icon-btn filters-close" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
                <X size={20} />
              </button>
            </div>

            <div className="filter-block">
              <h3>Category</h3>
              <div className="filter-list">
                <button
                  type="button"
                  className={`filter-category ${!category ? 'active' : ''}`}
                  onClick={() => updateParams({ category: '' })}
                >
                  <span>All products</span>
                  <span className="filter-num">{totalCategoryCount}</span>
                </button>
                {categories.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    className={`filter-category ${category === item.name ? 'active' : ''}`}
                    onClick={() => updateParams({ category: item.name })}
                  >
                    <span>{item.name}</span>
                    <span className="filter-num">{item.count}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-block">
              <h3>Price range</h3>
              <div className="price-inputs">
                <div>
                  <label htmlFor="min-price">Min ₹</label>
                  <input
                    id="min-price"
                    type="number"
                    min="0"
                    inputMode="numeric"
                    className="input"
                    placeholder="0"
                    value={minInput}
                    onChange={(event) => setMinInput(event.target.value)}
                    onKeyDown={(event) => event.key === 'Enter' && applyPrice()}
                  />
                </div>
                <span className="price-dash">–</span>
                <div>
                  <label htmlFor="max-price">Max ₹</label>
                  <input
                    id="max-price"
                    type="number"
                    min="0"
                    inputMode="numeric"
                    className="input"
                    placeholder="Any"
                    value={maxInput}
                    onChange={(event) => setMaxInput(event.target.value)}
                    onKeyDown={(event) => event.key === 'Enter' && applyPrice()}
                  />
                </div>
              </div>
              <div className="filter-actions">
                <button type="button" className="btn btn-primary btn-sm" onClick={applyPrice}>
                  Apply
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setMinInput('');
                    setMaxInput('');
                    updateParams({ minPrice: '', maxPrice: '' });
                  }}
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="filter-block">
              <h3>Availability</h3>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={(event) => updateParams({ inStock: event.target.checked ? 'true' : '' })}
                />
                <span>In stock only</span>
              </label>
            </div>

            <button type="button" className="btn btn-outline btn-block" onClick={clearFilters}>
              Clear all filters
            </button>
          </aside>

          {filtersOpen && <div className="filters-backdrop" onClick={() => setFiltersOpen(false)} />}

          <div className="products-results">
            {activeChips.length > 0 && (
              <div className="active-filters">
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    className="filter-chip"
                    onClick={() => updateParams(chip.clear)}
                    aria-label={`Remove filter ${chip.label}`}
                  >
                    {chip.label} <X size={13} />
                  </button>
                ))}
                <button type="button" className="clear-link" onClick={clearFilters}>
                  Clear all
                </button>
              </div>
            )}

            {error ? (
              <div className="inline-error">
                <p>{error}</p>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => updateParams({})}>
                  Try again
                </button>
              </div>
            ) : loading ? (
              <ProductGridSkeleton count={8} />
            ) : products.length ? (
              <>
                <div className="product-grid">
                  {products.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>
                <Pagination page={page} pages={pages} onChange={goToPage} />
              </>
            ) : (
              <EmptyState
                icon={PackageSearch}
                title="No products found"
                text="Try a different keyword, widen your price range, or clear the filters."
              >
                <button type="button" className="btn btn-primary" onClick={clearFilters}>
                  Clear filters
                </button>
              </EmptyState>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Products;
