import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import './Admin.css';

const AdminDashboard = () => {
  const [stats, setStats] = useState({ products: 0, categories: 0 });
  const [loading, setLoading] = useState(true);
  const { isAuthenticated, logout, getAuthHeaders } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/admin');
      return;
    }
    fetchStats();
  }, [isAuthenticated, navigate]);

  const fetchStats = async () => {
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        axios.get(`${import.meta.env.VITE_API_URL}/api/admin/products`, {
          headers: getAuthHeaders()
        }),
        axios.get(`${import.meta.env.VITE_API_URL}/api/admin/categories`, {
          headers: getAuthHeaders()
        })
      ]);
      setStats({
        products: productsRes.data.length,
        categories: categoriesRes.data.length
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/admin');
  };

  if (loading) {
    return <div className="admin-loading">Loading...</div>;
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <h2>Admin Panel</h2>
        <ul className="admin-nav">
          <li><Link to="/admin/dashboard" className="active">Dashboard</Link></li>
          <li><Link to="/admin/products">Products</Link></li>
          <li><Link to="/admin/categories">Categories</Link></li>
          <li><a href="/">Website</a></li>
        </ul>
        <button onClick={handleLogout} className="admin-button admin-button-secondary admin-logout">
          Logout
        </button>
      </aside>
      <main className="admin-content">
        <h1>Dashboard</h1>
        <div className="admin-cards">
          <div className="admin-card">
            <h3>Total Products</h3>
            <div className="admin-card-value">{stats.products}</div>
          </div>
          <div className="admin-card">
            <h3>Total Categories</h3>
            <div className="admin-card-value">{stats.categories}</div>
          </div>
        </div>
        <div className="admin-cards">
          <Link to="/admin/products" className="admin-button admin-button-primary">
            Manage Products
          </Link>
          <Link to="/admin/categories" className="admin-button admin-button-secondary">
            Manage Categories
          </Link>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;