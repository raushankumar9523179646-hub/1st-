import apiClient from './axios';

export const getUserNotifications = async () => {
    const response = await apiClient.get('/notifications');
    return response.data;
};

export const getNotifications = getUserNotifications;

export const getUnreadNotificationCount = async () => {
    const response = await apiClient.get('/notifications/unread-count');
    return response.data;
};

export const markAsRead = async (notificationId) => {
    const response = await apiClient.put(`/notifications/${notificationId}/read`);
    return response.data;
};

export const markAllNotificationsAsRead = async () => {
    const response = await apiClient.put('/notifications/read-all');
    return response.data;
};

export const markNotificationAsRead = markAsRead;
