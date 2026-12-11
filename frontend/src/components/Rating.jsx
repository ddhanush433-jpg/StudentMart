import { Star } from 'lucide-react';

const Rating = ({ rating = 0, count, size = 14, showValue = false }) => {
  const rounded = Math.round(Number(rating) || 0);

  return (
    <div className="rating" aria-label={`Rated ${rating} out of 5`}>
      <div className="stars" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((index) => (
          <Star
            key={index}
            size={size}
            className={index <= rounded ? 'star filled' : 'star'}
            fill={index <= rounded ? 'currentColor' : 'none'}
          />
        ))}
      </div>
      {showValue && <span className="rating-value">{Number(rating || 0).toFixed(1)}</span>}
      {count !== undefined && count !== null && <span className="rating-count">({count})</span>}
    </div>
  );
};

export default Rating;
