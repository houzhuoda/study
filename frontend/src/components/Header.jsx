import { Link } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import './Header.css';

const Header = () => {
  const { cartCount } = useCart();

  return (
    <header className="header">
      <div className="header-container">
        <Link to="/" className="logo">
          <h1>Wayfair Clone</h1>
        </Link>
        
        <nav className="nav">
          <Link to="/products" className="nav-link">Products</Link>
          <Link to="/products?category=living-room" className="nav-link">Living Room</Link>
          <Link to="/products?category=bedroom" className="nav-link">Bedroom</Link>
          <Link to="/products?category=dining" className="nav-link">Dining</Link>
          <Link to="/products?category=office" className="nav-link">Office</Link>
        </nav>

        <div className="header-actions">
          <Link to="/admin" className="nav-link" style={{ marginRight: '1rem' }}>Admin</Link>
          <Link to="/cart" className="cart-link">
            <svg className="cart-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="9" cy="21" r="1"></circle>
              <circle cx="20" cy="21" r="1"></circle>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
            </svg>
            {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Header;