const express = require("express");
const router = express.Router();

const Project = require("../models/Project");
const Task = require("../models/Task");
const Comment = require("../models/Comment");

const authMiddleware = require("../middleware/auth");

// CREATE PROJECT
router.post("/", authMiddleware, async (req, res) => {
    try {
        const project = await Project.create({
            name: req.body.name,
            description: req.body.description,
            owner: req.user.id,
            members: [req.user.id],
            deadline: req.body.deadline
        });

        res.status(201).json(project);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// GET ALL PROJECTS
router.get("/", authMiddleware, async (req, res) => {
    try {
        const projects = await Project.find({
            members: req.user.id
        }).populate("owner", "name email");

        res.json(projects);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// DELETE PROJECT
router.delete("/:projectId", authMiddleware, async (req, res) => {
    try {
        const project = await Project.findById(req.params.projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (project.owner.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Only the project owner can delete this project"
            });
        }

        const tasks = await Task.find({
            project: project._id
        }).select("_id");

        const taskIds = tasks.map(task => task._id);

        await Comment.deleteMany({
            task: { $in: taskIds }
        });

        await Task.deleteMany({
            project: project._id
        });

        await Project.findByIdAndDelete(project._id);

        res.json({
            message: "Project deleted successfully"
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;