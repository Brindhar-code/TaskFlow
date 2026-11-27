const express = require("express");
const Comment = require("../models/Comment");
const Task = require("../models/Task");
const Project = require("../models/Project");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

// ADD COMMENT
router.post("/:taskId", authMiddleware, async (req, res) => {
    try {
        const { text } = req.body;

        if (!text || !text.trim()) {
            return res.status(400).json({
                message: "Comment cannot be empty"
            });
        }

        const task = await Task.findById(req.params.taskId);

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        const project = await Project.findOne({
            _id: task.project,
            members: req.user.id
        });

        if (!project) {
            return res.status(403).json({
                message: "You are not a member of this project"
            });
        }

        const comment = await Comment.create({
            text,
            task: task._id,
            author: req.user.id
        });

        await comment.populate("author", "name email");

        res.status(201).json({
            message: "Comment added successfully",
            comment
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to add comment",
            error: error.message
        });
    }
});

// GET COMMENTS FOR A TASK
router.get("/:taskId", authMiddleware, async (req, res) => {
    try {
        const task = await Task.findById(req.params.taskId);

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        const project = await Project.findOne({
            _id: task.project,
            members: req.user.id
        });

        if (!project) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        const comments = await Comment.find({
            task: task._id
        })
            .populate("author", "name email")
            .sort({ createdAt: 1 });

        res.json(comments);
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch comments",
            error: error.message
        });
    }
});

module.exports = router;

router.delete("/:commentId", authMiddleware, async (req, res) => {
    try {
        const comment = await Comment.findById(req.params.commentId);

        if (!comment) {
            return res.status(404).json({
                message: "Comment not found"
            });
        }

        if (comment.author.toString() !== req.user.id) {
            return res.status(403).json({
                message: "You can only delete your own comments"
            });
        }

        await Comment.findByIdAndDelete(comment._id);

        res.json({
            message: "Comment deleted successfully"
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});