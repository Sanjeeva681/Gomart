import React from 'react';

interface StarRatingProps {
  rating: number;
  onChange?: (rating: number) => void;
  size?: 'sm' | 'md' | 'lg';
}

const StarRating: React.FC<StarRatingProps> = ({ rating, onChange, size = 'md' }) => {
  const fontSize = size === 'sm' ? '0.95rem' : size === 'lg' ? '1.5rem' : '1.15rem';

  return (
    <div className="star-rating" style={{ fontSize }} aria-label={`Rating ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(rating);
        if (onChange) {
          return (
            <button
              key={star}
              type="button"
              className={`star-btn ${filled ? 'filled' : ''}`}
              onClick={() => onChange(star)}
              aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
            >
              ★
            </button>
          );
        }
        return (
          <span key={star} className={`star-icon ${filled ? 'filled' : ''}`}>
            ★
          </span>
        );
      })}
    </div>
  );
};

export default StarRating;

