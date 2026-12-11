import { Loader2 } from 'lucide-react';

export const Spinner = ({ size = 20, className = '' }) => (
  <Loader2 size={size} className={`spinner ${className}`} aria-hidden="true" />
);

export const PageLoader = ({ label = 'Loading…' }) => (
  <div className="page-loader">
    <Spinner size={30} />
    <p>{label}</p>
  </div>
);

export const ProductGridSkeleton = ({ count = 8 }) => (
  <div className="product-grid" aria-hidden="true">
    {Array.from({ length: count }).map((_, index) => (
      <div className="product-card skeleton-card" key={index}>
        <div className="skeleton skeleton-media" />
        <div className="skeleton-lines">
          <div className="skeleton skeleton-line sm" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line md" />
          <div className="skeleton skeleton-line price" />
        </div>
      </div>
    ))}
  </div>
);

export const TableSkeleton = ({ rows = 6, cols = 5 }) => (
  <div className="table-skeleton" aria-hidden="true">
    {Array.from({ length: rows }).map((_, r) => (
      <div className="skeleton-row" key={r}>
        {Array.from({ length: cols }).map((_, c) => (
          <div className="skeleton skeleton-line" key={c} />
        ))}
      </div>
    ))}
  </div>
);

export default Spinner;
