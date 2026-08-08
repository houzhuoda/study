import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import './Admin.css';

const emptyCategory = {
  id: '',
  name: '',
  subcategories: []
};

const emptySubcategory = {
  id: '',
  name: ''
};

const AdminCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState(emptyCategory);
  const [newSubcategory, setNewSubcategory] = useState(emptySubcategory);
  const { isAuthenticated, logout, getAuthHeaders } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/admin');
      return;
    }
    fetchCategories();
  }, [isAuthenticated, navigate]);

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/categories`);
      setCategories(response.data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingCategory(null);
    setFormData(emptyCategory);
    setNewSubcategory(emptySubcategory);
    setShowModal(true);
  };

  const openEditModal = (category) => {
    setEditingCategory(category);
    setFormData({ ...category });
    setNewSubcategory(emptySubcategory);
    setShowModal(true);
  };

  const handleDelete = async (categoryId) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/api/admin/categories/${categoryId}`, {
        headers: getAuthHeaders()
      });
      fetchCategories();
    } catch (error) {
      console.error('Error deleting category:', error);
      alert(error.response?.data?.error || 'Failed to delete category');
    }
  };

  const handleAddSubcategory = () => {
    if (!newSubcategory.id || !newSubcategory.name) return;
    
    setFormData(prev => ({
      ...prev,
      subcategories: [...prev.subcategories, { ...newSubcategory }]
    }));
    setNewSubcategory(emptySubcategory);
  };

  const handleRemoveSubcategory = (index) => {
    setFormData(prev => ({
      ...prev,
      subcategories: prev.subcategories.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const categoryData = {
        ...formData,
        subcategories: formData.subcategories
      };
      
      if (editingCategory) {
        await axios.put(`${import.meta.env.VITE_API_URL}/api/admin/categories/${editingCategory.id}`, categoryData, {
          headers: getAuthHeaders()
        });
      } else {
        await axios.post(`${import.meta.env.VITE_API_URL}/api/admin/categories`, categoryData, {
          headers: getAuthHeaders()
        });
      }
      
      setShowModal(false);
      fetchCategories();
    } catch (error) {
      console.error('Error saving category:', error);
      alert(error.response?.data?.error || 'Failed to save category');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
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
          <li><Link to="/admin/dashboard">Dashboard</Link></li>
          <li><Link to="/admin/products">Products</Link></li>
          <li><Link to="/admin/categories" className="active">Categories</Link></li>
          <li><a href="/">Website</a></li>
        </ul>
        <button onClick={handleLogout} className="admin-button admin-button-secondary admin-logout">
          Logout
        </button>
      </aside>
      <main className="admin-content">
        <div className="admin-header">
          <h1>Categories</h1>
          <button onClick={openAddModal} className="admin-button admin-button-primary">
            + Add Category
          </button>
        </div>
        
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Subcategories</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map(category => (
                <tr key={category.id}>
                  <td>{category.id}</td>
                  <td>{category.name}</td>
                  <td>
                    {category.subcategories.map(s => s.name).join(', ')}
                  </td>
                  <td>
                    <div className="admin-table-actions">
                      <button 
                        onClick={() => openEditModal(category)}
                        className="admin-button admin-button-primary"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => handleDelete(category.id)}
                        className="admin-button admin-button-danger"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

      {showModal && (
        <div className="admin-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editingCategory ? 'Edit Category' : 'Add Category'}</h2>
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="admin-form-group">
                  <label htmlFor="id">Category ID</label>
                  <input type="text" id="id" name="id" value={formData.id} onChange={handleInputChange} required disabled={!!editingCategory} />
                </div>
                
                <div className="admin-form-group">
                  <label htmlFor="name">Category Name</label>
                  <input type="text" id="name" name="name" value={formData.name} onChange={handleInputChange} required />
                </div>
              </div>
              
              <h3 style={{ margin: '1.5rem 0 1rem' }}>Subcategories</h3>
              
              {formData.subcategories.map((sub, index) => (
                <div key={index} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ flex: 1 }}>{sub.name} ({sub.id})</span>
                  <button 
                    type="button" 
                    onClick={() => handleRemoveSubcategory(index)}
                    className="admin-button admin-button-danger"
                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}
                  >
                    Remove
                  </button>
                </div>
              ))}
              
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'end', marginBottom: '1rem' }}>
                <div className="admin-form-group" style={{ flex: 1, marginBottom: 0 }}>
                  <label>Subcategory ID</label>
                  <input 
                    type="text" 
                    value={newSubcategory.id} 
                    onChange={(e) => setNewSubcategory(prev => ({ ...prev, id: e.target.value }))}
                    placeholder="e.g. sofas"
                  />
                </div>
                <div className="admin-form-group" style={{ flex: 1, marginBottom: 0 }}>
                  <label>Subcategory Name</label>
                  <input 
                    type="text" 
                    value={newSubcategory.name} 
                    onChange={(e) => setNewSubcategory(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Sofas"
                  />
                </div>
                <button 
                  type="button" 
                  onClick={handleAddSubcategory}
                  className="admin-button admin-button-secondary"
                >
                  Add
                </button>
              </div>
              
              <div className="admin-modal-actions">
                <button type="button" onClick={() => setShowModal(false)} className="admin-button admin-button-secondary">
                  Cancel
                </button>
                <button type="submit" className="admin-button admin-button-primary">
                  {editingCategory ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCategories;