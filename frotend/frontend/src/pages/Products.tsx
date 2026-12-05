import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

interface Product {
  ProductId: number;
  title: string;
  description: string;
  price: number;
  stock: number;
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

const Products: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addingToCart, setAddingToCart] = useState<number | null>(null);
  const { token } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const prodRes = await fetch('http://localhost:4000/products');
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
      } catch (err) { console.error(err);
        setError('Could not connect to backend');
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const addToCart = async (productId: number) => {
    if (!token) {
      alert("Please login first to add items to cart!");
      return;
    }
    
    setAddingToCart(productId);
    try {
      const response = await fetch('http://localhost:4000/cart/add', {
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
                  src={getProductImage(product.title)} 
                  alt={product.title} 
                  className="product-image" 
                />
              </div>
              <h3 className="product-title">{product.title}</h3>
              <p className="product-desc">{product.description || 'No description available.'}</p>
              <div className="product-price">${Number(product.price).toFixed(2)}</div>
              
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
    </div>
  );
};

export default Products;
