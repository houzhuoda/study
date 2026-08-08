import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../config';

const CartContext = createContext();

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    fetchCart();
  }, []);

  const fetchCart = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/cart`);
      setCart(Array.isArray(response.data) ? response.data : []);
      updateCartCount(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error fetching cart:', error);
    }
  };

  const updateCartCount = (cartData) => {
    const count = cartData.reduce((sum, item) => sum + item.quantity, 0);
    setCartCount(count);
  };

  const addToCart = async (productId, quantity = 1) => {
    try {
      const response = await axios.post(`${API_URL}/api/cart`, {
        productId,
        quantity
      });
      setCart(Array.isArray(response.data) ? response.data : []);
      updateCartCount(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error adding to cart:', error);
    }
  };

  const updateCartItem = async (productId, quantity) => {
    try {
      const response = await axios.put(`${API_URL}/api/cart/${productId}`, {
        quantity
      });
      setCart(Array.isArray(response.data) ? response.data : []);
      updateCartCount(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error updating cart:', error);
    }
  };

  const removeFromCart = async (productId) => {
    try {
      const response = await axios.delete(`${API_URL}/api/cart/${productId}`);
      setCart(Array.isArray(response.data) ? response.data : []);
      updateCartCount(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error removing from cart:', error);
    }
  };

  const clearCart = async () => {
    try {
      const response = await axios.delete(`${API_URL}/api/cart`);
      setCart(Array.isArray(response.data) ? response.data : []);
      updateCartCount(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error clearing cart:', error);
    }
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + (item.product.price * item.quantity), 0);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        addToCart,
        updateCartItem,
        removeFromCart,
        clearCart,
        getCartTotal,
        fetchCart
      }}
    >
      {children}
    </CartContext.Provider>
  );
};