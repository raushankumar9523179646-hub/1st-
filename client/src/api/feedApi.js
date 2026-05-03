import apiClient from './axios';

export const getPersonalizedFeed = async (cursor = null, limit = 10) => {
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    if (limit) params.append('limit', limit);
    
    const response = await apiClient.get(`/feed?${params.toString()}`);
    return response.data;
};
