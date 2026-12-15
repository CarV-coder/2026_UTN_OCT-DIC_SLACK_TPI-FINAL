import express from "express"
import {
    createChannel,
    deleteChannel,
    getChannelById,
    getChannels,
    searchChannels,
    updateChannel
} from "../controllers/channel.controller.js"
import {
    createChannelMessage,
    deleteChannelMessage,
    getChannelMessages,
    updateChannelMessage
} from "../controllers/message.controller.js"
import ServerError from "../utils/error.util.js"
import upload from "../middlewares/upload.middleware.js"

const channel_router = express.Router({ mergeParams: true })

/*
Verifica el rol de la membresía ya cargada por workspaceMiddleware.
No hace queries a DB, solo lee request.membership que ya está en memoria.
*/
function requireRole(...roles) {
    return (request, response, next) => {
        if (!roles.includes(request.membership.rol)) {
            return next(new ServerError("No tienes permisos suficientes para hacer esta operacion", 403))
        }
        next()
    }
}

/* ==================== CANALES ==================== */

channel_router.post("/", requireRole("owner", "admin"), createChannel)
channel_router.get("/", getChannels)
channel_router.get("/search", searchChannels)
channel_router.get("/:channel_id", getChannelById)
channel_router.put("/:channel_id", requireRole("owner", "admin"), updateChannel)
channel_router.delete("/:channel_id", requireRole("owner", "admin"), deleteChannel)

/* ==================== MENSAJES DE CANAL ==================== */

channel_router.post("/:channel_id/messages", upload.array("files", 5), createChannelMessage)
channel_router.get("/:channel_id/messages", getChannelMessages)
channel_router.put("/:channel_id/messages/:message_id", updateChannelMessage)
channel_router.delete("/:channel_id/messages/:message_id", deleteChannelMessage)

export default channel_router
