
const express = require("express");
const router = express.Router();

const {
    loginAdmin,
    refreshAccessToken,
    logoutAdmin
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

// Allow requests only from the configured frontend
const verifyFrontendOrigin = (req, res, next) => {
    const frontendURL = process.env.FRONTEND_URL;
    const requestOrigin = req.get("Origin");

    if (!frontendURL || requestOrigin !== frontendURL) {
        return res.status(403).json({
            success: false,
            message: "Request from an unauthorized origin."
        });
    }

    next();
};

// Admin authentication routes
router.post("/login", verifyFrontendOrigin, loginAdmin);

router.post("/refresh", verifyFrontendOrigin, refreshAccessToken);

router.post("/logout", verifyFrontendOrigin, protect, logoutAdmin);

module.exports = router;
