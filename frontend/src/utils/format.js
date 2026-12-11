export const formatINR = (value) => {
  const number = Number(value) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: number % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(number);
};

export const discountPercent = (product) => {
  if (!product?.oldPrice || product.oldPrice <= product.price) return 0;
  return Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100);
};

export const formatDate = (date, options = {}) =>
  new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  });

export const formatDateTime = (date) =>
  new Date(date).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

export const shortId = (id = '') => {
  const str = String(id);
  return str.slice(-8).toUpperCase();
};

export const getErrorMessage = (error) =>
  error?.response?.data?.message || error?.message || 'Something went wrong. Please try again.';

export const statusTone = (status) =>
  ({
    Processing: 'warning',
    Shipped: 'info',
    Delivered: 'success',
    Cancelled: 'danger',
  })[status] || 'neutral';

export const orderStatusTone = statusTone;
