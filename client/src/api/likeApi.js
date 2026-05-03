import apiClient from './axios';

export const toggleLike = async (targetId, targetType) => {
    const response = await apiClient.post('/likes/toggle', { targetId, targetType });
    return response.data;
};

export const getLikes = async (targetId, targetType) => {
    const params = new URLSearchParams({ targetId, targetType });
    const response = await apiClient.get(`/likes?${params.toString()}`);
    return response.data;
};
