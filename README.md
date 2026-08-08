# Wayfair Clone - MVP Version

A functional e-commerce website clone inspired by Wayfair.com, built with React and Node.js.

## Features Implemented

### Core Features (MVP)
- **Homepage**: Hero banner, category navigation, featured products display
- **Product Listing**: Browse all products with category and subcategory filtering
- **Product Details**: Detailed product pages with specifications and images
- **Shopping Cart**: Full cart functionality (add, update, remove items)
- **Search**: Product search functionality
- **Filtering & Sorting**: Filter by category/subcategory, sort by price/rating/name
- **Responsive Design**: Mobile-friendly layout

### Technical Features
- React 18 with Vite
- React Router for navigation
- Context API for cart state management
- Express.js backend with RESTful API
- Mock data for products and categories
- CORS enabled for frontend-backend communication

## Project Structure

```
wayfair-clone/
├── frontend/                 # React frontend
│   ├── src/
│   │   ├── components/      # Reusable components (Header, Footer)
│   │   ├── pages/          # Page components (Home, Products, ProductDetail, Cart)
│   │   ├── contexts/       # React Context (CartContext)
│   │   ├── App.jsx         # Main app component
│   │   └── App.css         # Global styles
│   └── package.json
├── backend/                 # Node.js backend
│   ├── src/
│   │   ├── data/          # Mock data files
│   │   │   ├── products.json
│   │   │   └── categories.json
│   │   └── server.js      # Express server
│   └── package.json
└── README.md
```

## Getting Started

### Prerequisites
- Node.js v20.11.1 (or compatible version)
- npm

### Installation

1. **Install frontend dependencies:**
```bash
cd frontend
npm install
```

2. **Install backend dependencies:**
```bash
cd backend
npm install
```

### Running the Application

1. **Start the backend server:**
```bash
cd backend
npm start
```
The backend will run on `http://localhost:5001`

2. **Start the frontend development server:**
```bash
cd frontend
npm run dev
```
The frontend will run on `http://localhost:5173`

3. **Open your browser:**
Navigate to `http://localhost:5173` to view the application

## API Endpoints

### Products
- `GET /api/products` - Get all products (supports filtering and sorting)
- `GET /api/products/:id` - Get single product by ID

### Categories
- `GET /api/categories` - Get all categories
- `GET /api/categories/:id` - Get single category by ID

### Cart
- `GET /api/cart` - Get current cart
- `POST /api/cart` - Add item to cart
- `PUT /api/cart/:productId` - Update cart item quantity
- `DELETE /api/cart/:productId` - Remove item from cart
- `DELETE /api/cart` - Clear cart

### Query Parameters
- `category` - Filter by category
- `subcategory` - Filter by subcategory
- `search` - Search products by name/description
- `featured` - Filter featured products (true/false)
- `sort` - Sort products (price-low, price-high, rating, name)

## Features in Detail

### Homepage
- Hero section with call-to-action
- Category grid for navigation
- Featured products showcase
- Promotional banners

### Product Listing
- Grid view of all products
- Sidebar with category filters
- Subcategory filtering
- Search functionality
- Sorting options (price, rating, name)
- Product cards with images, ratings, and prices

### Product Details
- Large product image
- Product specifications
- Customer ratings and reviews
- Quantity selector
- Add to cart functionality
- Stock information

### Shopping Cart
- List of cart items
- Quantity adjustment
- Item removal
- Order summary with subtotal, shipping, tax
- Checkout button (placeholder)
- Clear cart option

## Future Enhancements

### Phase 2 Features
- User authentication system
- Checkout process
- Order history
- Wishlist functionality
- Product reviews and ratings

### Phase 3 Features
- Advanced filtering
- Product recommendations
- Order tracking
- Payment integration
- Admin dashboard

## Technologies Used

### Frontend
- React 18
- React Router 6
- Axios
- Vite
- CSS Modules

### Backend
- Node.js
- Express
- CORS
- body-parser

## Design Choices

- **Color Scheme**: Purple theme (#7b1fa2) inspired by Wayfair
- **Layout**: Responsive grid system
- **Typography**: System fonts for performance
- **Images**: Unsplash placeholder images
- **State Management**: React Context API for simplicity

## Notes

- This is a learning/demonstration project
- Uses mock data - no real database
- Images are from Unsplash
- Payment functionality is not implemented
- User authentication is simulated

## License

This project is for educational purposes only.