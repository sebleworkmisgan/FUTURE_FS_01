
const express = require("express");
const router = express.Router();

const {
    createContact,
    getAllContacts,
    getContactById,
    markContactAsRead
} = require("../controllers/contactController");

const { protect } = require("../middleware/authMiddleware");

// Public route: Submit a contact message
router.post("/", createContact);

// Protected routes: Admin message management
router.get("/admin", protect, getAllContacts);

router.get("/admin/:id", protect, getContactById);

router.patch("/admin/:id/read", protect, markContactAsRead);

module.exports = router;
