import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import StarRating from '../components/StarRating';
import type { Review } from '../types/review';
import { formatExpectedDelivery, formatINR, getProductImage, handleProductImageError } from '../utils/product';

interface OrderItem {
  ID: number;
  ProductID: number;
  Quantity: number;
  Price: number;
  ExpectedDeliveryAt?: string;
  Product: {
    title: string;
    description: string;
    category?: string;
    image_url?: string;
  };
}

interface Order {
  ID: number;
  Total: number;
  Status: string;
  DeliveryPartner?: string;
  DeliveryPhone?: string;
  TrackingStatus?: string;
  ExpectedDeliveryAt?: string;
  Discount?: number;
  CouponCode?: string;
  CreatedAt: string;
  Items: OrderItem[];
  Payment: {
    PaymentMethod: string;
    Status: string;
  };
}

const OrderDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showReceivedPopup, setShowReceivedPopup] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [paying, setPaying] = useState(false);
  
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [now, setNow] = useState(() => Date.now());
  const [orderReviews, setOrderReviews] = useState<Review[]>([]);
  const [deliveryRating, setDeliveryRating] = useState(5);
  const [deliveryComment, setDeliveryComment] = useState('');
  const [submittingDelivery, setSubmittingDelivery] = useState(false);
  const [productForms, setProductForms] = useState<Record<number, { open: boolean; rating: number; comment: string }>>({});
  const [submittingProductId, setSubmittingProductId] = useState<number | null>(null);
  const [reviewNotice, setReviewNotice] = useState('');

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    const fetchOrder = async () => {
      if (!user) return;
      try {
        // We fetch all orders and find the specific one 
        // since there's no dedicated GET /order/:id endpoint yet
        const response = await fetch(`https://gomart-ifwm.onrender.com/orders/get/order?user_id=${user.id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
          const data = await response.json();
          let ordersList: Order[] = [];
          
          if (data && data.orders) {
            ordersList = data.orders;
          } else if (Array.isArray(data)) {
            ordersList = data;
          }

          const foundOrder = ordersList.find(o => o.ID === Number(id));
          if (foundOrder) {
            setOrder(foundOrder);
            try {
              const revRes = await fetch(`https://gomart-ifwm.onrender.com/orders/${id}/reviews`, {
                headers: { 'Authorization': `Bearer ${token}` }
              });
              if (revRes.ok) {
                const revData = await revRes.json();
                setOrderReviews(Array.isArray(revData.reviews) ? revData.reviews : []);
              }
            } catch (revErr) {
              console.error(revErr);
            }
          } else {
            setError('Order not found');
          }
        } else {
          setError('Failed to fetch order details');
        }
      } catch (err) { console.error(err);
        setError('Could not connect to backend');
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [token, user, navigate, id]);

  const handlePayment = async () => {
    setPaying(true);
    try {
      const response = await fetch('https://gomart-ifwm.onrender.com/payment', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ order_id: Number(id) })
      });
      if (response.ok) {
        setOrder(prev => prev ? { ...prev, Status: 'paid' } : null);
      } else {
        const data = await response.json();
        alert(data.error || "Payment failed");
      }
    } catch (err) { console.error(err);
      alert("Error communicating with server");
    } finally {
      setPaying(false);
    }
  };

  const handleMarkReceived = async () => {
    setUpdating(true);
    try {
      const response = await fetch(`https://gomart-ifwm.onrender.com/orders/${id}/receive`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setOrder(prev => prev ? { 
          ...prev, 
          Status: 'success', 
          TrackingStatus: 'Delivered',
          Payment: { ...prev.Payment, Status: 'success' } 
        } : null);
        setShowReceivedPopup(true);
      } else {
        alert("Failed to update order status");
      }
    } catch (err) { console.error(err);
      alert("Error communicating with server");
    } finally {
      setUpdating(false);
    }
  };

  const submitReview = async (payload: {
    review_type: 'product' | 'delivery';
    product_id?: number;
    rating: number;
    comment: string;
  }) => {
    if (!payload.comment.trim()) {
      alert('Please write a review comment before submitting.');
      return null;
    }

    const response = await fetch('https://gomart-ifwm.onrender.com/reviews', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        order_id: Number(id),
        ...payload,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      alert(data.error || 'Failed to submit review');
      return null;
    }

    if (data.review) {
      setOrderReviews((prev) => [data.review, ...prev]);
      setReviewNotice('Thank you! Your review is now visible to all Go-Mart users.');
    }
    return data.review as Review;
  };

  const handleSubmitDeliveryReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingDelivery(true);
    try {
      const created = await submitReview({
        review_type: 'delivery',
        rating: deliveryRating,
        comment: deliveryComment,
      });
      if (created) {
        setDeliveryComment('');
      }
    } catch (err) {
      console.error(err);
      alert('Error communicating with server');
    } finally {
      setSubmittingDelivery(false);
    }
  };

  const handleSubmitProductReview = async (e: React.FormEvent, productId: number) => {
    e.preventDefault();
    const form = productForms[productId] || { open: true, rating: 5, comment: '' };
    setSubmittingProductId(productId);
    try {
      const created = await submitReview({
        review_type: 'product',
        product_id: productId,
        rating: form.rating,
        comment: form.comment,
      });
      if (created) {
        setProductForms((prev) => ({
          ...prev,
          [productId]: { open: false, rating: 5, comment: '' },
        }));
      }
    } catch (err) {
      console.error(err);
      alert('Error communicating with server');
    } finally {
      setSubmittingProductId(null);
    }
  };

  if (loading) return <div style={{textAlign: 'center', marginTop: '4rem'}}>Loading order details...</div>;

  if (error || !order) {
    return (
      <div className="cart-container" style={{ textAlign: 'center' }}>
        <h2 style={{ marginBottom: '2rem' }}>Order Details</h2>
        <div className="error-message">{error || 'Order not found'}</div>
        <Link to="/orders" className="btn btn-primary" style={{ display: 'inline-block', marginTop: '1rem', textDecoration: 'none' }}>
          Back to Orders
        </Link>
      </div>
    );
  }

  let displayStatus = order.TrackingStatus || 'Order Placed';
  if (displayStatus !== 'Delivered' && order.CreatedAt) {
    const elapsedSecs = (now - new Date(order.CreatedAt).getTime()) / 1000;
    if (elapsedSecs > 40) displayStatus = 'Out for Delivery';
    else if (elapsedSecs > 20) displayStatus = 'Shipped';
  }
  const isDelivered = order.TrackingStatus === 'Delivered' || order.Status === 'success';
  const deliveryReview = orderReviews.find((r) => r.review_type === 'delivery');
  const getProductReview = (productId: number) =>
    orderReviews.find((r) => r.review_type === 'product' && r.product_id === productId);

  return (
    <div className="cart-container">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <Link to="/orders" style={{ textDecoration: 'none', color: 'var(--primary)', fontSize: '1.5rem' }}>&larr;</Link>
        <h2 style={{ margin: 0 }}>Order #{order.ID}</h2>
      </div>
      
      <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '2rem', marginBottom: '2rem' }}>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Order Date</div>
            <div style={{ fontWeight: '500' }}>{new Date(order.CreatedAt).toLocaleString()}</div>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Order Status</div>
            <span className="badge">{order.Status || 'pending'}</span>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Expected Delivery</div>
            <div style={{ fontWeight: '600', color: isDelivered ? '#6ee7b7' : 'var(--text-main)' }}>
              {isDelivered
                ? 'Delivered'
                : formatExpectedDelivery(order.ExpectedDeliveryAt, order.CreatedAt, order.ID)}
            </div>
          </div>
          {order.Payment && (
            <>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Payment Method</div>
                <div style={{ fontWeight: '500', textTransform: 'uppercase' }}>{order.Payment.PaymentMethod}</div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Payment Status</div>
                <span className="badge" style={{ background: order.Payment.Status === 'success' ? 'rgba(16, 185, 129, 0.1)' : undefined, color: order.Payment.Status === 'success' ? '#6ee7b7' : undefined }}>
                  {order.Payment.Status}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Tracking Timeline */}
        {order.TrackingStatus && (
          <div style={{ marginBottom: '3rem' }}>
            <h3 style={{ marginBottom: '1.5rem' }}>Order Tracking</h3>
            <div className="tracking-timeline">
              {['Order Placed', 'Shipped', 'Out for Delivery', 'Delivered'].map((step, index, arr) => {
                const currentIndex = arr.indexOf(displayStatus);
                const isCompleted = index < currentIndex;
                const isActive = index === currentIndex;
                return (
                  <div key={step} className={`timeline-step ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}>
                    <div className="timeline-icon">
                      {isCompleted ? '✓' : isActive ? '●' : '○'}
                    </div>
                    <div className="timeline-label">{step}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Delivery Partner */}
        {order.DeliveryPartner && (
          <div className="delivery-card" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
              <div className="delivery-icon">
                🚚
              </div>
              <div>
                <h3 style={{ marginBottom: '0.25rem' }}>Delivery Partner</h3>
                <div style={{ fontSize: '1.1rem', fontWeight: '600' }}>{order.DeliveryPartner}</div>
                <div style={{ color: 'var(--text-muted)' }}>{order.DeliveryPhone}</div>
              </div>
            </div>

            {isDelivered && (
              <div className="review-inline-box">
                {deliveryReview ? (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                      <span className="review-type-badge delivery">Your Delivery Partner Review</span>
                      <StarRating rating={deliveryReview.rating} size="sm" />
                    </div>
                    <p style={{ marginTop: '0.5rem', color: 'var(--text-main)' }}>{deliveryReview.comment}</p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitDeliveryReview}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                      <span style={{ fontWeight: 500 }}>Rate Delivery Partner ({order.DeliveryPartner})</span>
                      <StarRating rating={deliveryRating} onChange={setDeliveryRating} />
                    </div>
                    <textarea
                      className="form-input"
                      rows={2}
                      placeholder="How was the delivery speed and service?"
                      value={deliveryComment}
                      onChange={(e) => setDeliveryComment(e.target.value)}
                      required
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
                      <button
                        type="submit"
                        className="btn btn-primary"
                        style={{ padding: '0.5rem 1.25rem', fontSize: '0.9rem' }}
                        disabled={submittingDelivery}
                      >
                        {submittingDelivery ? 'Submitting...' : 'Submit Delivery Review'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        )}

        {reviewNotice && (
          <div className="review-success-banner">
            <span>{reviewNotice}</span>
            <Link to="/reviews" style={{ color: '#6ee7b7', fontWeight: 600 }}>View All Reviews &rarr;</Link>
          </div>
        )}

        <h3 style={{ marginBottom: '1.5rem' }}>Items</h3>
        <ul className="cart-list" style={{ listStyle: 'none', padding: 0 }}>
          {order.Items && order.Items.map(item => {
            const existingProductReview = getProductReview(item.ProductID);
            const formState = productForms[item.ProductID] || { open: false, rating: 5, comment: '' };
            return (
              <li key={item.ID} style={{ padding: '1rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <div className="cart-item-image-container" style={{ width: '55px', height: '55px', borderRadius: '10px' }}>
                      <img 
                        src={getProductImage(item.Product?.image_url, item.Product?.title, item.Product?.category)} 
                        alt={item.Product ? item.Product.title : ''} 
                        className="cart-item-image" 
                        onError={(e) => handleProductImageError(e, item.Product?.title, item.Product?.category)}
                      />
                    </div>
                    <div>
                      <div style={{ fontWeight: '500', fontSize: '1.1rem' }}>
                        {item.Product ? item.Product.title : `Product #${item.ProductID}`}
                      </div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
                        Qty: {item.Quantity} &times; {formatINR(item.Price)}
                      </div>
                      {!isDelivered && (
                        <div style={{ color: '#6ee7b7', fontSize: '0.82rem', marginTop: '0.2rem' }}>
                          Expected by: {formatExpectedDelivery(item.ExpectedDeliveryAt, order.CreatedAt, item.ProductID)}
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                      {formatINR(item.Quantity * item.Price)}
                    </div>
                    {isDelivered && !existingProductReview && (
                      <button
                        type="button"
                        className="btn-link-review"
                        onClick={() =>
                          setProductForms((prev) => ({
                            ...prev,
                            [item.ProductID]: {
                              open: !formState.open,
                              rating: formState.rating,
                              comment: formState.comment,
                            },
                          }))
                        }
                      >
                        {formState.open ? 'Cancel' : 'Write Product Review'}
                      </button>
                    )}
                  </div>
                </div>

                {isDelivered && existingProductReview && (
                  <div className="review-inline-box" style={{ marginTop: '0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                      <span className="review-type-badge product">Your Product Review</span>
                      <StarRating rating={existingProductReview.rating} size="sm" />
                    </div>
                    <p style={{ marginTop: '0.5rem', color: 'var(--text-main)' }}>{existingProductReview.comment}</p>
                  </div>
                )}

                {isDelivered && !existingProductReview && formState.open && (
                  <form className="review-inline-box" style={{ marginTop: '0.9rem' }} onSubmit={(e) => handleSubmitProductReview(e, item.ProductID)}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                      <span style={{ fontWeight: 500 }}>Rate {item.Product ? item.Product.title : `Product #${item.ProductID}`}</span>
                      <StarRating
                        rating={formState.rating}
                        onChange={(rating) =>
                          setProductForms((prev) => ({
                            ...prev,
                            [item.ProductID]: { ...formState, rating },
                          }))
                        }
                      />
                    </div>
                    <textarea
                      className="form-input"
                      rows={2}
                      placeholder="Share what you liked or disliked about this product..."
                      value={formState.comment}
                      onChange={(e) =>
                        setProductForms((prev) => ({
                          ...prev,
                          [item.ProductID]: { ...formState, comment: e.target.value },
                        }))
                      }
                      required
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
                      <button
                        type="submit"
                        className="btn btn-primary"
                        style={{ padding: '0.5rem 1.25rem', fontSize: '0.9rem' }}
                        disabled={submittingProductId === item.ProductID}
                      >
                        {submittingProductId === item.ProductID ? 'Submitting...' : 'Submit Product Review'}
                      </button>
                    </div>
                  </form>
                )}
              </li>
            );
          })}
        </ul>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2rem' }}>
          <div style={{ width: '300px' }}>
            {order.CouponCode && (
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', color: '#10b981', fontSize: '1.1rem' }}>
                <span>Discount ({order.CouponCode})</span>
                <span>-{formatINR(order.Discount)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', fontWeight: 'bold', fontSize: '1.25rem', borderTop: order.CouponCode ? '1px solid var(--border-light)' : '2px solid var(--border-light)', paddingTop: '1rem' }}>
              <span>Total</span>
              <span>{formatINR(order.Total)}</span>
            </div>
            
            {order.Status === 'pending' && (
              <button 
                className="btn btn-primary" 
                style={{ width: '100%', marginTop: '1rem', background: 'linear-gradient(135deg, #10b981, #059669)' }}
                onClick={handlePayment}
                disabled={paying}
              >
                {paying ? 'Processing Payment...' : 'Pay Now'}
              </button>
            )}

            {order.Status === 'paid' && (
              <button 
                className="btn btn-primary" 
                style={{ width: '100%', marginTop: '1rem' }}
                onClick={handleMarkReceived}
                disabled={updating}
              >
                {updating ? 'Updating...' : 'Mark as Received'}
              </button>
            )}
          </div>
        </div>
      </div>

      {showReceivedPopup && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ textAlign: 'center' }}>
            <div className="success-icon-container">
              <div className="success-icon">✓</div>
            </div>
            <h2 style={{ marginBottom: '1rem' }}>Order Received!</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
              Thank you for confirming. Your payment has been marked as successful.
            </p>
            <button className="btn btn-primary" onClick={() => setShowReceivedPopup(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderDetails;
