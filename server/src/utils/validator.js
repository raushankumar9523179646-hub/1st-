const isNonEmptyString = (value) =>
    typeof value === 'string' && value.trim().length > 0;

const isValidEmail = (email) => {
    if (!isNonEmptyString(email)) return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

const isStrongPassword = (password) => {
    if (!isNonEmptyString(password)) return false;
    return password.length >= 8;
};

const validateRequiredFields = (payload = {}, fields = []) => {
    const missingFields = fields.filter((field) => {
        const value = payload[field];
        return value === undefined || value === null || value === '';
    });

    return {
        isValid: missingFields.length === 0,
        missingFields,
    };
};

module.exports = {
    isNonEmptyString,
    isValidEmail,
    isStrongPassword,
    validateRequiredFields,
};
