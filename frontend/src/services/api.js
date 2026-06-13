import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({ baseURL: API_BASE });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

export const authService = {
  signup: (data) => api.post('/auth/signup', data),
  login:  (data) => api.post('/auth/login',  data),
  logout: ()     => api.post('/auth/logout'),
};

export const productService = {
  list:       (params) => api.get('/products',               { params }),
  detail:     (id)     => api.get(`/products/${id}`),
  similar:    (id, n)  => api.get(`/products/${id}/similar`, { params: { top_n: n } }),
  categories: ()       => api.get('/products/categories'),
};

export const recommendationService = {
  forMe:   (top_n)           => api.get('/recommendations/me',      { params: { top_n } }),
  popular: (top_n, category) => api.get('/recommendations/popular', { params: { top_n, category } }),
};

export const paymentService = {
  createOrder: (data) => api.post('/payments/orders', data),
  verify:      (data) => api.post('/payments/verify', data),
  history:     ()     => api.get('/payments/history'),
};

export const userService = {
  profile:           ()     => api.get('/users/me'),
  recordInteraction: (data) => api.post('/users/me/interactions', data),
  interactions:      ()     => api.get('/users/me/interactions'),
};
