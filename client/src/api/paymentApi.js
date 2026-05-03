import apiClient from './axios';

export const createPaymentIntent = async (amountData) => {
    const response = await apiClient.post('/payments/intent', amountData);
    return response.data;
};

export const getPaymentHistory = async () => {
    const response = await apiClient.get('/payments/history');
    return response.data;
};
