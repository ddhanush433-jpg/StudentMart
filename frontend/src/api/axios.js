import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sm_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const token = localStorage.getItem('sm_token');

    // Let the app know a session has expired (ignore failed login attempts & initial check)
    if (
      status === 401 &&
      token &&
      !url.includes('/auth/login') &&
      !url.includes('/auth/register') &&
      !url.includes('/auth/me')
    ) {
      window.dispatchEvent(new Event('sm:unauthorized'));
    }

    return Promise.reject(error);
  }
);

export default api;
