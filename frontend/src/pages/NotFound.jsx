import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, SearchX } from 'lucide-react';

const NotFound = () => (
  <div className="container not-found-page page">
    <div className="not-found-art" aria-hidden="true">
      <span>4</span>
      <SearchX size={80} />
      <span>4</span>
    </div>
    <span className="eyebrow">Page not found</span>
    <h1>Looks like this page skipped class.</h1>
    <p>The link may be outdated, or the page was moved. Let's get you back to the good stuff.</p>
    <div className="not-found-actions">
      <Link to="/" className="btn btn-primary">
        <ArrowLeft size={17} /> Back home
      </Link>
      <Link to="/products" className="btn btn-outline">
        <Compass size={17} /> Browse products
      </Link>
    </div>
  </div>
);

export default NotFound;
