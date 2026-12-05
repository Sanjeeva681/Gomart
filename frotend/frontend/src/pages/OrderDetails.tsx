import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface OrderItem {
  ID: number;
  ProductID: number;
  Quantity: number;
  Price: number;
  Product: {
    title: string;
    description: string;
  };
}

interface Order {
  ID: number;
  Total: number;
  Status: string;
  DeliveryPartner?: string;
  DeliveryPhone?: string;
  TrackingStatus?: string;
  Discount?: number;
  CouponCode?: string;
  CreatedAt: string;
  Items: OrderItem[];
  Payment: {
    PaymentMethod: string;
    Status: string;
  };
}

const getProductImage = (title: string): string => {
  const t = (title || '').toLowerCase();
  if (t.includes('bag') || t.includes('backpack')) {
    return 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=400&q=80';
  }
  if (t.includes('laptop') || t.includes('macbook') || t.includes('notebook')) {
    return 'https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?auto=format&fit=crop&w=400&q=80';
  }
  if (t.includes('television') || t.includes('tv') || t.includes('screen')) {
    return 'https://images.unsplash.com/photo-1593305841991-05c297ba4575?auto=format&fit=crop&w=400&q=80';
  }
  if (t.includes('phone') || t.includes('iphone') || t.includes('mobile') || t.includes('smartphone')) {
    return 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=400&q=80';
  }
  if (t.includes('tab') || t.includes('ipad') || t.includes('tablet')) {
    return 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=400&q=80';
  }
  if (t.includes('earbuds') || t.includes('headphone') || t.includes('buds') || t.includes('audio')) {
    return 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=400&q=80';
  }
  if (t.includes('watch') || t.includes('smartwatch')) {
    return 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80';
  }
  if (t.includes('keyboard') || t.includes('keycap')) {
    return 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=400&q=80';
  }
  return 'https://images.unsplash.com/photo-1525909002-1b0570d860d4?auto=format&fit=crop&w=400&q=80';
};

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
  const [now, setNow] = useState(Date.now());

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
        const response = await fetch(`http://localhost:4000/orders/get/order?user_id=${user.id}`, {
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
      const response = await fetch('http://localhost:4000/payment', {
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
      const response = await fetch(`http://localhost:4000/orders/${id}/receive`, {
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
          <div className="delivery-card">
            <div className="delivery-icon">
              🚚
            </div>
            <div>
              <h3 style={{ marginBottom: '0.25rem' }}>Delivery Partner</h3>
              <div style={{ fontSize: '1.1rem', fontWeight: '600' }}>{order.DeliveryPartner}</div>
              <div style={{ color: 'var(--text-muted)' }}>{order.DeliveryPhone}</div>
            </div>
          </div>
        )}

        <h3 style={{ marginBottom: '1.5rem' }}>Items</h3>
        <ul className="cart-list" style={{ listStyle: 'none', padding: 0 }}>
          {order.Items && order.Items.map(item => (
            <li key={item.ID} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                <div className="cart-item-image-container" style={{ width: '55px', height: '55px', borderRadius: '10px' }}>
                  <img 
                    src={getProductImage(item.Product ? item.Product.title : '')} 
                    alt={item.Product ? item.Product.title : ''} 
                    className="cart-item-image" 
                  />
                </div>
                <div>
                  <div style={{ fontWeight: '500', fontSize: '1.1rem' }}>
                    {item.Product ? item.Product.title : `Product #${item.ProductID}`}
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
                    Qty: {item.Quantity} &times; ${item.Price.toFixed(2)}
                  </div>
                </div>
              </div>
              <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                ${(item.Quantity * item.Price).toFixed(2)}
              </div>
            </li>
          ))}
        </ul>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2rem' }}>
          <div style={{ width: '300px' }}>
            {order.CouponCode && (
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', color: '#10b981', fontSize: '1.1rem' }}>
                <span>Discount ({order.CouponCode})</span>
                <span>-${order.Discount?.toFixed(2)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', fontWeight: 'bold', fontSize: '1.25rem', borderTop: order.CouponCode ? '1px solid var(--border-light)' : '2px solid var(--border-light)', paddingTop: '1rem' }}>
              <span>Total</span>
              <span>${order.Total ? order.Total.toFixed(2) : '0.00'}</span>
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
