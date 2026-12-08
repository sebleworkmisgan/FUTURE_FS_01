
const Admin = require("../models/Admin");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Cookie configuration
const refreshCookieOptions = {
    httpOnly: true,//prevent frontend javascript from reading the refresh token
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000
};

// Generate a new access token
const generateAccessToken = (adminId) => {
    return jwt.sign(
        {
            id: adminId,
            tokenType: "access"
        },
        process.env.JWT_SECRET,
        { expiresIn: "15m" }
    );
};

// Generate a refresh token
const generateRefreshToken = (adminId) => {
    return jwt.sign(
        {
            id: adminId,
            tokenType: "refresh"
        },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: "7d" }
    );
};

// Admin login
const loginAdmin = async (req, res) => {
    try {
        const { identifier, password } = req.body;

        if (!identifier || !password) {
            return res.status(400).json({
                success: false,
                message: "Username/email and password are required."
            });
        }

        if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) {
            return res.status(500).json({
                success: false,
                message: "Authentication configuration is missing."
            });
        }

        const loginIdentifier = identifier.trim().toLowerCase();

        const admin = await Admin.findOne({
            $or: [
                { username: loginIdentifier },
                { email: loginIdentifier }
            ]
        });

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: "Invalid login credentials."
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            admin.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid login credentials."
            });
        }

        const accessToken = generateAccessToken(admin._id);
        const refreshToken = generateRefreshToken(admin._id);

        // Save refresh token in MongoDB
        admin.refreshToken = refreshToken;
        await admin.save();


        
        // Send refresh token as an HTTP-only cookie
        res.cookie(
            "adminRefreshToken",
            refreshToken,
            refreshCookieOptions
        );

        

        return res.status(200).json({
            success: true,
            message: "Admin login successful!",
            accessToken,
            admin: {
                id: admin._id,
                username: admin.username,
                email: admin.email
            }
        });

    } catch (error) {
        console.error("Admin login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Server error during admin login."
        });
    }
};

// Refresh and rotate tokens
const refreshAccessToken = async (req, res) => {
    try {
        // Read refresh token from HTTP-only cookie
        const refreshToken = req.cookies.adminRefreshToken;

        if (!refreshToken) {
            return res.status(401).json({
                success: false,
                message: "Refresh token is missing. Please log in again."
            });
        }

        const decoded = jwt.verify(
            refreshToken,
            process.env.JWT_REFRESH_SECRET
        );

        if (decoded.tokenType !== "refresh") {
            return res.status(401).json({
                success: false,
                message: "Invalid refresh token."
            });
        }

        // Generate replacement tokens
        const newAccessToken = generateAccessToken(decoded.id);
        const newRefreshToken = generateRefreshToken(decoded.id);

        // Replace old refresh token only if it is still current
        const admin = await Admin.findOneAndUpdate(
            {
                _id: decoded.id,
                refreshToken: refreshToken
            },
            {
                $set: {
                    refreshToken: newRefreshToken
                }
            },
            {
                returnDocument: "after"
            }
        );

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: "Refresh token is invalid or has already been used. Please log in again."
            });
        }

        // Replace the cookie with the new refresh token
        res.cookie(
            "adminRefreshToken",
            newRefreshToken,
            refreshCookieOptions
        );

        return res.status(200).json({
            success: true,
            message: "Access token refreshed successfully.",
            accessToken: newAccessToken
        });

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Refresh token is invalid or expired. Please log in again."
        });
    }
};

// Admin logout
const logoutAdmin = async (req, res) => {
    try {
        await Admin.findByIdAndUpdate(
            req.admin._id,
            {
                $set: {
                    refreshToken: null
                }
            }
        );

        // Clear the refresh-token cookie
        res.clearCookie(
            "adminRefreshToken",
            refreshCookieOptions
        );

        return res.status(200).json({
            success: true,
            message: "Admin logged out successfully."
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Server error during logout."
        });
    }
};

module.exports = {
    loginAdmin,
    refreshAccessToken,
    logoutAdmin
};
