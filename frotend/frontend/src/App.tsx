import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Products from './pages/Products';
import CartPage from './pages/Cart';
import OrdersPage from './pages/Orders';
import Login from './pages/Login';
import Register from './pages/Register';
import AddProduct from './pages/AddProduct';
import OrderDetails from './pages/OrderDetails';
import Reviews from './pages/Reviews';

const LogoIcon = () => (
  <svg
    width="32"
    height="32"
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ marginRight: '8px', flexShrink: 0 }}
  >
    <defs>
      <linearGradient id="logo-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="var(--primary)" />
        <stop offset="100%" stopColor="var(--secondary)" />
      </linearGradient>
    </defs>
    <path
      d="M10 9C10 5.68629 12.6863 3 16 3C19.3137 3 22 5.68629 22 9"
      stroke="url(#logo-grad)"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <rect
      x="5"
      y="8.5"
      width="22"
      height="20.5"
      rx="5"
      stroke="url(#logo-grad)"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path
      d="M17.5 11L12.5 17.5H17L15.5 24L20.5 17.5H16L17.5 11Z"
      fill="url(#logo-grad)"
    />
  </svg>
);

const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <nav className="navbar">
      <Link to="/" className="logo" style={{ textDecoration: 'none' }}>
        <LogoIcon />
        Go-Mart
      </Link>
      <div className="nav-links">
        <Link to="/">Products</Link>
        <Link to="/reviews">Reviews</Link>
        {user ? (
          <>
            {user.role === 'admin' && <Link to="/add-product">Add Product</Link>}
            <Link to="/cart">Cart</Link>
            <Link to="/orders">Orders</Link>
            <a href="#" onClick={(e) => { e.preventDefault(); logout(); }}>Logout ({user.email})</a>
          </>
        ) : (
          <Link to="/login">Login</Link>
        )}
      </div>
    </nav>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="app-container">
          <Navbar />
          <main>
            <Routes>
              <Route path="/" element={<Products />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/orders/:id" element={<OrderDetails />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/add-product" element={<AddProduct />} />
              <Route path="/reviews" element={<Reviews />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
