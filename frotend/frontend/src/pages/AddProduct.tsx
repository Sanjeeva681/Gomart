import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const AddProduct: React.FC = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [category, setCategory] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { token, user } = useAuth();
  const navigate = useNavigate();

  // Redirect non-admins
  if (!user || user.role !== 'admin') {
    return (
      <div style={{ textAlign: 'center', marginTop: '4rem' }}>
        <h2>Access Denied</h2>
        <p>You must be an admin to view this page.</p>
        <button className="btn btn-primary" onClick={() => navigate('/')}>Go Home</button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await fetch('https://gomart-ifwm.onrender.com/products', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          title, 
          description, 
          price: parseFloat(price), 
          stock: parseInt(stock, 10),
          category,
          image_url: imageUrl.trim()
        }),
      });

      if (response.ok || response.status === 201) {
        setSuccess('Product added successfully!');
        setTitle('');
        setDescription('');
        setPrice('');
        setStock('');
        setCategory('');
        setImageUrl('');
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to add product');
      }
    } catch (err) { console.error(err);
      setError('Could not connect to server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-container">
      <div className="glass-panel form-panel" style={{ maxWidth: '600px' }}>
        <h2 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>Add New Product</h2>
        {error && <div className="error-message">{error}</div>}
        {success && <div style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#6ee7b7', padding: '0.75rem', borderRadius: '12px', marginBottom: '1.5rem', textAlign: 'center', border: '1px solid rgba(16, 185, 129, 0.3)' }}>{success}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Product Title</label>
            <input 
              type="text" 
              className="form-input" 
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
              required 
            />
          </div>
          
          <div className="form-group">
            <label>Description</label>
            <textarea 
              className="form-input" 
              value={description} 
              onChange={(e) => setDescription(e.target.value)} 
              rows={3}
              required 
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>Price (₹)</label>
              <input 
                type="number" 
                step="0.01"
                min="0"
                className="form-input" 
                value={price} 
                onChange={(e) => setPrice(e.target.value)} 
                required 
              />
            </div>
            
            <div className="form-group">
              <label>Stock Quantity</label>
              <input 
                type="number" 
                min="0"
                className="form-input" 
                value={stock} 
                onChange={(e) => setStock(e.target.value)} 
                required 
              />
            </div>
          </div>

          <div className="form-group">
            <label>Category</label>
            <input 
              type="text" 
              className="form-input" 
              value={category} 
              onChange={(e) => setCategory(e.target.value)} 
              required 
            />
          </div>

          <div className="form-group">
            <label>Image URL (optional)</label>
            <input 
              type="url" 
              className="form-input" 
              placeholder="https://..."
              value={imageUrl} 
              onChange={(e) => setImageUrl(e.target.value)} 
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} disabled={loading}>
            {loading ? 'Adding Product...' : 'Add Product'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddProduct;
