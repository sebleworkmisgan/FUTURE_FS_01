
const Project = require("../models/project");
const mongoose = require("mongoose");

// GET: Publicly available projects
const getPublishedProjects = async (req, res) => {
    try {
        const projects = await Project.find({
            isPublished: true
        }).sort({
            sortOrder: 1,
            createdAt: -1
        });

        res.status(200).json({
            success: true,
            projects
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve projects."
        });
    }
};

// GET: All projects for admin
const getAllProjects = async (req, res) => {
    try {
        const projects = await Project.find().sort({
            createdAt: -1
        });

        res.status(200).json({
            success: true,
            projects
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve admin projects."
        });
    }
};

// POST: Create a new project
const createProject = async (req, res) => {
    try {
        const {
            title,
            description,
            technologies,
            image,
            githubUrl,
            liveUrl,
            status,
            isPublished,
            sortOrder
        } = req.body;

        if (!title || !description) {
            return res.status(400).json({
                success: false,
                message: "Project title and description are required."
            });
        }

        const project = await Project.create({
            title,
            description,
            technologies,
            image,
            githubUrl,
            liveUrl,
            status,
            isPublished,
            sortOrder
        });

        res.status(201).json({
            success: true,
            message: "Project created successfully!",
            project
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// PUT: Update an existing project
const updateProject = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID."
            });
        }

        const allowedFields = [
            "title",
            "description",
            "technologies",
            "image",
            "githubUrl",
            "liveUrl",
            "status",
            "isPublished",
            "sortOrder"
        ];

        const updateData = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        });

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide at least one field to update."
            });
        }

        const project = await Project.findByIdAndUpdate(
            id,
            updateData,
            {
                new: true,
                runValidators: true
            }
        );

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Project updated successfully!",
            project
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// DELETE: Delete a project
const deleteProject = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID."
            });
        }

        const project = await Project.findByIdAndDelete(id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Project deleted successfully!"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to delete project."
        });
    }
};

module.exports = {
    getPublishedProjects,
    getAllProjects,
    createProject,
    updateProject,
    deleteProject
};
