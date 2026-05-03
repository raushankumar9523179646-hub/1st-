import axios from 'axios';

/**
 * The purpose of this file is to centralize your HTTP client configuration.
 * Rather than repeating rules manually on every single request across your app,
 * this acts as a master funnel.
 */

const apiClient = axios.create({
  // Because we mapped vite.config.js earlier, all '/api' calls get flawlessly proxied to port 5000!
  baseURL: '/api',
  headers: {
    Accept: 'application/json',
  },
});

// Automatically intercept every outgoing request
apiClient.interceptors.request.use(
  (config) => {
    // If the user has a JWT token mathematically saved in their browser, 
    // immediately retrieve it and stitch it directly into the Authorization header securely.
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
    }

    return Promise.reject(error);
  }
);

export default apiClient;
