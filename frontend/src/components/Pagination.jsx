import { ChevronLeft, ChevronRight } from 'lucide-react';

const Pagination = ({ page = 1, pages = 1, onChange }) => {
  if (pages <= 1) return null;

  const pageNumbers = [];
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const end = Math.min(pages, Math.max(page + 2, 5));

  for (let i = start; i <= end; i += 1) pageNumbers.push(i);

  return (
    <nav className="pagination" aria-label="Product pages">
      <button
        type="button"
        className="page-btn"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
      >
        <ChevronLeft size={17} />
      </button>

      {start > 1 && (
        <>
          <button type="button" className={`page-btn ${page === 1 ? 'active' : ''}`} onClick={() => onChange(1)}>
            1
          </button>
          {start > 2 && <span className="page-ellipsis">…</span>}
        </>
      )}

      {pageNumbers.map((number) => (
        <button
          type="button"
          key={number}
          className={`page-btn ${number === page ? 'active' : ''}`}
          onClick={() => onChange(number)}
          aria-current={number === page ? 'page' : undefined}
        >
          {number}
        </button>
      ))}

      {end < pages && (
        <>
          {end < pages - 1 && <span className="page-ellipsis">…</span>}
          <button
            type="button"
            className={`page-btn ${page === pages ? 'active' : ''}`}
            onClick={() => onChange(pages)}
          >
            {pages}
          </button>
        </>
      )}

      <button
        type="button"
        className="page-btn"
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
        aria-label="Next page"
      >
        <ChevronRight size={17} />
      </button>
    </nav>
  );
};

export default Pagination;
