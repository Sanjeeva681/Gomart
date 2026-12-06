import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { formatExpectedDelivery, formatINR, getProductImage, handleProductImageError } from '../utils/product';

interface OrderItem {
  ID: number;
  ProductID: number;
  Quantity: number;
  Price: number;
  ExpectedDeliveryAt?: string;
  Product: {
    title: string;
    category?: string;
    image_url?: string;
  };
}

interface Order {
  ID: number;
  Total: number;
  Status: string;
  TrackingStatus?: string;
  ExpectedDeliveryAt?: string;
  CreatedAt: string;
  Items: OrderItem[];
}

const OrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { token, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    const fetchOrders = async () => {
      if (!user) return;
      try {
        const response = await fetch(`https://gomart-ifwm.onrender.com/orders/get/order?user_id=${user.id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
          const data = await response.json();
          // API returns an object with an "orders" array
          if (data && data.orders) {
            setOrders(data.orders);
          } else if (Array.isArray(data)) {
             setOrders(data);
          }
        } else {
          setError('Failed to fetch orders');
        }
      } catch (err) { console.error(err);
        setError('Could not connect to backend');
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [token, user, navigate]);

  if (loading) return <div style={{textAlign: 'center', marginTop: '4rem'}}>Loading orders...</div>;

  return (
    <div className="cart-container">
      <h2 style={{ marginBottom: '2rem' }}>Your Orders</h2>
      
      {error && <div className="error-message">{error}</div>}
      
      {orders.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem' }}>
          <h3>You haven't placed any orders yet.</h3>
          <button className="btn btn-primary" onClick={() => navigate('/')} style={{ marginTop: '1rem' }}>
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map(order => (
            <div key={order.ID} className="glass-panel order-card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
              <div className="order-header" style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-light)', paddingBottom: '1rem', marginBottom: '1rem' }}>
                <div>
                  <strong>Order #{order.ID}</strong>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                    Placed: {new Date(order.CreatedAt).toLocaleDateString()}
                  </div>
                  <div style={{ color: '#6ee7b7', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                    {order.TrackingStatus === 'Delivered' || order.Status === 'success'
                      ? 'Delivered'
                      : `Expected Delivery: ${formatExpectedDelivery(order.ExpectedDeliveryAt, order.CreatedAt, order.ID)}`}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className="badge">{order.Status || 'pending'}</span>
                  <div style={{ fontWeight: 'bold', marginTop: '0.5rem', marginBottom: '0.5rem' }}>{formatINR(order.Total)}</div>
                  <Link to={`/orders/${order.ID}`} className="btn btn-primary" style={{ padding: '0.25rem 0.75rem', fontSize: '0.875rem', textDecoration: 'none' }}>
                    View Details
                  </Link>
                </div>
              </div>
              <ul className="cart-list" style={{ listStyle: 'none', padding: 0 }}>
                {order.Items && order.Items.map(item => (
                  <li key={item.ID} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 0', borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div className="cart-item-image-container" style={{ width: '45px', height: '45px', borderRadius: '8px' }}>
                        <img 
                          src={getProductImage(item.Product?.image_url, item.Product?.title, item.Product?.category)} 
                          alt={item.Product ? item.Product.title : ''} 
                          className="cart-item-image" 
                          onError={(e) => handleProductImageError(e, item.Product?.title, item.Product?.category)}
                        />
                      </div>
                      <div>
                        <span>{item.Quantity}x {item.Product ? item.Product.title : `Product #${item.ProductID}`}</span>
                        {order.TrackingStatus !== 'Delivered' && order.Status !== 'success' && (
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                            Expected: {formatExpectedDelivery(item.ExpectedDeliveryAt, order.CreatedAt, item.ProductID)}
                          </div>
                        )}
                      </div>
                    </div>
                    <span>{formatINR(item.Quantity * item.Price)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrdersPage;
