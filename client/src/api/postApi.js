import apiClient from './axios';

export const createPost = async (postData) => {
    const response = await apiClient.post('/posts', postData);
    return response.data;
};

export const getPostById = async (postId) => {
    const response = await apiClient.get(`/posts/${postId}`);
    return response.data;
};

export const getPublicFeed = async (page = 1, limit = 10) => {
    const response = await apiClient.get(`/posts/feed?page=${page}&limit=${limit}`);
    return response.data;
};

export const getPostsByAuthor = async (userId, page = 1, limit = 10) => {
    const response = await apiClient.get(`/posts/by/${userId}`, {
        params: { page, limit },
    });
    return response.data;
};

export const updatePost = async (postId, updateData) => {
    const response = await apiClient.put(`/posts/${postId}`, updateData);
    return response.data;
};

export const deletePost = async (postId) => {
    const response = await apiClient.delete(`/posts/${postId}`);
    return response.data;
};
