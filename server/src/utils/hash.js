const bcrypt = require('bcryptjs');
const env = require('../config/env');

const SALT_ROUNDS = env.BCRYPT_SALT_ROUNDS;

const hashPassword = async (rawPassword) => {
    if (!rawPassword || typeof rawPassword !== 'string') {
        throw new Error('A valid password string is required for hashing');
    }

    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    return bcrypt.hash(rawPassword, salt);
};

const comparePasswords = async (enteredPassword, storedHashedPassword) => {
    if (!enteredPassword || !storedHashedPassword) {
        return false;
    }

    return bcrypt.compare(enteredPassword, storedHashedPassword);
};

module.exports = {
    hashPassword,
    comparePasswords
};
