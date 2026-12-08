
const express = require("express");
const router = express.Router();

const {
    getPublishedProjects,
    getAllProjects,
    createProject,
    updateProject,
    deleteProject
} = require("../controllers/projectController");

const { protect } = require("../middleware/authMiddleware");

// Public route: published projects only
router.get("/", getPublishedProjects);

// Protected admin routes
router.get("/admin", protect, getAllProjects);
router.post("/", protect, createProject);
router.put("/:id", protect, updateProject);
router.delete("/:id", protect, deleteProject);

module.exports = router;
