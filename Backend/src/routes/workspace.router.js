import express from "express"
import {
    acceptInvitation,
    getMembers,
    inviteMember,
    redirectToAcceptInvitation,
    removeMember,
    updateMemberRole
} from "../controllers/member.controller.js"
import {
    createWorkspace,
    deleteWorkspace,
    getWorkspaceById,
    getWorkspaces,
    updateWorkspace
} from "../controllers/workspace.controller.js"
import authMiddleware from "../middlewares/auth.middleware.js"
import workspaceMiddleware from "../middlewares/workspace.middleware.js"
import channel_router from "./channel.router.js"
import directMessage_router from "./directMessage.router.js"

const workspace_router = express.Router()

/* ==================== WORKSPACES ==================== */

workspace_router.post(
    "/",
    authMiddleware,
    createWorkspace
)

workspace_router.get(
    "/",
    authMiddleware,
    getWorkspaces
)

workspace_router.get(
    "/:workspace_id",
    authMiddleware,
    workspaceMiddleware([]),
    getWorkspaceById
)

workspace_router.put(
    "/:workspace_id",
    authMiddleware,
    workspaceMiddleware(["owner", "admin"]),
    updateWorkspace
)

workspace_router.delete(
    "/:workspace_id",
    authMiddleware,
    workspaceMiddleware(["owner"]),
    deleteWorkspace
)

/* ==================== MIEMBROS ==================== */

workspace_router.get(
    "/:workspace_id/members",
    authMiddleware,
    workspaceMiddleware([]),
    getMembers
)

workspace_router.post(
    "/:workspace_id/members/invite",
    authMiddleware,
    workspaceMiddleware(["owner", "admin"]),
    inviteMember
)

/*
Link del mail: el navegador lo abre con GET, pero este endpoint NO muta nada.
Solo redirige al frontend, que confirma la invitacion con el POST de abajo.
*/
workspace_router.get(
    "/:workspace_id/members/accept-invite/:invitation_token",
    redirectToAcceptInvitation
)

// Sin auth: el token de invitacion es la credencial
workspace_router.post(
    "/:workspace_id/members/accept-invite",
    acceptInvitation
)

workspace_router.put(
    "/:workspace_id/members/:member_id/role",
    authMiddleware,
    workspaceMiddleware(["owner", "admin"]),
    updateMemberRole
)

workspace_router.delete(
    "/:workspace_id/members/:member_id",
    authMiddleware,
    workspaceMiddleware(["owner", "admin"]),
    removeMember
)

/* ==================== CANALES Y MENSAJES ==================== */

// authMiddleware + workspaceMiddleware se aplican UNA SOLA VEZ aquí
// para todo el sub-router, evitando queries duplicadas a MongoDB
workspace_router.use(
    "/:workspace_id/channels",
    authMiddleware,
    workspaceMiddleware([]),
    channel_router
)

workspace_router.use(
    "/:workspace_id/direct-messages",
    authMiddleware,
    workspaceMiddleware([]),
    directMessage_router
)

export default workspace_router
