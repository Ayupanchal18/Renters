import { Router } from "express";
import { Conversation } from "../models/Conversation.js";
import { authenticateToken } from "../src/middleware/security.js";
import { z } from "zod";

const router = Router();
const createSchema = z.object({ participants: z.array(z.string()).min(1) });
const messageSchema = z.object({ text: z.string().min(1) });

router.use(authenticateToken);

// List conversations
router.get("/", async (req, res) => {
    try {
        const userId = req.user._id;
        const convs = await Conversation.find({ participants: userId })
            .populate("participants", "name avatar")
            .sort({ updatedAt: -1 })
            .lean();
        res.json(convs);
    } catch {
        res.status(503).json({ error: "Database connection failed" });
    }
});

// Create conversation
router.post("/", async (req, res) => {
    try {
        const userId = req.user._id.toString();
        const data = createSchema.parse(req.body);
        const participants = Array.from(new Set([userId, ...data.participants]));
        let conv = await Conversation.findOne({ participants: { $all: participants, $size: participants.length } });
        if (conv) return res.json(conv);

        conv = new Conversation({ participants, messages: [], unreadCount: new Map() });
        await conv.save();
        await conv.populate("participants", "name avatar");
        res.status(201).json(conv);
    } catch (err) {
        if (err instanceof z.ZodError) {
            return res.status(400).json({ error: "Validation failed", details: err.errors });
        }
        res.status(503).json({ error: "Database connection failed" });
    }
});

// Get conversation messages (participant only)
router.get("/:id", async (req, res) => {
    try {
        const conv = await Conversation.findOne({
            _id: req.params.id,
            participants: req.user._id,
        })
            .populate("participants", "name avatar")
            .populate("messages.sender", "name avatar");
        if (!conv) return res.status(404).json({ error: "Not found" });
        res.json(conv);
    } catch {
        res.status(503).json({ error: "Database connection failed" });
    }
});

// Send message (participant only)
router.post("/:id/messages", async (req, res) => {
    try {
        const userId = req.user._id;
        const data = messageSchema.parse(req.body);
        const conv = await Conversation.findOneAndUpdate(
            { _id: req.params.id, participants: userId },
            {
                $push: { messages: { sender: userId, text: data.text, read: false } },
                lastMessage: { sender: userId, text: data.text, read: false },
            },
            { new: true }
        );
        if (!conv) return res.status(404).json({ error: "Not found" });
        res.status(201).json(conv);
    } catch (err) {
        if (err instanceof z.ZodError) {
            return res.status(400).json({ error: "Validation failed", details: err.errors });
        }
        res.status(503).json({ error: "Database connection failed" });
    }
});

export default router;
