import apiClient from './axios';

/**
 * The purpose of this file is to isolate Authentication API queries.
 * By decoupling the HTTP execution logic from the React UI components, 
 * our React code stays incredibly elegant and declarative.
 */

// @route: POST /api/auth/register
// @payload: { name, email, password }
export const registerUser = async (userData) => {
    const response = await apiClient.post('/auth/register', userData);
    // Return only the mathematically structured data payload out of the bloated HTTP response
    return response.data; 
};

// @route: POST /api/auth/login
// @payload: { email, password }
export const loginUser = async (credentials) => {
    const response = await apiClient.post('/auth/login', credentials);
    return response.data;
};

// @route: GET /api/auth/profile
// Note: You do NOT need to pass a token into this function. 
// Our global `axios.js` interceptor automatically detects it in localStorage and attaches it!
export const getUserProfile = async () => {
    const response = await apiClient.get('/auth/profile');
    return response.data;
};
