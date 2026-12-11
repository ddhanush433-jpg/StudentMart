import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import ProductCard from '../components/ProductCard';
import EmptyState from '../components/EmptyState';
import { ProductGridSkeleton } from '../components/Loader';

const Wishlist = () => {
  const { products, loading, count } = useWishlist();

  return (
    <div className="wishlist-page page">
      <div className="container">
        <nav className="breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <span>Wishlist</span>
        </nav>

        <div className="page-head">
          <div>
            <span className="eyebrow">Saved for later</span>
            <h1>Your wishlist</h1>
            <p>
              {count} saved item{count === 1 ? '' : 's'} — move them to your cart when you're ready.
            </p>
          </div>
        </div>

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : products.length ? (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Heart}
            title="Nothing saved yet"
            text="Tap the heart icon on any product to keep it here for later."
            actionLabel="Discover products"
            actionTo="/products"
          />
        )}
      </div>
    </div>
  );
};

export default Wishlist;
