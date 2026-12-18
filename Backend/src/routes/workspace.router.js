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

/**
 * @openapi
 * /api/workspaces:
 *   post:
 *     tags: [Workspaces]
 *     summary: Crear un espacio de trabajo
 *     description: >
 *       Crea un workspace y asigna al usuario autenticado como owner.
 *       También crea automáticamente los canales por defecto "Informal" y "Nuevo-canal".
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 30
 *                 example: Mi equipo
 *               description:
 *                 type: string
 *                 maxLength: 255
 *                 example: Workspace de desarrollo
 *           example: { name: "Mi equipo", description: "Workspace de desarrollo" }
 *     responses:
 *       '201':
 *         description: Workspace creado correctamente
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   required: [data]
 *                   properties:
 *                     data:
 *                       type: object
 *                       required: [workspace_created, owner_membership]
 *                       properties:
 *                         workspace_created: { $ref: '#/components/schemas/Workspace' }
 *                         owner_membership: { $ref: '#/components/schemas/MemberPopulated' }
 *             example:
 *               ok: true
 *               status: 201
 *               message: "Workspace creado correctamente"
 *               data:
 *                 workspace_created:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e2
 *                   nombre: Mi equipo
 *                   description: Workspace de desarrollo
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                 owner_membership:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e3
 *                   fk_id_usuario:
 *                     _id: 64a1b2c3d4e5f6a7b8c9d0e1
 *                     nombre: Ana Pérez
 *                     email: ana@example.com
 *                     fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                   fk_id_espacio_trabajo: 64a1b2c3d4e5f6a7b8c9d0e2
 *                   rol: owner
 *                   activo: true
 *                   invitacion_aceptada: true
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *       '400':
 *         description: Nombre/descripción inválidos o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               name_required:
 *                 value: { ok: false, status: 400, message: "El nombre del workspace es requerido" }
 *               name_long:
 *                 value: { ok: false, status: 400, message: "El nombre del workspace no puede superar los 30 caracteres" }
 *               description_type:
 *                 value: { ok: false, status: 400, message: "La descripción debe ser un texto" }
 *               description_long:
 *                 value: { ok: false, status: 400, message: "La descripción no puede superar los 255 caracteres" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
workspace_router.post(
    "/",
    authMiddleware,
    createWorkspace
)

/**
 * @openapi
 * /api/workspaces:
 *   get:
 *     tags: [Workspaces]
 *     summary: Listar espacios de trabajo del usuario
 *     description: Devuelve los workspaces donde el usuario es miembro activo y aceptó la invitación.
 *     responses:
 *       '200':
 *         description: Workspaces obtenidos
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   required: [data]
 *                   properties:
 *                     data:
 *                       type: object
 *                       required: [workspaces]
 *                       properties:
 *                         workspaces:
 *                           type: array
 *                           items: { $ref: '#/components/schemas/WorkspaceSummary' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Workspaces obtenidos"
 *               data:
 *                 workspaces:
 *                   - member_id: 64a1b2c3d4e5f6a7b8c9d0e3
 *                     member_rol: owner
 *                     workspace_id: 64a1b2c3d4e5f6a7b8c9d0e2
 *                     workspace_nombre: Mi equipo
 *                     workspace_description: Workspace de desarrollo
 *                     workspace_fecha_creacion: "2026-01-15T10:30:00.000Z"
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
workspace_router.get(
    "/",
    authMiddleware,
    getWorkspaces
)

/**
 * @openapi
 * /api/workspaces/{workspace_id}:
 *   get:
 *     tags: [Workspaces]
 *     summary: Obtener un espacio de trabajo por ID
 *     description: Requiere ser miembro activo del workspace con invitación aceptada (cualquier rol).
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *     responses:
 *       '200':
 *         description: Workspace obtenido correctamente
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   required: [data]
 *                   properties:
 *                     data:
 *                       type: object
 *                       required: [workspace_selected]
 *                       properties:
 *                         workspace_selected: { $ref: '#/components/schemas/Workspace' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Workspace obtenido correctamente"
 *               data:
 *                 workspace_selected:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e2
 *                   nombre: Mi equipo
 *                   description: Workspace de desarrollo
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *       '400':
 *         description: Workspace id inválido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 400, message: "Workspace id inválido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         $ref: '#/components/responses/ForbiddenWorkspace'
 *       '404':
 *         $ref: '#/components/responses/WorkspaceNotFound'
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
workspace_router.get(
    "/:workspace_id",
    authMiddleware,
    workspaceMiddleware([]),
    getWorkspaceById
)

/**
 * @openapi
 * /api/workspaces/{workspace_id}:
 *   put:
 *     tags: [Workspaces]
 *     summary: Actualizar un espacio de trabajo
 *     description: Actualiza nombre y/o descripción. Requiere rol owner o admin en el workspace.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             description: Enviar al menos name o description.
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 30
 *                 example: Mi equipo actualizado
 *               description:
 *                 type: string
 *                 maxLength: 255
 *                 example: Nueva descripción
 *           example: { name: "Mi equipo actualizado", description: "Nueva descripción" }
 *     responses:
 *       '200':
 *         description: Workspace actualizado correctamente
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   required: [data]
 *                   properties:
 *                     data:
 *                       type: object
 *                       required: [workspace_updated]
 *                       properties:
 *                         workspace_updated: { $ref: '#/components/schemas/Workspace' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Workspace actualizado correctamente"
 *               data:
 *                 workspace_updated:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e2
 *                   nombre: Mi equipo actualizado
 *                   description: Nueva descripción
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *       '400':
 *         description: Workspace id inválido, campos inválidos, sin cambios o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_id:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
 *               name_required:
 *                 value: { ok: false, status: 400, message: "El nombre del workspace es requerido" }
 *               name_long:
 *                 value: { ok: false, status: 400, message: "El nombre del workspace no puede superar los 30 caracteres" }
 *               description_type:
 *                 value: { ok: false, status: 400, message: "La descripción debe ser un texto" }
 *               description_long:
 *                 value: { ok: false, status: 400, message: "La descripción no puede superar los 255 caracteres" }
 *               empty_update:
 *                 value: { ok: false, status: 400, message: "Debes enviar al menos el nombre o la descripción para actualizar" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         $ref: '#/components/responses/ForbiddenRole'
 *       '404':
 *         $ref: '#/components/responses/WorkspaceNotFound'
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
workspace_router.put(
    "/:workspace_id",
    authMiddleware,
    workspaceMiddleware(["owner", "admin"]),
    updateWorkspace
)

/**
 * @openapi
 * /api/workspaces/{workspace_id}:
 *   delete:
 *     tags: [Workspaces]
 *     summary: Eliminar un espacio de trabajo
 *     description: >
 *       Elimina el workspace junto con sus canales, miembros, mensajes y adjuntos en Cloudinary.
 *       Requiere rol owner.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *     responses:
 *       '200':
 *         description: Workspace eliminado correctamente
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   required: [data]
 *                   properties:
 *                     data:
 *                       type: object
 *                       required: [workspace_deleted]
 *                       properties:
 *                         workspace_deleted: { $ref: '#/components/schemas/Workspace' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Workspace eliminado correctamente"
 *               data:
 *                 workspace_deleted:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e2
 *                   nombre: Mi equipo
 *                   description: Workspace de desarrollo
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *       '400':
 *         description: Workspace id inválido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 400, message: "Workspace id inválido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         $ref: '#/components/responses/ForbiddenRole'
 *       '404':
 *         $ref: '#/components/responses/WorkspaceNotFound'
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
workspace_router.delete(
    "/:workspace_id",
    authMiddleware,
    workspaceMiddleware(["owner"]),
    deleteWorkspace
)

/* ==================== MIEMBROS ==================== */

/**
 * @openapi
 * /api/workspaces/{workspace_id}/members:
 *   get:
 *     tags: [Miembros]
 *     summary: Listar miembros de un workspace
 *     description: Devuelve todos los miembros activos del workspace con sus datos de usuario poblados.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *     responses:
 *       '200':
 *         description: Miembros del workspace obtenidos correctamente
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   required: [data]
 *                   properties:
 *                     data:
 *                       type: object
 *                       required: [members]
 *                       properties:
 *                         members:
 *                           type: array
 *                           items: { $ref: '#/components/schemas/MemberPopulated' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Miembros del workspace obtenidos correctamente"
 *               data:
 *                 members:
 *                   - _id: 64a1b2c3d4e5f6a7b8c9d0e3
 *                     fk_id_usuario:
 *                       _id: 64a1b2c3d4e5f6a7b8c9d0e1
 *                       nombre: Ana Pérez
 *                       email: ana@example.com
 *                       fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                     fk_id_espacio_trabajo: 64a1b2c3d4e5f6a7b8c9d0e2
 *                     rol: owner
 *                     activo: true
 *                     invitacion_aceptada: true
 *                     fecha_creacion: "2026-01-15T10:30:00.000Z"
 *       '400':
 *         description: Workspace id inválido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 400, message: "Workspace id inválido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         $ref: '#/components/responses/ForbiddenWorkspace'
 *       '404':
 *         $ref: '#/components/responses/WorkspaceNotFound'
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
workspace_router.get(
    "/:workspace_id/members",
    authMiddleware,
    workspaceMiddleware([]),
    getMembers
)

/**
 * @openapi
 * /api/workspaces/{workspace_id}/members/invite:
 *   post:
 *     tags: [Miembros]
 *     summary: Invitar a un miembro al workspace
 *     description: >
 *       Envía una invitación por email. Requiere rol owner o admin.
 *       El usuario invitado debe existir, estar activo y tener el email verificado.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: invitado@example.com
 *               role:
 *                 type: string
 *                 enum: [admin, user]
 *                 default: user
 *                 example: user
 *           example: { email: "invitado@example.com", role: "user" }
 *     responses:
 *       '201':
 *         description: Invitación enviada correctamente
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   required: [data]
 *                   properties:
 *                     data:
 *                       type: object
 *                       required: [membership, invitation_sent]
 *                       properties:
 *                         membership: { $ref: '#/components/schemas/MemberPopulated' }
 *                         invitation_sent: { type: boolean, example: true }
 *             example:
 *               ok: true
 *               status: 201
 *               message: "Invitación enviada correctamente"
 *               data:
 *                 membership:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e5
 *                   fk_id_usuario:
 *                     _id: 64a1b2c3d4e5f6a7b8c9d0e8
 *                     nombre: Luis Gómez
 *                     email: invitado@example.com
 *                     fecha_creacion: "2026-01-16T09:00:00.000Z"
 *                   fk_id_espacio_trabajo: 64a1b2c3d4e5f6a7b8c9d0e2
 *                   rol: user
 *                   activo: true
 *                   invitacion_aceptada: false
 *                   fecha_creacion: "2026-01-16T10:00:00.000Z"
 *                 invitation_sent: true
 *       '400':
 *         description: Datos inválidos, usuario no verificado, membresía existente o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
 *               email_required:
 *                 value: { ok: false, status: 400, message: "El correo electrónico es requerido" }
 *               invalid_email:
 *                 value: { ok: false, status: 400, message: "El correo electrónico no es válido" }
 *               invalid_role:
 *                 value: { ok: false, status: 400, message: "El rol debe ser 'admin' o 'user'" }
 *               not_verified:
 *                 value: { ok: false, status: 400, message: "El usuario aún no verificó su correo electrónico" }
 *               already_member:
 *                 value: { ok: false, status: 400, message: "El usuario ya tiene una membresía o invitación pendiente en este workspace" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         $ref: '#/components/responses/ForbiddenRole'
 *       '404':
 *         description: Workspace no encontrado o usuario invitado inexistente/inactivo
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               workspace_not_found:
 *                 value: { ok: false, status: 404, message: "Workspace no encontrado" }
 *               user_not_found:
 *                 value: { ok: false, status: 404, message: "Usuario no encontrado" }
 *       '409':
 *         $ref: '#/components/responses/Conflict'
 *       '500':
 *         description: No se pudo enviar la invitación, configuración faltante o error inesperado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               email_error:
 *                 value: { ok: false, status: 500, message: "No se pudo enviar la invitación, intenta nuevamente" }
 *               missing_urls:
 *                 value: { ok: false, status: 500, message: "Falta configurar URL_BACKEND o URL_FRONTEND para armar el enlace de invitación" }
 *               internal:
 *                 value: { ok: false, status: 500, message: "Error interno del servidor" }
 */
workspace_router.post(
    "/:workspace_id/members/invite",
    authMiddleware,
    workspaceMiddleware(["owner", "admin"]),
    inviteMember
)

/**
 * @openapi
 * /api/workspaces/{workspace_id}/members/accept-invite/{invitation_token}:
 *   get:
 *     tags: [Miembros]
 *     summary: Página de confirmación de invitación (link del mail)
 *     description: >
 *       Muestra un formulario HTML para confirmar la invitación. No muta nada ni valida el token.
 *       El POST a .../accept-invite consume el token.
 *     security: []
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *       - in: path
 *         name: invitation_token
 *         required: true
 *         schema: { type: string }
 *         description: Token de invitación recibido por correo.
 *     responses:
 *       '200':
 *         description: Página HTML de confirmación de invitación
 *         content:
 *           text/html:
 *             schema: { type: string }
 *             example: "<html>...</html>"
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
// Link del mail: el navegador lo abre con GET, pero este endpoint NO muta nada.
workspace_router.get(
    "/:workspace_id/members/accept-invite/:invitation_token",
    redirectToAcceptInvitation
)

/**
 * @openapi
 * /api/workspaces/{workspace_id}/members/accept-invite:
 *   post:
 *     tags: [Miembros]
 *     summary: Aceptar invitación (consume el token)
 *     description: >
 *       Valida el token de invitación y acepta la membresía.
 *       Acepta JSON (respuesta JSON) o form-urlencoded (respuesta HTML del formulario del mail).
 *       No requiere autenticación: el token es la credencial.
 *     security: []
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             description: Se requiere invitation_token o su alias token.
 *             anyOf:
 *               - required: [invitation_token]
 *               - required: [token]
 *             properties:
 *               invitation_token:
 *                 type: string
 *                 example: tok_jwt_invite...
 *               token:
 *                 type: string
 *                 description: Alias de invitation_token.
 *                 example: tok_jwt_invite...
 *           example: { invitation_token: "tok_jwt_invite..." }
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             description: Se requiere invitation_token o su alias token.
 *             anyOf:
 *               - required: [invitation_token]
 *               - required: [token]
 *             properties:
 *               invitation_token:
 *                 type: string
 *                 example: tok_jwt_invite...
 *               token:
 *                 type: string
 *                 description: Alias de invitation_token.
 *                 example: tok_jwt_invite...
 *     responses:
 *       '200':
 *         description: Invitación aceptada (JSON con Content-Type JSON, HTML con form-urlencoded)
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   required: [data]
 *                   properties:
 *                     data:
 *                       type: object
 *                       required: [membership]
 *                       properties:
 *                         membership: { $ref: '#/components/schemas/MemberRaw' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Invitación aceptada correctamente"
 *               data:
 *                 membership:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e5
 *                   fk_id_usuario: 64a1b2c3d4e5f6a7b8c9d0e8
 *                   fk_id_espacio_trabajo: 64a1b2c3d4e5f6a7b8c9d0e2
 *                   rol: user
 *                   activo: true
 *                   invitacion_aceptada: true
 *                   fecha_creacion: "2026-01-16T10:00:00.000Z"
 *           text/html:
 *             schema: { type: string }
 *             example: "<html>¡Invitación aceptada!</html>"
 *       '400':
 *         description: Workspace/token inválidos, invitación expirada o ya aceptada; HTML si es form-urlencoded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Id de workspace inválido" }
 *               token_required:
 *                 value: { ok: false, status: 400, message: "Token de invitación requerido" }
 *               token_expired:
 *                 value: { ok: false, status: 400, message: "La invitación expiró" }
 *               token_invalid:
 *                 value: { ok: false, status: 400, message: "Token de invitación inválido" }
 *               already_accepted:
 *                 value: { ok: false, status: 400, message: "La invitación ya fue aceptada" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *           text/html:
 *             schema: { type: string }
 *             example: "<html>No se pudo aceptar la invitación</html>"
 *       '403':
 *         description: Usuario no encontrado o desactivado; HTML si es form-urlencoded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 403, message: "Usuario no encontrado o desactivado" }
 *           text/html:
 *             schema: { type: string }
 *             example: "<html>No se pudo aceptar la invitación</html>"
 *       '404':
 *         description: Membresía inexistente/inactiva o de otro workspace; HTML si es form-urlencoded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 404, message: "Miembro no encontrado en este workspace" }
 *           text/html:
 *             schema: { type: string }
 *             example: "<html>No se pudo aceptar la invitación</html>"
 *       '500':
 *         description: Error inesperado del servidor; HTML si es form-urlencoded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 500, message: "Error interno del servidor" }
 *           text/html:
 *             schema: { type: string }
 *             example: "<html>No se pudo completar la acción</html>"
 */
// Sin auth: el token de invitacion es la credencial
workspace_router.post(
    "/:workspace_id/members/accept-invite",
    acceptInvitation
)

/**
 * @openapi
 * /api/workspaces/{workspace_id}/members/{member_id}/role:
 *   put:
 *     tags: [Miembros]
 *     summary: Actualizar el rol de un miembro
 *     description: >
 *       Cambia el rol (admin/user) de un miembro. Requiere rol owner o admin.
 *       No se puede modificar el rol del owner ni el propio rol; un admin no puede modificar a otro admin.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *       - in: path
 *         name: member_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador de la membresía (Mongo ObjectId).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               role:
 *                 type: string
 *                 enum: [admin, user]
 *                 example: admin
 *               rol:
 *                 type: string
 *                 enum: [admin, user]
 *                 description: Alias de role (compatibilidad).
 *                 example: admin
 *             description: Se requiere role (o su alias rol).
 *           example: { role: "admin" }
 *     responses:
 *       '200':
 *         description: Rol de miembro actualizado correctamente
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   required: [data]
 *                   properties:
 *                     data:
 *                       type: object
 *                       required: [member_updated]
 *                       properties:
 *                         member_updated: { $ref: '#/components/schemas/MemberPopulated' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Rol de miembro actualizado correctamente"
 *               data:
 *                 member_updated:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e5
 *                   fk_id_usuario:
 *                     _id: 64a1b2c3d4e5f6a7b8c9d0e8
 *                     nombre: Luis Gómez
 *                     email: invitado@example.com
 *                     fecha_creacion: "2026-01-16T09:00:00.000Z"
 *                   fk_id_espacio_trabajo: 64a1b2c3d4e5f6a7b8c9d0e2
 *                   rol: admin
 *                   activo: true
 *                   invitacion_aceptada: true
 *                   fecha_creacion: "2026-01-16T10:00:00.000Z"
 *       '400':
 *         description: Workspace/miembro inválidos, rol faltante/inválido o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
 *               invalid_member:
 *                 value: { ok: false, status: 400, message: "Id de miembro inválido" }
 *               role_required:
 *                 value: { ok: false, status: 400, message: "El rol es requerido" }
 *               invalid_role:
 *                 value: { ok: false, status: 400, message: "El rol debe ser 'admin' o 'user'" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         description: Sin permisos de workspace/rol o reglas especiales sobre el miembro objetivo
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               not_member:
 *                 value: { ok: false, status: 403, message: "No eres miembro de este workspace" }
 *               inactive_membership:
 *                 value: { ok: false, status: 403, message: "Tu membresía en este workspace ha sido desactivada" }
 *               pending_invitation:
 *                 value: { ok: false, status: 403, message: "Debes aceptar la invitación para acceder a este workspace" }
 *               forbidden_role:
 *                 value: { ok: false, status: 403, message: "No tienes permisos suficientes para hacer esta operación" }
 *               self_role:
 *                 value: { ok: false, status: 403, message: "No puedes modificar tu propio rol" }
 *               owner_role:
 *                 value: { ok: false, status: 403, message: "No se puede modificar el rol del propietario del workspace" }
 *               admin_role:
 *                 value: { ok: false, status: 403, message: "Solo el propietario puede modificar el rol de un administrador" }
 *       '404':
 *         description: Workspace o miembro no encontrado en el workspace
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               workspace_not_found:
 *                 value: { ok: false, status: 404, message: "Workspace no encontrado" }
 *               member_not_found:
 *                 value: { ok: false, status: 404, message: "Miembro no encontrado en este workspace" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
workspace_router.put(
    "/:workspace_id/members/:member_id/role",
    authMiddleware,
    workspaceMiddleware(["owner", "admin"]),
    updateMemberRole
)

/**
 * @openapi
 * /api/workspaces/{workspace_id}/members/{member_id}:
 *   delete:
 *     tags: [Miembros]
 *     summary: Eliminar un miembro del workspace
 *     description: >
 *       Elimina (soft delete) la membresía de un usuario. Requiere rol owner o admin.
 *       No se puede eliminar al owner ni a uno mismo; un admin no puede eliminar a otro admin.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *       - in: path
 *         name: member_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador de la membresía (Mongo ObjectId).
 *     responses:
 *       '200':
 *         description: Miembro eliminado correctamente
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   required: [data]
 *                   properties:
 *                     data:
 *                       type: object
 *                       required: [member_deleted]
 *                       properties:
 *                         member_deleted: { $ref: '#/components/schemas/MemberRaw' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Miembro eliminado correctamente"
 *               data:
 *                 member_deleted:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e5
 *                   fk_id_usuario: 64a1b2c3d4e5f6a7b8c9d0e8
 *                   fk_id_espacio_trabajo: 64a1b2c3d4e5f6a7b8c9d0e2
 *                   rol: user
 *                   activo: false
 *                   invitacion_aceptada: true
 *                   fecha_creacion: "2026-01-16T10:00:00.000Z"
 *       '400':
 *         description: Workspace o miembro con id inválido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
 *               invalid_member:
 *                 value: { ok: false, status: 400, message: "Id de miembro inválido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         description: Sin permisos de workspace/rol o reglas especiales sobre el miembro objetivo
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               not_member:
 *                 value: { ok: false, status: 403, message: "No eres miembro de este workspace" }
 *               inactive_membership:
 *                 value: { ok: false, status: 403, message: "Tu membresía en este workspace ha sido desactivada" }
 *               pending_invitation:
 *                 value: { ok: false, status: 403, message: "Debes aceptar la invitación para acceder a este workspace" }
 *               forbidden_role:
 *                 value: { ok: false, status: 403, message: "No tienes permisos suficientes para hacer esta operación" }
 *               self_delete:
 *                 value: { ok: false, status: 403, message: "No puedes eliminarte a ti mismo del workspace" }
 *               owner_delete:
 *                 value: { ok: false, status: 403, message: "No se puede eliminar al propietario del workspace" }
 *               admin_delete:
 *                 value: { ok: false, status: 403, message: "Solo el propietario puede eliminar a un administrador" }
 *       '404':
 *         description: Workspace o miembro no encontrado en el workspace
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               workspace_not_found:
 *                 value: { ok: false, status: 404, message: "Workspace no encontrado" }
 *               member_not_found:
 *                 value: { ok: false, status: 404, message: "Miembro no encontrado en este workspace" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
workspace_router.delete(
    "/:workspace_id/members/:member_id",
    authMiddleware,
    workspaceMiddleware(["owner", "admin"]),
    removeMember
)

/* ==================== CANALES Y MENSAJES ==================== */

/*
authMiddleware + workspaceMiddleware se aplican UNA SOLA VEZ aquí
para todo el sub-router, evitando queries duplicadas a MongoDB
*/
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
