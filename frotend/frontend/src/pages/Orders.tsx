import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

interface OrderItem {
  ID: number;
  ProductID: number;
  Quantity: number;
  Price: number;
  Product: {
    title: string;
  };
}

interface Order {
  ID: number;
  Total: number;
  Status: string;
  CreatedAt: string;
  Items: OrderItem[];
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
        const response = await fetch(`http://localhost:4000/orders/get/order?user_id=${user.id}`, {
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
                    {new Date(order.CreatedAt).toLocaleDateString()}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className="badge">{order.Status || 'pending'}</span>
                  <div style={{ fontWeight: 'bold', marginTop: '0.5rem', marginBottom: '0.5rem' }}>${order.Total ? order.Total.toFixed(2) : '0.00'}</div>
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
                          src={getProductImage(item.Product ? item.Product.title : '')} 
                          alt={item.Product ? item.Product.title : ''} 
                          className="cart-item-image" 
                        />
                      </div>
                      <span>{item.Quantity}x {item.Product ? item.Product.title : `Product #${item.ProductID}`}</span>
                    </div>
                    <span>${(item.Quantity * item.Price).toFixed(2)}</span>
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
