import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/axios';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { getErrorMessage } from '../utils/format';

const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const { notify } = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const fetchWishlist = useCallback(async () => {
    if (!user) {
      setProducts([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get('/wishlist');
      setProducts(data.wishlist.products || []);
    } catch (error) {
      console.error('Wishlist load failed:', getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) fetchWishlist();
  }, [authLoading, fetchWishlist]);

  const ids = useMemo(() => new Set(products.map((p) => p._id)), [products]);

  const isWishlisted = useCallback((productId) => ids.has(productId), [ids]);

  const toggle = useCallback(
    async (productId) => {
      if (!user) return null;
      setBusyId(productId);
      try {
        const { data } = await api.post(`/wishlist/${productId}`);
        setProducts(data.wishlist.products || []);
        notify(data.message, data.added ? 'success' : 'info');
        return data.added;
      } catch (error) {
        notify(getErrorMessage(error), 'error');
        return null;
      } finally {
        setBusyId(null);
      }
    },
    [user, notify]
  );

  const remove = useCallback(
    async (productId) => {
      setBusyId(productId);
      try {
        const { data } = await api.delete(`/wishlist/${productId}`);
        setProducts(data.wishlist.products || []);
        notify('Removed from wishlist', 'info');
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

  const value = useMemo(
    () => ({
      products,
      count: products.length,
      loading,
      busyId,
      isWishlisted,
      toggle,
      remove,
      refresh: fetchWishlist,
    }),
    [products, loading, busyId, isWishlisted, toggle, remove, fetchWishlist]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};

export const useWishlist = () => {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
};

export default WishlistContext;
