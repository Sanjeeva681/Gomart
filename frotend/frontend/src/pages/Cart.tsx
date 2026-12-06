import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { formatExpectedDelivery, formatINR, getProductImage, handleProductImageError } from '../utils/product';

interface CartItem {
  ID: number;
  ProductID: number;
  Quantity: number;
  Price: number;
  Product: {
    title: string;
    description: string;
    category?: string;
    image_url?: string;
  };
}

interface Cart {
  ID: number;
  UserID: number;
  Total: number;
  Items: CartItem[];
}

interface PlacedOrderItem {
  ID: number;
  ProductID: number;
  ExpectedDeliveryAt?: string;
  Product?: {
    title: string;
  };
}

interface PlacedOrder {
  ID: number;
  ExpectedDeliveryAt?: string;
  CreatedAt?: string;
  Items?: PlacedOrderItem[];
}

const CartPage: React.FC = () => {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Checkout & Notification states
  const [showCheckout, setShowCheckout] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);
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
      const response = await fetch('https://gomart-ifwm.onrender.com/cart/get', {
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
      const response = await fetch(`https://gomart-ifwm.onrender.com/cart/remove/${itemId}`, {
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
      const response = await fetch('https://gomart-ifwm.onrender.com/cart/apply-coupon', {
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
      const response = await fetch('https://gomart-ifwm.onrender.com/orders/order', {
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
        const resData = await response.json();
        setPlacedOrder(resData.order || null);
        setShowCheckout(false);
        setShowSuccess(true);
        
        // Auto-redirect to orders page after 4.5 seconds
        setTimeout(() => {
          navigate('/orders');
        }, 4500);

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
                      src={getProductImage(item.Product?.image_url, item.Product?.title, item.Product?.category)} 
                      alt={item.Product?.title} 
                      className="cart-item-image" 
                      onError={(e) => handleProductImageError(e, item.Product?.title, item.Product?.category)}
                    />
                  </div>
                  <div className="cart-item-details">
                    <h4>{item.Product.title}</h4>
                    <p>Quantity: {item.Quantity} × {formatINR(item.Price)}</p>
                  </div>
                </div>
                <div className="cart-item-actions">
                  <div className="cart-item-total">
                    {formatINR(item.Quantity * item.Price)}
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
                  <span>{formatINR(cart.Total)}</span>
                </div>
                {appliedCoupon && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: '#10b981' }}>
                    <span>Discount ({appliedCoupon}):</span>
                    <span>-{formatINR(discountAmount)}</span>
                  </div>
                )}
                <h3 style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1rem', marginTop: '1rem', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Total:</span> 
                  <span>{formatINR(cart.Total - discountAmount)}</span>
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
              Amount to Pay: {formatINR((cart?.Total || 0) - discountAmount)}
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
            <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Your order has been successfully placed via Cash on Delivery. 
              You will receive an email notification shortly.
            </p>
            {placedOrder && (
              <div className="review-inline-box" style={{ marginBottom: '1.5rem', textAlign: 'left' }}>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Expected Delivery</div>
                <div style={{ fontWeight: 700, fontSize: '1.1rem', color: '#6ee7b7', marginTop: '0.2rem' }}>
                  {formatExpectedDelivery(placedOrder.ExpectedDeliveryAt, placedOrder.CreatedAt, placedOrder.ID)}
                </div>
                {placedOrder.Items && placedOrder.Items.length > 0 && (
                  <div style={{ marginTop: '0.65rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    {placedOrder.Items.map((item) => (
                      <div key={item.ID} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginTop: '0.25rem' }}>
                        <span>{item.Product?.title || `Product #${item.ProductID}`}</span>
                        <span style={{ color: 'var(--text-main)' }}>
                          {formatExpectedDelivery(item.ExpectedDeliveryAt, placedOrder.CreatedAt, item.ProductID)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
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
