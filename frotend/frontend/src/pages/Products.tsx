import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import StarRating from '../components/StarRating';
import type { Review } from '../types/review';
import { formatINR, getProductImage, handleProductImageError } from '../utils/product';

interface Product {
  ProductId: number;
  title: string;
  description: string;
  price: number;
  stock: number;
  category?: string;
  image_url?: string;
}

const Products: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addingToCart, setAddingToCart] = useState<number | null>(null);
  const { token } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const [prodRes, revRes] = await Promise.all([
          fetch('https://gomart-ifwm.onrender.com/products?limit=100'),
          fetch('https://gomart-ifwm.onrender.com/reviews?type=product'),
        ]);
        if (prodRes.ok) {
          const data = await prodRes.json();
          if (Array.isArray(data)) {
            setProducts(data);
          } else if (data.products && Array.isArray(data.products)) {
            setProducts(data.products);
          } else if (data.data && Array.isArray(data.data)) {
            setProducts(data.data);
          }
        } else {
          setError('Failed to load products');
        }
        if (revRes.ok) {
          const revData = await revRes.json();
          setReviews(Array.isArray(revData.reviews) ? revData.reviews : []);
        }
      } catch (err) { console.error(err);
        setError('Could not connect to backend');
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const reviewsByProduct = useMemo(() => {
    const map = new Map<number, Review[]>();
    for (const review of reviews) {
      if (!review.product_id) continue;
      const list = map.get(review.product_id) || [];
      list.push(review);
      map.set(review.product_id, list);
    }
    return map;
  }, [reviews]);

  const addToCart = async (productId: number) => {
    if (!token) {
      alert("Please login first to add items to cart!");
      return;
    }
    
    setAddingToCart(productId);
    try {
      const response = await fetch('https://gomart-ifwm.onrender.com/cart/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ product_id: productId, quantity: 1 })
      });

      if (response.ok) {
        navigate('/cart');
      } else {
        const errData = await response.json();
        alert(errData.error || "Failed to add to cart");
      }
    } catch (err) { console.error(err);
      alert("Error adding to cart");
    } finally {
      setAddingToCart(null);
    }
  };

  return (
    <div>
      <section className="hero">
        <h1>
          The Future of <br />
          <span className="hero-highlight">E-Commerce</span>
        </h1>
        <p>
          Experience lightning-fast shopping powered by Go Fiber on the backend 
          and modern React on the frontend.
        </p>
        <Link to="/reviews" className="btn-outline-pill" style={{ textDecoration: 'none' }}>
          See Product &amp; Delivery Partner Reviews &rarr;
        </Link>
      </section>

      {error && <div className="error-message" style={{textAlign: 'center', marginBottom: '2rem'}}>{error}</div>}

      <section className="products-grid">
        {loading ? (
          <div style={{ textAlign: 'center', gridColumn: '1 / -1', color: 'var(--text-muted)' }}>
            Loading products...
          </div>
        ) : products.length > 0 ? (
          products.map((product) => (
            <div key={product.ProductId} className="product-card">
              <span className="badge">In Stock: {product.stock || '0'}</span>
              <div className="product-image-container">
                <img 
                  src={getProductImage(product.image_url, product.title, product.category)} 
                  alt={product.title} 
                  className="product-image" 
                  onError={(e) => handleProductImageError(e, product.title, product.category)}
                />
              </div>
              <h3 className="product-title">{product.title}</h3>
              <p className="product-desc">{product.description || 'No description available.'}</p>
              {(() => {
                const prodReviews = reviewsByProduct.get(product.ProductId) || [];
                const avg = prodReviews.length
                  ? prodReviews.reduce((s, r) => s + r.rating, 0) / prodReviews.length
                  : 0;
                return (
                  <div className="product-rating-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <StarRating rating={avg} size="sm" />
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        {prodReviews.length > 0 ? `${avg.toFixed(1)} (${prodReviews.length})` : 'No reviews yet'}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn-link-review"
                      onClick={() => setSelectedProduct(product)}
                    >
                      Reviews
                    </button>
                  </div>
                );
              })()}
              <div className="product-price">{formatINR(product.price)}</div>
              
              <button 
                className="btn btn-primary" 
                style={{marginTop: '1rem', width: '100%', padding: '0.5rem'}}
                onClick={() => addToCart(product.ProductId)}
                disabled={addingToCart === product.ProductId}
              >
                {addingToCart === product.ProductId ? 'Adding...' : 'Add to Cart'}
              </button>
            </div>
          ))
        ) : (
          <div style={{ textAlign: 'center', gridColumn: '1 / -1', color: 'var(--text-muted)' }}>
            No products available yet. Let's add some to the database!
          </div>
        )}
      </section>

      {selectedProduct && (
        <div className="modal-overlay" onClick={() => setSelectedProduct(null)}>
          <div className="modal-content" style={{ maxWidth: '620px', maxHeight: '80vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 style={{ marginBottom: '0.25rem' }}>{selectedProduct.title}</h2>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Customer Reviews</span>
              </div>
              <button className="close-btn" onClick={() => setSelectedProduct(null)}>&times;</button>
            </div>
            {(() => {
              const prodReviews = reviewsByProduct.get(selectedProduct.ProductId) || [];
              if (prodReviews.length === 0) {
                return (
                  <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '1.5rem 0' }}>
                    No customer reviews yet for this product. Reviews can be submitted after delivery.
                  </p>
                );
              }
              return (
                <div className="reviews-list">
                  {prodReviews.map((review) => (
                    <div key={review.id} className="review-inline-box">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                        <strong>{review.reviewer_name}</strong>
                        <StarRating rating={review.rating} size="sm" />
                      </div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.15rem' }}>
                        {new Date(review.created_at).toLocaleDateString()}
                      </div>
                      <p className="review-comment">{review.comment}</p>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;
