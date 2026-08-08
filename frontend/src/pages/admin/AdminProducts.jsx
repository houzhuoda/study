import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import './Admin.css';

const emptyProduct = {
  id: '',
  name: '',
  price: '',
  category: '',
  subcategory: '',
  rating: '',
  reviews: '',
  image: '',
  description: '',
  specifications: {
    material: '',
    color: '',
    dimensions: '',
    weight: ''
  },
  stock: '',
  featured: false
};

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState(emptyProduct);
  const [imageType, setImageType] = useState('url');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const { isAuthenticated, logout, getAuthHeaders } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/admin');
      return;
    }
    fetchProducts();
    fetchCategories();
  }, [isAuthenticated, navigate]);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/admin/products`, {
        headers: getAuthHeaders()
      });
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/categories`);
      setCategories(response.data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData(emptyProduct);
    setImagePreview('');
    setUploadedFile(null);
    setImageType('url');
    setShowModal(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      ...product,
      specifications: { ...product.specifications }
    });
    setImagePreview(product.image);
    setUploadedFile(null);
    setImageType(product.image.startsWith('/uploads/') ? 'upload' : 'url');
    setShowModal(true);
  };

  const handleDelete = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/api/admin/products/${productId}`, {
        headers: getAuthHeaders()
      });
      fetchProducts();
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Failed to delete product');
    }
  };

  const handleImageUpload = async (file) => {
    const formDataUpload = new FormData();
    formDataUpload.append('image', file);
    
    try {
      const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/admin/upload`, formDataUpload, {
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data.imageUrl;
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      let imageUrl = formData.image;
      
      if (imageType === 'upload' && uploadedFile) {
        imageUrl = await handleImageUpload(uploadedFile);
      }
      
      const productData = {
        ...formData,
        id: editingProduct ? editingProduct.id : parseInt(formData.id) || undefined,
        price: parseFloat(formData.price),
        rating: parseFloat(formData.rating) || 0,
        reviews: parseInt(formData.reviews) || 0,
        stock: parseInt(formData.stock) || 0,
        image: imageUrl,
        featured: formData.featured === true || formData.featured === 'true'
      };
      
      if (editingProduct) {
        await axios.put(`${import.meta.env.VITE_API_URL}/api/admin/products/${editingProduct.id}`, productData, {
          headers: getAuthHeaders()
        });
      } else {
        await axios.post(`${import.meta.env.VITE_API_URL}/api/admin/products`, productData, {
          headers: getAuthHeaders()
        });
      }
      
      setShowModal(false);
      fetchProducts();
    } catch (error) {
      console.error('Error saving product:', error);
      alert(error.response?.data?.error || 'Failed to save product');
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name.startsWith('spec_')) {
      const specKey = name.replace('spec_', '');
      setFormData(prev => ({
        ...prev,
        specifications: { ...prev.specifications, [specKey]: value }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      }));
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadedFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        setImagePreview(event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageTypeChange = (type) => {
    setImageType(type);
    if (type === 'url') {
      setUploadedFile(null);
      setImagePreview(formData.image);
    } else {
      setImagePreview('');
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
          <li><Link to="/admin/dashboard">Dashboard</Link></li>
          <li><Link to="/admin/products" className="active">Products</Link></li>
          <li><Link to="/admin/categories">Categories</Link></li>
          <li><a href="/">Website</a></li>
        </ul>
        <button onClick={handleLogout} className="admin-button admin-button-secondary admin-logout">
          Logout
        </button>
      </aside>
      <main className="admin-content">
        <div className="admin-header">
          <h1>Products</h1>
          <button onClick={openAddModal} className="admin-button admin-button-primary">
            + Add Product
          </button>
        </div>
        
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Image</th>
                <th>ID</th>
                <th>Name</th>
                <th>Price</th>
                <th>Category</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map(product => (
                <tr key={product.id}>
                  <td>
                    <img src={product.image} alt={product.name} />
                  </td>
                  <td>{product.id}</td>
                  <td>{product.name}</td>
                  <td>${product.price.toFixed(2)}</td>
                  <td>{product.category}</td>
                  <td>{product.stock}</td>
                  <td>
                    <div className="admin-table-actions">
                      <button 
                        onClick={() => openEditModal(product)}
                        className="admin-button admin-button-primary"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => handleDelete(product.id)}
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
            <h2>{editingProduct ? 'Edit Product' : 'Add Product'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="admin-form-group">
                <label htmlFor="name">Product Name</label>
                <input type="text" id="name" name="name" value={formData.name} onChange={handleInputChange} required />
              </div>
              
              <div className="admin-form-group">
                <label htmlFor="description">Description</label>
                <textarea id="description" name="description" value={formData.description} onChange={handleInputChange} required />
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="admin-form-group">
                  <label htmlFor="price">Price</label>
                  <input type="number" id="price" name="price" step="0.01" value={formData.price} onChange={handleInputChange} required />
                </div>
                
                <div className="admin-form-group">
                  <label htmlFor="stock">Stock</label>
                  <input type="number" id="stock" name="stock" value={formData.stock} onChange={handleInputChange} required />
                </div>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="admin-form-group">
                  <label htmlFor="category">Category</label>
                  <select id="category" name="category" value={formData.category} onChange={handleInputChange} required>
                    <option value="">Select Category</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                
                <div className="admin-form-group">
                  <label htmlFor="subcategory">Subcategory</label>
                  <input type="text" id="subcategory" name="subcategory" value={formData.subcategory} onChange={handleInputChange} required />
                </div>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="admin-form-group">
                  <label htmlFor="rating">Rating</label>
                  <input type="number" id="rating" name="rating" step="0.1" min="0" max="5" value={formData.rating} onChange={handleInputChange} required />
                </div>
                
                <div className="admin-form-group">
                  <label htmlFor="reviews">Reviews Count</label>
                  <input type="number" id="reviews" name="reviews" value={formData.reviews} onChange={handleInputChange} required />
                </div>
              </div>
              
              <div className="admin-form-group">
                <label>Product Image</label>
                <div className="admin-image-toggle">
                  <label>
                    <input type="radio" name="imageType" checked={imageType === 'url'} onChange={() => handleImageTypeChange('url')} />
                    Image URL
                  </label>
                  <label>
                    <input type="radio" name="imageType" checked={imageType === 'upload'} onChange={() => handleImageTypeChange('upload')} />
                    Upload Image
                  </label>
                </div>
                
                {imageType === 'url' ? (
                  <input type="url" name="image" value={formData.image} onChange={handleInputChange} placeholder="https://..." required />
                ) : (
                  <div className="admin-image-inputs">
                    <input type="file" accept="image/*" onChange={handleFileChange} />
                    {imagePreview && <img src={imagePreview} alt="Preview" className="admin-image-preview" />}
                  </div>
                )}
              </div>
              
              <h3 style={{ margin: '1.5rem 0 1rem' }}>Specifications</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="admin-form-group">
                  <label htmlFor="spec_material">Material</label>
                  <input type="text" id="spec_material" name="spec_material" value={formData.specifications.material} onChange={handleInputChange} />
                </div>
                <div className="admin-form-group">
                  <label htmlFor="spec_color">Color</label>
                  <input type="text" id="spec_color" name="spec_color" value={formData.specifications.color} onChange={handleInputChange} />
                </div>
                <div className="admin-form-group">
                  <label htmlFor="spec_dimensions">Dimensions</label>
                  <input type="text" id="spec_dimensions" name="spec_dimensions" value={formData.specifications.dimensions} onChange={handleInputChange} />
                </div>
                <div className="admin-form-group">
                  <label htmlFor="spec_weight">Weight</label>
                  <input type="text" id="spec_weight" name="spec_weight" value={formData.specifications.weight} onChange={handleInputChange} />
                </div>
              </div>
              
              <div className="admin-form-group" style={{ marginTop: '1rem' }}>
                <label>
                  <input type="checkbox" name="featured" checked={formData.featured} onChange={handleInputChange} />
                  {' '}Featured Product
                </label>
              </div>
              
              <div className="admin-modal-actions">
                <button type="button" onClick={() => setShowModal(false)} className="admin-button admin-button-secondary">
                  Cancel
                </button>
                <button type="submit" className="admin-button admin-button-primary">
                  {editingProduct ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;