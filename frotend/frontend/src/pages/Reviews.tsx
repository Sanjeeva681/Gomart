import React, { useEffect, useMemo, useState } from 'react';
import StarRating from '../components/StarRating';
import type { Review } from '../types/review';

type FilterTab = 'all' | 'product' | 'delivery';

const Reviews: React.FC = () => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<FilterTab>('all');

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const res = await fetch('https://gomart-ifwm.onrender.com/reviews');
        if (res.ok) {
          const data = await res.json();
          setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        } else {
          setError('Failed to load reviews');
        }
      } catch (err) {
        console.error(err);
        setError('Could not connect to backend');
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, []);

  const stats = useMemo(() => {
    const productReviews = reviews.filter((r) => r.review_type === 'product');
    const deliveryReviews = reviews.filter((r) => r.review_type === 'delivery');

    const avg = (list: Review[]) =>
      list.length ? list.reduce((sum, r) => sum + r.rating, 0) / list.length : 0;

    return {
      productCount: productReviews.length,
      productAvg: avg(productReviews),
      deliveryCount: deliveryReviews.length,
      deliveryAvg: avg(deliveryReviews),
    };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    if (filter === 'all') return reviews;
    return reviews.filter((r) => r.review_type === filter);
  }, [reviews, filter]);

  return (
    <div className="cart-container">
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>
          Go-Mart <span className="hero-highlight">Customer Reviews</span>
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Verified reviews from Go-Mart shoppers on delivered products and delivery partners.
        </p>
      </div>

      <div className="review-stats-grid">
        <div className="glass-panel review-stat-card">
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Product Reviews</div>
          <div className="review-stat-value">
            {stats.productCount > 0 ? stats.productAvg.toFixed(1) : '—'}
          </div>
          <StarRating rating={stats.productAvg} size="sm" />
          <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.35rem' }}>
            {stats.productCount} {stats.productCount === 1 ? 'review' : 'reviews'}
          </div>
        </div>

        <div className="glass-panel review-stat-card">
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Delivery Partner Reviews</div>
          <div className="review-stat-value">
            {stats.deliveryCount > 0 ? stats.deliveryAvg.toFixed(1) : '—'}
          </div>
          <StarRating rating={stats.deliveryAvg} size="sm" />
          <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.35rem' }}>
            {stats.deliveryCount} {stats.deliveryCount === 1 ? 'review' : 'reviews'}
          </div>
        </div>
      </div>

      <div className="review-filter-tabs">
        <button
          type="button"
          className={`filter-pill ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All Reviews ({reviews.length})
        </button>
        <button
          type="button"
          className={`filter-pill ${filter === 'product' ? 'active' : ''}`}
          onClick={() => setFilter('product')}
        >
          Product Reviews ({stats.productCount})
        </button>
        <button
          type="button"
          className={`filter-pill ${filter === 'delivery' ? 'active' : ''}`}
          onClick={() => setFilter('delivery')}
        >
          Delivery Partner ({stats.deliveryCount})
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div style={{ textAlign: 'center', marginTop: '3rem', color: 'var(--text-muted)' }}>
          Loading reviews...
        </div>
      ) : filteredReviews.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem' }}>
          <h3 style={{ marginBottom: '0.5rem' }}>No reviews yet</h3>
          <p style={{ color: 'var(--text-muted)' }}>
            Once an order is marked as delivered, customers can review both products and the delivery partner.
          </p>
        </div>
      ) : (
        <div className="reviews-list">
          {filteredReviews.map((review) => (
            <div key={review.id} className="glass-panel review-card">
              <div className="review-card-header">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <span className={`review-type-badge ${review.review_type}`}>
                      {review.review_type === 'product' ? 'Product Review' : 'Delivery Partner'}
                    </span>
                    <strong style={{ fontSize: '1.1rem' }}>
                      {review.review_type === 'product'
                        ? review.product_title || `Product #${review.product_id}`
                        : review.delivery_partner || 'Speedy Delivery Co.'}
                    </strong>
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.35rem' }}>
                    By {review.reviewer_name} • {new Date(review.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <StarRating rating={review.rating} size="md" />
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.15rem' }}>
                    {review.rating}/5
                  </div>
                </div>
              </div>
              <p className="review-comment">{review.comment}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Reviews;

