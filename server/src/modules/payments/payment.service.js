/**
 * The purpose of this file is to handle the business logic for Payments.
 * It prepares data for payment processors (like Stripe) and updates database transaction statuses.
 */
const { query } = require('../../config/database');
// To use real payments later: const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const mapPaymentRow = (row) => {
    if (!row) return null;
    return {
        _id: row.id,
        userId: row.user_id,
        amount: Number(row.amount),
        currency: row.currency,
        status: row.status,
        transactionId: row.transaction_id,
        description: row.description,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
};

const createPaymentIntent = async (userId, amountData) => {
    // Validation
    const { amount, description, currency } = amountData;
    const numericAmount = Number(amount);
    
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        const error = new Error('Invalid payment amount');
        error.statusCode = 400;
        throw error;
    }

    // In a real scenario, you ping Stripe's servers right here to register the transaction
    // let paymentIntent = await stripe.paymentIntents.create({ amount, currency: 'usd' });

    // For scaffolding, we will simulate a successful intent generation
    const mockTransactionId = `pi_mock_${Date.now()}`;
    const mockClientSecret = `secret_mock_string_${Date.now()}`;
    const normalizedCurrency =
        typeof currency === 'string' && currency.trim() ? currency.trim().toLowerCase() : 'usd';

    // Database: Record the pending transaction so we maintain a persistent ledger
    const paymentResult = await query(
        `
            INSERT INTO payments (user_id, amount, currency, status, transaction_id, description)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING
                id,
                user_id,
                amount,
                currency,
                status,
                transaction_id,
                description,
                created_at,
                updated_at
        `,
        [
            userId,
            numericAmount.toFixed(2),
            normalizedCurrency,
            'pending',
            mockTransactionId,
            typeof description === 'string' ? description.trim() : '',
        ],
    );
    const payment = mapPaymentRow(paymentResult.rows[0]);

    return {
        paymentId: payment._id,
        // The Client Secret is handed to the frontend so it can render the credit card input form securely
        clientSecret: mockClientSecret 
    };
};

const handleWebhook = async (transactionId, webhookStatus) => {
    // When Stripe confirms the bank approved the charge, their servers secretly ping ours here
    const paymentResult = await query(
        `
            SELECT id, status
            FROM payments
            WHERE transaction_id = $1
            LIMIT 1
        `,
        [transactionId],
    );
    const payment = paymentResult.rows[0];
    if (!payment) {
        return false; // Unrecognized transaction
    }

    const normalizedStatus = String(webhookStatus || '').toLowerCase();
    const statusMap = {
        pending: 'pending',
        succeeded: 'completed',
        completed: 'completed',
        failed: 'failed',
        refunded: 'refunded',
    };
    const nextStatus = statusMap[normalizedStatus];
    if (!nextStatus) return false;

    // Synchronize our internal database status with the real-world banking status
    await query(
        `
            UPDATE payments
            SET status = $1, updated_at = now()
            WHERE id = $2
        `,
        [nextStatus, payment.id],
    );

    return true;
};

const getPaymentHistory = async (userId) => {
    const result = await query(
        `
            SELECT
                id,
                user_id,
                amount,
                currency,
                status,
                transaction_id,
                description,
                created_at,
                updated_at
            FROM payments
            WHERE user_id = $1
            ORDER BY created_at DESC
        `,
        [userId],
    );
    return result.rows.map(mapPaymentRow);
};

module.exports = {
    createPaymentIntent,
    handleWebhook,
    getPaymentHistory
};
