const authService = require('./auth.service');

const register = async (req, res, next) => {
    try {
        const userData = req.body;
        const newAuth = await authService.registerUser(userData);
        return res.status(201).json({ success: true, data: newAuth });
    } catch (error) {
        next(error);
    }
};

const login = async (req, res, next) => {
    try {
        const credentials = req.body;
        const { token, user } = await authService.loginUser(credentials);
        // Flatten the shape so the frontend AuthContext can read `response.token`
        // at the top level and treat `response.data` as the user object directly.
        return res.status(200).json({ success: true, token, data: user });
    } catch (error) {
        next(error);
    }
};

const getProfile = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const userProfile = await authService.getUserProfile(userId);
        return res.status(200).json({ success: true, data: userProfile });
    } catch (error) {
        next(error);
    }
};

module.exports = { register, login, getProfile };
