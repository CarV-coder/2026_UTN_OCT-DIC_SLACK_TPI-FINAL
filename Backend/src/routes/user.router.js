import express from "express"
import {
    deactivateUser,
    getUserById,
    updateUser
} from "../controllers/user.controller.js"
import authMiddleware from "../middlewares/auth.middleware.js"
import ServerError from "../utils/error.util.js"

const user_router = express.Router()

/*
El listado (GET /api/users) y la búsqueda global de usuarios fueron eliminados
por privacidad. Dejamos /search respondiendo 404 para que no lo capture /:user_id.
*/

/**
 * @openapi
 * /api/users/search:
 *   get:
 *     tags: [Usuarios]
 *     summary: Búsqueda global de usuarios (deshabilitada)
 *     description: >
 *       Ruta eliminada por privacidad. Siempre responde 404 para que no sea capturada por /{user_id}.
 *       No requiere autenticación.
 *     security: []
 *     responses:
 *       '404':
 *         description: Ruta no encontrada (deshabilitada intencionalmente)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 404, message: "Ruta no encontrada" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
user_router.get(
    "/search",
    (request, response, next) => next(new ServerError("Ruta no encontrada", 404))
)

/**
 * @openapi
 * /api/users/{user_id}:
 *   get:
 *     tags: [Usuarios]
 *     summary: Obtener datos de un usuario (solo propio)
 *     description: Devuelve los datos públicos del usuario autenticado. No se puede consultar otro usuario.
 *     parameters:
 *       - in: path
 *         name: user_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del usuario (Mongo ObjectId). Debe coincidir con el del token.
 *     responses:
 *       '200':
 *         description: Detalles del usuario obtenidos exitosamente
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
 *                       required: [user]
 *                       properties:
 *                         user: { $ref: '#/components/schemas/UserPublic' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Detalles del usuario obtenidos exitosamente"
 *               data:
 *                 user:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e1
 *                   nombre: Ana Pérez
 *                   email: ana@example.com
 *                   activo: true
 *                   email_verificado: true
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *       '400':
 *         description: Id de usuario inválido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 400, message: "Id de usuario inválido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         description: El usuario autenticado intenta acceder a otro usuario
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 403, message: "No tienes permisos para acceder a este usuario" }
 *       '404':
 *         description: Usuario no encontrado o inactivo
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 404, message: "Usuario no encontrado" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
user_router.get(
    "/:user_id",
    authMiddleware,
    getUserById
)

/**
 * @openapi
 * /api/users/{user_id}:
 *   put:
 *     tags: [Usuarios]
 *     summary: Actualizar nombre de usuario (solo propio)
 *     description: Actualiza el nombre del usuario autenticado. Acepta nombre o el alias username.
 *     parameters:
 *       - in: path
 *         name: user_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del usuario (Mongo ObjectId). Debe coincidir con el del token.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               nombre:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 50
 *                 example: Ana García
 *               username:
 *                 type: string
 *                 description: Alias de nombre (se usa si nombre no está presente).
 *                 example: Ana García
 *             description: Se requiere nombre (o su alias username).
 *           example: { nombre: "Ana García" }
 *     responses:
 *       '200':
 *         description: Usuario actualizado exitosamente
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
 *                       required: [user]
 *                       properties:
 *                         user: { $ref: '#/components/schemas/UserPublic' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Usuario actualizado exitosamente"
 *               data:
 *                 user:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e1
 *                   nombre: Ana García
 *                   email: ana@example.com
 *                   activo: true
 *                   email_verificado: true
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *       '400':
 *         description: Id inválido, nombre faltante/inválido o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_id:
 *                 value: { ok: false, status: 400, message: "Id de usuario inválido" }
 *               name_required:
 *                 value: { ok: false, status: 400, message: "El nombre es requerido" }
 *               name_short:
 *                 value: { ok: false, status: 400, message: "El nombre debe tener al menos 2 caracteres" }
 *               name_long:
 *                 value: { ok: false, status: 400, message: "El nombre no puede superar los 50 caracteres" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         description: El usuario autenticado intenta modificar otro usuario
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 403, message: "No tienes permisos para acceder a este usuario" }
 *       '404':
 *         description: Usuario no encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 404, message: "Usuario no encontrado" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
user_router.put(
    "/:user_id",
    authMiddleware,
    updateUser
)

/**
 * @openapi
 * /api/users/{user_id}:
 *   delete:
 *     tags: [Usuarios]
 *     summary: Desactivar usuario (solo propio)
 *     description: Desactiva (soft delete) la cuenta del usuario autenticado e invalida sus tokens vigentes.
 *     parameters:
 *       - in: path
 *         name: user_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del usuario (Mongo ObjectId). Debe coincidir con el del token.
 *     responses:
 *       '200':
 *         description: Usuario desactivado exitosamente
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
 *                       required: [user]
 *                       properties:
 *                         user: { $ref: '#/components/schemas/UserPublic' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Usuario desactivado exitosamente"
 *               data:
 *                 user:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e1
 *                   nombre: Ana Pérez
 *                   email: ana@example.com
 *                   activo: false
 *                   email_verificado: true
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *       '400':
 *         description: Id de usuario inválido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 400, message: "Id de usuario inválido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         description: El usuario autenticado intenta desactivar otro usuario
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 403, message: "No tienes permisos para acceder a este usuario" }
 *       '404':
 *         description: Usuario no encontrado o ya desactivado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 404, message: "Usuario no encontrado" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
user_router.delete(
    "/:user_id",
    authMiddleware,
    deactivateUser
)

export default user_router
