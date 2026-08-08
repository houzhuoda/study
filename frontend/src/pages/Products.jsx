import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config';
import './Products.css';

const Products = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('');

  const category = searchParams.get('category');
  const subcategory = searchParams.get('subcategory');
  const search = searchParams.get('search');

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, [category, subcategory, search, sortBy]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category) params.append('category', category);
      if (subcategory) params.append('subcategory', subcategory);
      if (search) params.append('search', search);
      if (sortBy) params.append('sort', sortBy);

      const response = await axios.get(`${API_URL}/api/products?${params}`);
      setProducts(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/categories`);
      setCategories(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleSortChange = (e) => {
    setSortBy(e.target.value);
  };

  const handleCategoryClick = (catId) => {
    setSearchParams({ category: catId });
  };

  const handleSubcategoryClick = (catId, subId) => {
    setSearchParams({ category: catId, subcategory: subId });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const searchTerm = e.target.search.value;
    if (searchTerm) {
      setSearchParams({ search: searchTerm });
    } else {
      setSearchParams({});
    }
  };

  return (
    <div className="products-page">
      <div className="container">
        {/* Search Bar */}
        <div className="search-bar">
          <form onSubmit={handleSearch}>
            <input 
              type="text" 
              name="search" 
              placeholder="Search products..." 
              defaultValue={search || ''}
            />
            <button type="submit">Search</button>
          </form>
        </div>

        <div className="products-layout">
          {/* Sidebar */}
          <aside className="sidebar">
            <div className="sidebar-section">
              <h3>Categories</h3>
              <ul className="category-list">
                {categories.map(cat => (
                  <li key={cat.id}>
                    <button 
                      onClick={() => handleCategoryClick(cat.id)}
                      className={category === cat.id ? 'active' : ''}
                    >
                      {cat.name}
                    </button>
                    {category === cat.id && (
                      <ul className="subcategory-list">
                        {cat.subcategories.map(sub => (
                          <li key={sub.id}>
                            <button 
                              onClick={() => handleSubcategoryClick(cat.id, sub.id)}
                              className={subcategory === sub.id ? 'active' : ''}
                            >
                              {sub.name}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Main Content */}
          <main className="products-main">
            <div className="products-header">
              <h1>
                {category 
                  ? categories.find(c => c.id === category)?.name || 'Products'
                  : search 
                    ? `Search results for "${search}"`
                    : 'All Products'
                }
              </h1>
              <div className="sort-dropdown">
                <label htmlFor="sort">Sort by:</label>
                <select id="sort" value={sortBy} onChange={handleSortChange}>
                  <option value="">Featured</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                  <option value="name">Name</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="loading">Loading...</div>
            ) : products.length === 0 ? (
              <div className="no-products">No products found</div>
            ) : (
              <div className="products-grid">
                {products.map(product => (
                  <Link key={product.id} to={`/products/${product.id}`} className="product-card">
                    <div className="product-image">
                      <img src={product.image} alt={product.name} />
                    </div>
                    <div className="product-info">
                      <h3>{product.name}</h3>
                      <div className="product-rating">
                        <span className="stars">{'★'.repeat(Math.floor(product.rating))}</span>
                        <span className="review-count">({product.reviews})</span>
                      </div>
                      <p className="product-price">${product.price.toFixed(2)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default Products;