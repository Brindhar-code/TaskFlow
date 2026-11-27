const express = require("express");
const Task = require("../models/Task");
const Project = require("../models/Project");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

// CREATE TASK
router.post("/", authMiddleware, async (req, res) => {
    try {
        const {
            title,
            description,
            project,
            assignedTo,
            priority,
            deadline
        } = req.body;

        if (!title || !project) {
            return res.status(400).json({
                message: "Task title and project are required"
            });
        }

        const projectExists = await Project.findOne({
            _id: project,
            members: req.user.id
        });

        if (!projectExists) {
            return res.status(404).json({
                message: "Project not found or access denied"
            });
        }

        if (assignedTo && !projectExists.members.some(
            member => member.toString() === assignedTo
        )) {
            return res.status(400).json({
                message: "Assignee must be a project member"
            });
        }

        const task = await Task.create({
            title,
            description,
            project,
            assignedTo: assignedTo || null,
            createdBy: req.user.id,
            priority,
            deadline
        });

        res.status(201).json({
            message: "Task created successfully",
            task
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to create task",
            error: error.message
        });
    }
});

// GET TASKS FOR A PROJECT
router.get("/project/:projectId", authMiddleware, async (req, res) => {
    try {
        const project = await Project.findOne({
            _id: req.params.projectId,
            members: req.user.id
        });

        if (!project) {
            return res.status(404).json({
                message: "Project not found or access denied"
            });
        }

        const tasks = await Task.find({
            project: project._id
        })
            .populate("assignedTo", "name email")
            .populate("createdBy", "name email");

        res.json(tasks);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch tasks",
            error: error.message
        });
    }
});

// UPDATE TASK STATUS
router.patch("/:taskId/status", authMiddleware, async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatuses = [
            "To Do",
            "In Progress",
            "Completed"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid task status"
            });
        }

        const task = await Task.findById(req.params.taskId)
            .populate("project");

        if (!task || !task.project.members.some(
            member => member.toString() === req.user.id
        )) {
            return res.status(404).json({
                message: "Task not found or access denied"
            });
        }

        task.status = status;
        await task.save();

        res.json({
            message: "Task status updated",
            task
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to update task",
            error: error.message
        });
    }
});

module.exports = router;