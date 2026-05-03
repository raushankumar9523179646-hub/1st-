/**
 * The purpose of this file is to define the strict mathematical Joi schemas for the Authentication endpoints.
 */
const Joi = require('joi');

const registerSchema = Joi.object({
    name: Joi.string().min(2).max(50).required().messages({
        'string.empty': 'Name cannot be an empty field',
        'string.min': 'Name should have a minimum length of 2 characters'
    }),
    email: Joi.string().email().required().messages({
        'string.email': 'You must provide a valid formatted email address'
    }),
    password: Joi.string().min(6).max(128).required().messages({
        'string.min': 'Password must be extremely secure and at least 6 characters long'
    })
});

const loginSchema = Joi.object({
    email: Joi.string().email().required().messages({
        'string.email': 'Invalid email format'
    }),
    password: Joi.string().required().messages({
        'string.empty': 'Password must not be intentionally triggered as empty'
    })
});

module.exports = {
    registerSchema,
    loginSchema
};
