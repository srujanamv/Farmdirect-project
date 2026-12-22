import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('farmdirect_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const currentPath = window.location.pathname;
      localStorage.removeItem('farmdirect_token');
      localStorage.removeItem('farmdirect_user');
      if (currentPath !== '/login' && currentPath !== '/register') {
        window.dispatchEvent(new CustomEvent('farmdirect:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data)
};

export const productAPI = {
  getStats: () => api.get('/products/stats'),
  getAll: (params) => api.get('/products', { params }),
  compare: (params) => api.get('/products/compare', { params }),
  getFarmerProfile: (farmerId) => api.get(`/products/farmer/${farmerId}`),
  getById: (id) => api.get(`/products/${id}`),
  addReview: (id, data) => api.post(`/products/${id}/reviews`, data)
};

export const farmerAPI = {
  getAnalytics: () => api.get('/farmer/analytics'),
  getMyProducts: () => api.get('/farmer/products'),
  createProduct: (data) => api.post('/farmer/products', data),
  updateProduct: (id, data) => api.put(`/farmer/products/${id}`, data),
  deleteProduct: (id) => api.delete(`/farmer/products/${id}`),
  getOrders: () => api.get('/farmer/orders'),
  updateOrderStatus: (id, data) => api.put(`/farmer/orders/${id}/status`, data)
};

export const cartAPI = {
  getCart: () => api.get('/cart'),
  addItem: (data) => api.post('/cart', data),
  updateItem: (itemId, data) => api.put(`/cart/${itemId}`, data),
  removeItem: (itemId) => api.delete(`/cart/${itemId}`)
};

export const orderAPI = {
  placeOrder: (data) => api.post('/orders', data),
  getMyOrders: () => api.get('/orders/my')
};

export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getFarmers: (status) => api.get('/admin/farmers', { params: status ? { status } : {} }),
  approveFarmer: (id) => api.put(`/admin/farmers/${id}/approve`),
  rejectFarmer: (id) => api.put(`/admin/farmers/${id}/reject`),
  getUsers: () => api.get('/admin/users'),
  updateUserStatus: (id, isActive) => api.put(`/admin/users/${id}/status`, { isActive }),
  getProducts: () => api.get('/admin/products'),
  updateProductAvailability: (id, isAvailable) =>
    api.put(`/admin/products/${id}/availability`, { isAvailable }),
  getOrders: () => api.get('/admin/orders')
};

export default api;
