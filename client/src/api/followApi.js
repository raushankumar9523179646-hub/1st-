import apiClient from './axios';

export const followUser = async (userId) => {
    // Our backend expects the `:userId` segment exactly as routed
    const response = await apiClient.post(`/follows/${userId}/follow`);
    return response.data;
};

export const unfollowUser = async (userId) => {
    const response = await apiClient.post(`/follows/${userId}/unfollow`);
    return response.data;
};

export const getFollowers = async (userId) => {
    const response = await apiClient.get(`/follows/${userId}/followers`);
    return response.data;
};

export const getFollowing = async (userId) => {
    const response = await apiClient.get(`/follows/${userId}/following`);
    return response.data;
};
