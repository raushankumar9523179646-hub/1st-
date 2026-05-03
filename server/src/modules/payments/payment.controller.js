const paymentService = require('./payment.service');

const createIntent = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const amountData = req.body; // Pass the entire body as the amountData object
        const data = await paymentService.createPaymentIntent(userId, amountData);
        return res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

const getHistory = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const history = await paymentService.getPaymentHistory(userId);
        return res.status(200).json({ success: true, data: history });
    } catch (error) {
        next(error);
    }
};

const webhookListener = async (req, res, next) => {
    try {
        const { transactionId, status } = req.body;
        const data = await paymentService.handleWebhook(transactionId, status);
        return res.status(200).json({ success: true, received: data });
    } catch (error) {
        next(error);
    }
};

module.exports = { createIntent, getHistory, webhookListener };
