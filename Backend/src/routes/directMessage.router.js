import express from "express"
import {
    deleteDirectMessage,
    getDirectMessages,
    sendDirectMessage,
    updateDirectMessage
} from "../controllers/message.controller.js"

const directMessage_router = express.Router({ mergeParams: true })

// authMiddleware + workspaceMiddleware ya corrieron en workspace_router
// antes de montar este sub-router

directMessage_router.get("/:receiver_member_id", getDirectMessages)
directMessage_router.post("/:receiver_member_id", sendDirectMessage)
directMessage_router.put("/:message_id", updateDirectMessage)
directMessage_router.delete("/:message_id", deleteDirectMessage)

export default directMessage_router
