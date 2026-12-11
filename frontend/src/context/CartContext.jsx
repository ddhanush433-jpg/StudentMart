import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/axios';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { getErrorMessage } from '../utils/format';

const CartContext = createContext(null);

const EMPTY_CART = { items: [] };

export const CartProvider = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const { notify } = useToast();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const fetchCart = useCallback(async () => {
    if (!user) {
      setCart(EMPTY_CART);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get('/cart');
      setCart(data.cart);
    } catch (error) {
      // A failed cart load should never break the storefront
      console.error('Cart load failed:', getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) fetchCart();
  }, [authLoading, fetchCart]);

  const addItem = useCallback(
    async (productId, quantity = 1, { silent = false } = {}) => {
      if (!user) return false;
      setBusyId(productId);
      try {
        const { data } = await api.post('/cart', { productId, quantity });
        setCart(data.cart);
        if (!silent) notify(data.message || 'Added to cart');
        return true;
      } catch (error) {
        notify(getErrorMessage(error), 'error');
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [user, notify]
  );

  const updateItem = useCallback(
    async (productId, quantity) => {
      setBusyId(productId);
      try {
        const { data } = await api.put(`/cart/${productId}`, { quantity });
        setCart(data.cart);
        return true;
      } catch (error) {
        notify(getErrorMessage(error), 'error');
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [notify]
  );

  const removeItem = useCallback(
    async (productId) => {
      setBusyId(productId);
      try {
        const { data } = await api.delete(`/cart/${productId}`);
        setCart(data.cart);
        notify('Item removed from cart', 'info');
        return true;
      } catch (error) {
        notify(getErrorMessage(error), 'error');
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [notify]
  );

  const clearCart = useCallback(async () => {
    try {
      const { data } = await api.delete('/cart');
      setCart(data.cart);
      notify('Cart cleared', 'info');
      return true;
    } catch (error) {
      notify(getErrorMessage(error), 'error');
      return false;
    }
  }, [notify]);

  const items = cart.items || [];
  const count = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + (item.product?.price || 0) * item.quantity, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      count,
      subtotal,
      loading,
      busyId,
      addItem,
      updateItem,
      removeItem,
      clearCart,
      refresh: fetchCart,
    }),
    [items, count, subtotal, loading, busyId, addItem, updateItem, removeItem, clearCart, fetchCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
};

export default CartContext;
