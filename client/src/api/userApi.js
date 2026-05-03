import apiClient from './axios';

export const getPublicUserProfile = async (userId) => {
    const response = await apiClient.get(`/users/${userId}`);
    return response.data;
};

export const searchUsers = async (query, limit = 15, excludeId = null) => {
    const response = await apiClient.get('/users/search', {
        params: { q: query, limit, ...(excludeId ? { excludeId } : {}) },
    });
    return response.data;
};

// GET /api/users/profile  — current logged-in user's profile
export const getCurrentUserProfile = async () => {
    const response = await apiClient.get('/users/profile');
    return response.data;
};

// PUT /api/users/profile  — update name / email
export const updateCurrentUserProfile = async (profileData) => {
    const response = await apiClient.put('/users/profile', profileData);
    return response.data;
};

// POST /api/users/profile/picture  — upload avatar via multipart
export const uploadProfilePicture = async (file) => {
    const formData = new FormData();
    formData.append('profilePicture', file);
    const response = await apiClient.post('/users/profile/picture', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
};
