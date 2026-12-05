import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

interface CartItem {
  ID: number;
  ProductID: number;
  Quantity: number;
  Price: number;
  Product: {
    title: string;
    description: string;
  };
}

interface Cart {
  ID: number;
  UserID: number;
  Total: number;
  Items: CartItem[];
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

const CartPage: React.FC = () => {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Checkout & Notification states
  const [showCheckout, setShowCheckout] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [address, setAddress] = useState('');
  const [processing, setProcessing] = useState(false);
  
  // Coupon states
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);

  const { token } = useAuth();
  const navigate = useNavigate();

  const fetchCart = async () => {
    if (!token) return;
    try {
      const response = await fetch('http://localhost:4000/cart/get', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setCart(data);
      } else if (response.status === 404) {
        setCart(null);
      } else {
        setError('Failed to fetch cart');
      }
    } catch (err) { console.error(err);
      setError('Could not connect to backend');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, navigate]);

  const removeItem = async (itemId: number) => {
    try {
      const response = await fetch(`http://localhost:4000/cart/remove/${itemId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchCart();
      } else {
        alert("Failed to remove item");
      }
    } catch (err) { console.error(err);
      alert("Error communicating with server");
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const response = await fetch('http://localhost:4000/cart/apply-coupon', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ code: couponCode })
      });
      if (response.ok) {
        const data = await response.json();
        setAppliedCoupon(data.code);
        setDiscountAmount(data.discountAmount);
      } else {
        const errorData = await response.json();
        alert(errorData.error || "Failed to apply coupon");
      }
    } catch (err) { console.error(err);
      alert("Error applying coupon");
    }
  };

  const handleProceedToCheckout = () => {
    setShowCheckout(true);
  };

  const confirmOrder = async () => {
    if (!address.trim()) {
      alert("Please enter a shipping address.");
      return;
    }

    setProcessing(true);
    try {
      // The backend expects payment_method
      const response = await fetch('http://localhost:4000/orders/order', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ payment_method: 'COD', coupon_code: appliedCoupon || "" })
        // Note: In a real app, we would also send `shipping_address: address` here
        // and update the backend model to save it. 
      });
      
      if (response.ok) {
        setShowCheckout(false);
        setShowSuccess(true);
        
        // Auto-redirect to orders page after 3 seconds
        setTimeout(() => {
          navigate('/orders');
        }, 3000);

      } else {
        let errorMsg = "Unknown error";
        try {
          const errorData = await response.json();
          errorMsg = errorData.error || response.statusText;
        } catch { console.error("Ignored"); }
        alert("Failed to place order: " + errorMsg);
      }
    } catch (err) { console.error(err);
      alert("Error communicating with server");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <div style={{textAlign: 'center', marginTop: '4rem'}}>Loading cart...</div>;

  return (
    <div className="cart-container">
      <h2 style={{ marginBottom: '2rem' }}>Your Shopping Cart</h2>
      
      {error && <div className="error-message">{error}</div>}
      
      {!cart || !cart.Items || cart.Items.length === 0 ? (
        <div className="glass-panel empty-cart-panel">
          <div className="empty-cart-image-container">
            <img 
              src="https://images.unsplash.com/photo-1557821552-17105176677c?auto=format&fit=crop&w=600&q=80" 
              alt="Empty Cart" 
              className="empty-cart-image"
            />
          </div>
          <div className="empty-cart-content">
            <h3 style={{ fontSize: '1.75rem', fontWeight: 600 }}>Your cart is empty</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Add items to your cart to see them here.</p>
            <button className="btn btn-primary" onClick={() => navigate('/')}>
              Browse Products
            </button>
          </div>
        </div>
      ) : (
        <div className="glass-panel cart-panel">
          <ul className="cart-list">
            {cart.Items.map(item => (
              <li key={item.ID} className="cart-item">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                  <div className="cart-item-image-container">
                    <img 
                      src={getProductImage(item.Product.title)} 
                      alt={item.Product.title} 
                      className="cart-item-image" 
                    />
                  </div>
                  <div className="cart-item-details">
                    <h4>{item.Product.title}</h4>
                    <p>Quantity: {item.Quantity} × ${item.Price.toFixed(2)}</p>
                  </div>
                </div>
                <div className="cart-item-actions">
                  <div className="cart-item-total">
                    ${(item.Quantity * item.Price).toFixed(2)}
                  </div>
                  <button className="btn btn-danger" onClick={() => removeItem(item.ID)}>
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
          
          <div className="cart-summary" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '2rem' }}>
              
              <div style={{ flex: '1', minWidth: '300px' }}>
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="Enter coupon code (e.g. SAVE10)" 
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    disabled={appliedCoupon !== null}
                  />
                  <button 
                    className="btn btn-primary" 
                    onClick={appliedCoupon ? () => { setAppliedCoupon(null); setDiscountAmount(0); setCouponCode(''); } : handleApplyCoupon}
                    style={{ background: appliedCoupon ? 'rgba(239, 68, 68, 0.2)' : undefined, color: appliedCoupon ? '#fca5a5' : undefined }}
                  >
                    {appliedCoupon ? 'Remove' : 'Apply'}
                  </button>
                </div>
              </div>

              <div style={{ width: '100%', maxWidth: '350px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>
                  <span>Subtotal:</span>
                  <span>${cart.Total.toFixed(2)}</span>
                </div>
                {appliedCoupon && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: '#10b981' }}>
                    <span>Discount ({appliedCoupon}):</span>
                    <span>-${discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <h3 style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1rem', marginTop: '1rem', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Total:</span> 
                  <span>${(cart.Total - discountAmount).toFixed(2)}</span>
                </h3>
                
                <button className="btn btn-primary" onClick={handleProceedToCheckout} style={{ width: '100%', marginTop: '1.5rem' }}>
                  Proceed to Checkout
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {showCheckout && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Checkout</h2>
              <button className="close-btn" onClick={() => setShowCheckout(false)}>&times;</button>
            </div>
            
            <div className="checkout-total">
              Amount to Pay: ${((cart?.Total || 0) - discountAmount).toFixed(2)}
            </div>

            <div className="form-group">
              <label>Shipping Address</label>
              <textarea 
                className="form-input" 
                rows={3} 
                placeholder="Enter your full shipping address..."
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Payment Method</label>
              <div className="payment-options">
                <label className="payment-option">
                  <input type="radio" name="payment" value="COD" checked readOnly />
                  <span>Cash on Delivery (COD)</span>
                </label>
                <label className="payment-option" style={{ opacity: 0.5, cursor: 'not-allowed' }}>
                  <input type="radio" name="payment" value="CARD" disabled />
                  <span>Credit Card (Coming Soon)</span>
                </label>
              </div>
            </div>

            <button 
              className="btn btn-primary" 
              style={{ width: '100%' }} 
              onClick={confirmOrder}
              disabled={processing}
            >
              {processing ? 'Processing...' : 'Confirm Order'}
            </button>
          </div>
        </div>
      )}

      {/* Success Notification Modal */}
      {showSuccess && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ textAlign: 'center' }}>
            <div className="success-icon-container">
              <div className="success-icon">✓</div>
            </div>
            <h2 style={{ marginBottom: '1rem' }}>Order Placed!</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
              Your order has been successfully placed via Cash on Delivery. 
              You will receive an email notification shortly.
            </p>
            <p style={{ fontSize: '0.875rem', color: 'var(--secondary)', marginBottom: '1rem' }}>
              Redirecting to your orders...
            </p>
            <button className="btn btn-primary" onClick={() => navigate('/orders')}>
              View Orders Now
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default CartPage;
