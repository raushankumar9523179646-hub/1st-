import apiClient from './axios';

export const createStory = async (storyData) => {
    const response = await apiClient.post('/stories', storyData);
    return response.data;
};

export const getActiveStories = async () => {
    const response = await apiClient.get('/stories/feed');
    return response.data;
};

export const getUserStories = async (userId) => {
    const response = await apiClient.get(`/stories/user/${userId}`);
    return response.data;
};

export const deleteStory = async (storyId) => {
    const response = await apiClient.delete(`/stories/${storyId}`);
    return response.data;
};

// alias — Profile.jsx imports this name
export const getStoriesByUser = getUserStories;
