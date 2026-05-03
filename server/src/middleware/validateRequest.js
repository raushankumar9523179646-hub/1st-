/**
 * The purpose of this file is to mathematically lock down route inputs using Joi schemas.
 * If the strict frontend payload validation fails, the request is immediately rejected 
 * with a 400 error before it ever touches your secure controller logic!
 */
const validateRequest = (schema) => {
    return (req, res, next) => {
        // We validate the generic body parameters against the strict schema
        const { error } = schema.validate(req.body, { abortEarly: false });
        
        if (error) {
            const validationError = new Error(
                `Validation Error: ${error.details.map((detail) => detail.message).join(', ')}`
            );
            validationError.statusCode = 400;
            return next(validationError);
        }
        
        // If the payload successfully matches the mathematical constraints, proceed!
        return next();
    };
};

module.exports = validateRequest;
