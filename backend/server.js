const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 5001;
const JWT_SECRET = process.env.JWT_SECRET || 'wayfair-clone-secret-key-2026';
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'A';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

// Trust proxy (for nginx reverse proxy / Render / Vercel)
app.set('trust proxy', 1);

// CORS whitelist
const corsOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map(s => s.trim())
  : true; // default: allow all (dev)

// Middleware
app.use(cors({ origin: corsOrigins }));
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded images
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'public/uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Data file paths
const productsPath = path.join(__dirname, 'data/products.json');
const categoriesPath = path.join(__dirname, 'data/categories.json');

// Load data
let products = JSON.parse(fs.readFileSync(productsPath, 'utf8'));
let categories = JSON.parse(fs.readFileSync(categoriesPath, 'utf8'));

// Save data to disk
function saveProducts() {
  fs.writeFileSync(productsPath, JSON.stringify(products, null, 2));
}

function saveCategories() {
  fs.writeFileSync(categoriesPath, JSON.stringify(categories, null, 2));
}

// In-memory cart storage (for demo purposes)
let cart = [];

// Multer configuration for image uploads
const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// JWT Authentication Middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }
  
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}

// ===== PUBLIC API ROUTES =====

// Get all products
app.get('/api/products', (req, res) => {
  const { category, subcategory, search, featured, sort } = req.query;
  
  let filteredProducts = [...products];
  
  if (category) {
    filteredProducts = filteredProducts.filter(p => p.category === category);
  }
  
  if (subcategory) {
    filteredProducts = filteredProducts.filter(p => p.subcategory === subcategory);
  }
  
  if (search) {
    const searchLower = search.toLowerCase();
    filteredProducts = filteredProducts.filter(p => 
      p.name.toLowerCase().includes(searchLower) ||
      p.description.toLowerCase().includes(searchLower) ||
      p.category.toLowerCase().includes(searchLower)
    );
  }
  
  if (featured === 'true') {
    filteredProducts = filteredProducts.filter(p => p.featured);
  }
  
  if (sort) {
    switch (sort) {
      case 'price-low':
        filteredProducts.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        filteredProducts.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        filteredProducts.sort((a, b) => b.rating - a.rating);
        break;
      case 'name':
        filteredProducts.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        break;
    }
  }
  
  res.json(filteredProducts);
});

// Get single product by ID
app.get('/api/products/:id', (req, res) => {
  const product = products.find(p => p.id === parseInt(req.params.id));
  if (product) {
    res.json(product);
  } else {
    res.status(404).json({ error: 'Product not found' });
  }
});

// Get all categories
app.get('/api/categories', (req, res) => {
  res.json(categories);
});

// Get single category by ID
app.get('/api/categories/:id', (req, res) => {
  const category = categories.find(c => c.id === req.params.id);
  if (category) {
    res.json(category);
  } else {
    res.status(404).json({ error: 'Category not found' });
  }
});

// Cart operations
app.get('/api/cart', (req, res) => {
  res.json(cart);
});

app.post('/api/cart', (req, res) => {
  const { productId, quantity } = req.body;
  const product = products.find(p => p.id === productId);
  
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  
  const existingItem = cart.find(item => item.productId === productId);
  
  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    cart.push({
      productId,
      quantity,
      product: {
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image
      }
    });
  }
  
  res.json(cart);
});

app.put('/api/cart/:productId', (req, res) => {
  const { productId } = req.params;
  const { quantity } = req.body;
  
  const itemIndex = cart.findIndex(item => item.productId === parseInt(productId));
  
  if (itemIndex === -1) {
    return res.status(404).json({ error: 'Item not found in cart' });
  }
  
  if (quantity <= 0) {
    cart.splice(itemIndex, 1);
  } else {
    cart[itemIndex].quantity = quantity;
  }
  
  res.json(cart);
});

app.delete('/api/cart/:productId', (req, res) => {
  const { productId } = req.params;
  cart = cart.filter(item => item.productId !== parseInt(productId));
  res.json(cart);
});

app.delete('/api/cart', (req, res) => {
  cart = [];
  res.json(cart);
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// ===== ADMIN API ROUTES =====

// Admin login
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    const token = jwt.sign(
      { username: ADMIN_USERNAME, role: 'admin' },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    res.json({ token, message: 'Login successful' });
  } else {
    res.status(401).json({ error: 'Invalid username or password' });
  }
});

// Admin: Get all products (with full details)
app.get('/api/admin/products', authenticateToken, (req, res) => {
  res.json(products);
});

// Admin: Create product
app.post('/api/admin/products', authenticateToken, (req, res) => {
  const product = req.body;
  
  // Auto-generate ID if not provided
  if (!product.id) {
    const maxId = products.reduce((max, p) => Math.max(max, p.id), 0);
    product.id = maxId + 1;
  }
  
  // Check if ID already exists
  if (products.find(p => p.id === product.id)) {
    return res.status(400).json({ error: 'Product ID already exists' });
  }
  
  products.push(product);
  saveProducts();
  res.status(201).json(product);
});

// Admin: Update product
app.put('/api/admin/products/:id', authenticateToken, (req, res) => {
  const productId = parseInt(req.params.id);
  const index = products.findIndex(p => p.id === productId);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Product not found' });
  }
  
  const updates = req.body;
  updates.id = productId; // Ensure ID doesn't change
  
  products[index] = { ...products[index], ...updates };
  saveProducts();
  res.json(products[index]);
});

// Admin: Delete product
app.delete('/api/admin/products/:id', authenticateToken, (req, res) => {
  const productId = parseInt(req.params.id);
  const index = products.findIndex(p => p.id === productId);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Product not found' });
  }
  
  products.splice(index, 1);
  saveProducts();
  res.json({ message: 'Product deleted successfully' });
});

// Admin: Upload product image
app.post('/api/admin/upload', authenticateToken, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image uploaded' });
  }
  
  // Save image to uploads directory
  const filename = `${Date.now()}-${req.file.originalname.replace(/\s+/g, '-')}`;
  const filepath = path.join(uploadsDir, filename);
  fs.writeFileSync(filepath, req.file.buffer);
  
  // Return absolute URL using request protocol + host (works behind nginx/Render)
  const proto = req.protocol; // respects X-Forwarded-Proto due to trust proxy
  const host = req.get('host');
  const imageUrl = `${proto}://${host}/uploads/${filename}`;
  res.json({ imageUrl });
});

// Admin: Get all categories
app.get('/api/admin/categories', authenticateToken, (req, res) => {
  res.json(categories);
});

// Admin: Create category
app.post('/api/admin/categories', authenticateToken, (req, res) => {
  const category = req.body;
  
  if (categories.find(c => c.id === category.id)) {
    return res.status(400).json({ error: 'Category ID already exists' });
  }
  
  categories.push(category);
  saveCategories();
  res.status(201).json(category);
});

// Admin: Update category
app.put('/api/admin/categories/:id', authenticateToken, (req, res) => {
  const categoryId = req.params.id;
  const index = categories.findIndex(c => c.id === categoryId);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Category not found' });
  }
  
  const updates = req.body;
  updates.id = categoryId;
  
  categories[index] = { ...categories[index], ...updates };
  saveCategories();
  res.json(categories[index]);
});

// Admin: Delete category
app.delete('/api/admin/categories/:id', authenticateToken, (req, res) => {
  const categoryId = req.params.id;
  const index = categories.findIndex(c => c.id === categoryId);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Category not found' });
  }
  
  // Check if any products use this category
  const productsUsingCategory = products.filter(p => p.category === categoryId);
  if (productsUsingCategory.length > 0) {
    return res.status(400).json({ 
      error: 'Cannot delete category with products',
      products: productsUsingCategory.length
    });
  }
  
  categories.splice(index, 1);
  saveCategories();
  res.json({ message: 'Category deleted successfully' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});