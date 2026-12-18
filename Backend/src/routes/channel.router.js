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
import upload from "../middlewares/upload.middleware.js"
import { requireRole } from "../middlewares/role.middleware.js"

const channel_router = express.Router({ mergeParams: true })

/* ==================== CANALES ==================== */

/**
 * @openapi
 * /api/workspaces/{workspace_id}/channels:
 *   post:
 *     tags: [Canales]
 *     summary: Crear un canal
 *     description: >
 *       Crea un canal en el workspace. Requiere rol owner o admin.
 *       El nombre debe ser único dentro del workspace (comparación case-insensitive).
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
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 30
 *                 example: general
 *               description:
 *                 type: string
 *                 maxLength: 500
 *                 example: Canal de anuncios
 *           example: { name: "general", description: "Canal de anuncios" }
 *     responses:
 *       '201':
 *         description: Canal creado correctamente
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
 *                       required: [channel]
 *                       properties:
 *                         channel: { $ref: '#/components/schemas/Channel' }
 *             example:
 *               ok: true
 *               status: 201
 *               message: "Canal creado correctamente"
 *               data:
 *                 channel:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e4
 *                   name: general
 *                   description: Canal de anuncios
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                   fk_id_espacio_trabajo: 64a1b2c3d4e5f6a7b8c9d0e2
 *       '400':
 *         description: Datos inválidos, canal duplicado o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
 *               name_required:
 *                 value: { ok: false, status: 400, message: "El nombre del canal es requerido" }
 *               name_long:
 *                 value: { ok: false, status: 400, message: "El nombre del canal no puede superar los 30 caracteres" }
 *               description_type:
 *                 value: { ok: false, status: 400, message: "La descripción debe ser un texto" }
 *               description_long:
 *                 value: { ok: false, status: 400, message: "La descripción no puede superar los 500 caracteres" }
 *               duplicated:
 *                 value: { ok: false, status: 400, message: "Ya existe un canal con ese nombre en el workspace" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         $ref: '#/components/responses/ForbiddenRole'
 *       '404':
 *         $ref: '#/components/responses/WorkspaceNotFound'
 *       '409':
 *         $ref: '#/components/responses/Conflict'
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
channel_router.post("/", requireRole("owner", "admin"), createChannel)

/**
 * @openapi
 * /api/workspaces/{workspace_id}/channels:
 *   get:
 *     tags: [Canales]
 *     summary: Listar canales de un workspace
 *     description: Devuelve todos los canales del workspace. Requiere ser miembro activo.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *     responses:
 *       '200':
 *         description: Canales obtenidos correctamente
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
 *                       required: [channels]
 *                       properties:
 *                         channels:
 *                           type: array
 *                           items: { $ref: '#/components/schemas/Channel' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Canales obtenidos correctamente"
 *               data:
 *                 channels:
 *                   - _id: 64a1b2c3d4e5f6a7b8c9d0e4
 *                     name: general
 *                     description: Canal de anuncios
 *                     fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                     fk_id_espacio_trabajo: 64a1b2c3d4e5f6a7b8c9d0e2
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
channel_router.get("/", getChannels)

/**
 * @openapi
 * /api/workspaces/{workspace_id}/channels/search:
 *   get:
 *     tags: [Canales]
 *     summary: Buscar canales por nombre
 *     description: Búsqueda case-insensitive por término dentro del workspace. Devuelve como máximo 5 resultados.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *       - in: query
 *         name: term
 *         required: false
 *         schema: { type: string }
 *         description: Término de búsqueda (alias principal). Se requiere term o q.
 *         example: general
 *       - in: query
 *         name: q
 *         required: false
 *         schema: { type: string }
 *         description: Término de búsqueda (alias alternativo).
 *         example: general
 *     responses:
 *       '200':
 *         description: Búsqueda de canales completada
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
 *                       required: [channels]
 *                       properties:
 *                         channels:
 *                           type: array
 *                           maxItems: 5
 *                           items: { $ref: '#/components/schemas/Channel' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Búsqueda de canales completada"
 *               data:
 *                 channels:
 *                   - _id: 64a1b2c3d4e5f6a7b8c9d0e4
 *                     name: general
 *                     description: Canal de anuncios
 *                     fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                     fk_id_espacio_trabajo: 64a1b2c3d4e5f6a7b8c9d0e2
 *       '400':
 *         description: Workspace id inválido o término de búsqueda faltante
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
 *               term_required:
 *                 value: { ok: false, status: 400, message: "El término de búsqueda es requerido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         $ref: '#/components/responses/ForbiddenWorkspace'
 *       '404':
 *         $ref: '#/components/responses/WorkspaceNotFound'
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
channel_router.get("/search", searchChannels)

/**
 * @openapi
 * /api/workspaces/{workspace_id}/channels/{channel_id}:
 *   get:
 *     tags: [Canales]
 *     summary: Obtener un canal por ID
 *     description: Devuelve el canal si pertenece al workspace. Requiere ser miembro activo.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *       - in: path
 *         name: channel_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del canal (Mongo ObjectId).
 *     responses:
 *       '200':
 *         description: Canal obtenido correctamente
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
 *                       required: [channel]
 *                       properties:
 *                         channel: { $ref: '#/components/schemas/Channel' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Canal obtenido correctamente"
 *               data:
 *                 channel:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e4
 *                   name: general
 *                   description: Canal de anuncios
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                   fk_id_espacio_trabajo: 64a1b2c3d4e5f6a7b8c9d0e2
 *       '400':
 *         description: Workspace id o channel id inválido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
 *               invalid_channel:
 *                 value: { ok: false, status: 400, message: "Id de canal inválido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         $ref: '#/components/responses/ForbiddenWorkspace'
 *       '404':
 *         description: Workspace no encontrado o canal no encontrado en el workspace
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               workspace_not_found:
 *                 value: { ok: false, status: 404, message: "Workspace no encontrado" }
 *               channel_not_found:
 *                 value: { ok: false, status: 404, message: "Canal no encontrado" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
channel_router.get("/:channel_id", getChannelById)

/**
 * @openapi
 * /api/workspaces/{workspace_id}/channels/{channel_id}:
 *   put:
 *     tags: [Canales]
 *     summary: Actualizar un canal
 *     description: Actualiza nombre y/o descripción. Requiere rol owner o admin.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *       - in: path
 *         name: channel_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del canal (Mongo ObjectId).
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
 *                 example: general-v2
 *               description:
 *                 type: string
 *                 maxLength: 500
 *                 example: Canal actualizado
 *           example: { name: "general-v2", description: "Canal actualizado" }
 *     responses:
 *       '200':
 *         description: Canal actualizado correctamente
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
 *                       required: [channel]
 *                       properties:
 *                         channel: { $ref: '#/components/schemas/Channel' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Canal actualizado correctamente"
 *               data:
 *                 channel:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e4
 *                   name: general-v2
 *                   description: Canal actualizado
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                   fk_id_espacio_trabajo: 64a1b2c3d4e5f6a7b8c9d0e2
 *       '400':
 *         description: Ids/campos inválidos, sin cambios, nombre duplicado o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
 *               invalid_channel:
 *                 value: { ok: false, status: 400, message: "Id de canal inválido" }
 *               name_required:
 *                 value: { ok: false, status: 400, message: "El nombre del canal es requerido" }
 *               name_long:
 *                 value: { ok: false, status: 400, message: "El nombre del canal no puede superar los 30 caracteres" }
 *               description_type:
 *                 value: { ok: false, status: 400, message: "La descripción debe ser un texto" }
 *               description_long:
 *                 value: { ok: false, status: 400, message: "La descripción no puede superar los 500 caracteres" }
 *               empty_update:
 *                 value: { ok: false, status: 400, message: "Debes enviar al menos el nombre o la descripción para actualizar" }
 *               duplicated:
 *                 value: { ok: false, status: 400, message: "Ya existe un canal con ese nombre en el workspace" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         $ref: '#/components/responses/ForbiddenRole'
 *       '404':
 *         description: Workspace no encontrado o canal no encontrado en el workspace
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               workspace_not_found:
 *                 value: { ok: false, status: 404, message: "Workspace no encontrado" }
 *               channel_not_found:
 *                 value: { ok: false, status: 404, message: "Canal no encontrado" }
 *       '409':
 *         $ref: '#/components/responses/Conflict'
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
channel_router.put("/:channel_id", requireRole("owner", "admin"), updateChannel)

/**
 * @openapi
 * /api/workspaces/{workspace_id}/channels/{channel_id}:
 *   delete:
 *     tags: [Canales]
 *     summary: Eliminar un canal
 *     description: Elimina el canal junto con todos sus mensajes y adjuntos en Cloudinary. Requiere rol owner o admin.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *       - in: path
 *         name: channel_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del canal (Mongo ObjectId).
 *     responses:
 *       '200':
 *         description: Canal eliminado correctamente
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
 *                       required: [channel]
 *                       properties:
 *                         channel: { $ref: '#/components/schemas/Channel' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Canal eliminado correctamente"
 *               data:
 *                 channel:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e4
 *                   name: general
 *                   description: Canal de anuncios
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                   fk_id_espacio_trabajo: 64a1b2c3d4e5f6a7b8c9d0e2
 *       '400':
 *         description: Workspace id o channel id inválido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
 *               invalid_channel:
 *                 value: { ok: false, status: 400, message: "Id de canal inválido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         $ref: '#/components/responses/ForbiddenRole'
 *       '404':
 *         description: Workspace no encontrado o canal no encontrado en el workspace
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               workspace_not_found:
 *                 value: { ok: false, status: 404, message: "Workspace no encontrado" }
 *               channel_not_found:
 *                 value: { ok: false, status: 404, message: "Canal no encontrado" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
channel_router.delete("/:channel_id", requireRole("owner", "admin"), deleteChannel)

/* ==================== MENSAJES DE CANAL ==================== */

/**
 * @openapi
 * /api/workspaces/{workspace_id}/channels/{channel_id}/messages:
 *   post:
 *     tags: [Mensajes de canal]
 *     summary: Enviar un mensaje a un canal
 *     description: >
 *       Envía un mensaje con texto opcional y hasta 5 archivos adjuntos en total.
 *       Acepta application/json con metadata de adjuntos ya subidos a Cloudinary (flujo de firma,
 *       items de máximo 25 MB) o multipart/form-data con archivos binarios (máximo 25 MB c/u).
 *       El contenido es requerido si no se envían archivos/adjuntos.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *       - in: path
 *         name: channel_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del canal (Mongo ObjectId).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               contenido:
 *                 type: string
 *                 maxLength: 3000
 *                 example: Hola equipo, revisen este archivo
 *               content:
 *                 type: string
 *                 description: Alias de contenido.
 *               attachments:
 *                 type: array
 *                 maxItems: 5
 *                 description: Adjuntos ya subidos a Cloudinary mediante firma.
 *                 items: { $ref: '#/components/schemas/AttachmentInput' }
 *           example:
 *             contenido: "Hola equipo, revisen este archivo"
 *             attachments:
 *               - url: "https://res.cloudinary.com/demo/image/upload/v123/Charly-slack/userId/uuid.jpg"
 *                 name: "foto.jpg"
 *                 type: "image/jpeg"
 *                 publicId: "Charly-slack/userId/uuid"
 *                 resourceType: "image"
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               contenido:
 *                 type: string
 *                 maxLength: 3000
 *                 example: Hola equipo, revisen este archivo
 *               content:
 *                 type: string
 *                 description: Alias de contenido.
 *               files:
 *                 type: array
 *                 maxItems: 5
 *                 items: { type: string, format: binary }
 *                 description: >
 *                   Hasta 5 archivos. Tipos permitidos: jpg, jpeg, png, webp, gif, pdf, doc, docx,
 *                   xls, xlsx, txt, zip, mp4, webm, mov. Máx 25 MB c/u.
 *           encoding:
 *             files: { style: form }
 *     responses:
 *       '201':
 *         description: Mensaje enviado correctamente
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
 *                       required: [message]
 *                       properties:
 *                         message: { $ref: '#/components/schemas/ChannelMessage' }
 *             example:
 *               ok: true
 *               status: 201
 *               message: "Mensaje enviado correctamente"
 *               data:
 *                 message:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e5
 *                   contenido: "Hola equipo, revisen este archivo"
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                   fk_id_canal: 64a1b2c3d4e5f6a7b8c9d0e4
 *                   fk_id_miembro:
 *                     _id: 64a1b2c3d4e5f6a7b8c9d0e3
 *                     rol: user
 *                     fk_id_usuario:
 *                       _id: 64a1b2c3d4e5f6a7b8c9d0e1
 *                       nombre: Ana Pérez
 *                       email: ana@example.com
 *                   attachments:
 *                     - url: "https://res.cloudinary.com/demo/image/upload/v123/Charly-slack/userId/uuid.jpg"
 *                       name: foto.jpg
 *                       type: image/jpeg
 *                       format: jpg
 *                       size: 245760
 *                       publicId: "Charly-slack/userId/uuid"
 *                       resourceType: image
 *       '400':
 *         description: >
 *           Mensaje/adjuntos inválidos, reglas de archivos (tipo/tamaño/cantidad), contenido
 *           no coincidente, ids inválidos o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
 *               invalid_channel:
 *                 value: { ok: false, status: 400, message: "Id de canal inválido" }
 *               message_empty:
 *                 value: { ok: false, status: 400, message: "El mensaje debe contener texto o archivos" }
 *               message_long:
 *                 value: { ok: false, status: 400, message: "El mensaje no puede superar los 3000 caracteres" }
 *               attachments_not_list:
 *                 value: { ok: false, status: 400, message: "Los adjuntos deben ser una lista" }
 *               too_many_attachments:
 *                 value: { ok: false, status: 400, message: "No puedes adjuntar más de 5 archivos por mensaje" }
 *               attachment_invalid:
 *                 value: { ok: false, status: 400, message: "Adjunto inválido" }
 *               attachment_name_long:
 *                 value: { ok: false, status: 400, message: "El nombre del adjunto es demasiado largo" }
 *               attachment_size:
 *                 value: { ok: false, status: 400, message: "El archivo adjunto supera el tamaño máximo permitido (25 MB)" }
 *               attachment_validation:
 *                 value: { ok: false, status: 400, message: "No se pudo validar el contenido del adjunto" }
 *               type_not_allowed:
 *                 value: { ok: false, status: 400, message: "Tipo de archivo no permitido" }
 *               content_mismatch:
 *                 value: { ok: false, status: 400, message: "El contenido del archivo no coincide con el tipo declarado" }
 *               file_too_large:
 *                 value: { ok: false, status: 400, message: "Uno de los archivos supera el tamaño máximo permitido (25 MB)" }
 *               unexpected_field:
 *                 value: { ok: false, status: 400, message: "Campo de archivos inválido" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         $ref: '#/components/responses/ForbiddenWorkspace'
 *       '404':
 *         description: Workspace no encontrado o canal no encontrado en el workspace
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               workspace_not_found:
 *                 value: { ok: false, status: 404, message: "Workspace no encontrado" }
 *               channel_not_found:
 *                 value: { ok: false, status: 404, message: "Canal no encontrado" }
 *       '500':
 *         description: Almacenamiento no configurado o error inesperado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               storage_not_configured:
 *                 value: { ok: false, status: 500, message: "El almacenamiento de archivos no está configurado en el servidor" }
 *               internal:
 *                 value: { ok: false, status: 500, message: "Error interno del servidor" }
 */
channel_router.post("/:channel_id/messages", upload.array("files", 5), createChannelMessage)

/**
 * @openapi
 * /api/workspaces/{workspace_id}/channels/{channel_id}/messages:
 *   get:
 *     tags: [Mensajes de canal]
 *     summary: Listar mensajes de un canal
 *     description: Devuelve todos los mensajes del canal ordenados por fecha de creación ascendente.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *       - in: path
 *         name: channel_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del canal (Mongo ObjectId).
 *     responses:
 *       '200':
 *         description: Mensajes del canal obtenidos correctamente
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
 *                       required: [messages]
 *                       properties:
 *                         messages:
 *                           type: array
 *                           items: { $ref: '#/components/schemas/ChannelMessage' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Mensajes del canal obtenidos correctamente"
 *               data:
 *                 messages:
 *                   - _id: 64a1b2c3d4e5f6a7b8c9d0e5
 *                     contenido: "Hola equipo"
 *                     fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                     fk_id_canal: 64a1b2c3d4e5f6a7b8c9d0e4
 *                     fk_id_miembro:
 *                       _id: 64a1b2c3d4e5f6a7b8c9d0e3
 *                       rol: user
 *                       fk_id_usuario:
 *                         _id: 64a1b2c3d4e5f6a7b8c9d0e1
 *                         nombre: Ana Pérez
 *                         email: ana@example.com
 *                     attachments: []
 *       '400':
 *         description: Workspace id o channel id inválido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
 *               invalid_channel:
 *                 value: { ok: false, status: 400, message: "Id de canal inválido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         $ref: '#/components/responses/ForbiddenWorkspace'
 *       '404':
 *         description: Workspace no encontrado o canal no encontrado en el workspace
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               workspace_not_found:
 *                 value: { ok: false, status: 404, message: "Workspace no encontrado" }
 *               channel_not_found:
 *                 value: { ok: false, status: 404, message: "Canal no encontrado" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
channel_router.get("/:channel_id/messages", getChannelMessages)

/**
 * @openapi
 * /api/workspaces/{workspace_id}/channels/{channel_id}/messages/{message_id}:
 *   put:
 *     tags: [Mensajes de canal]
 *     summary: Actualizar un mensaje de canal
 *     description: Actualiza el texto de un mensaje. Solo el autor puede editarlo.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *       - in: path
 *         name: channel_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del canal (Mongo ObjectId).
 *       - in: path
 *         name: message_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del mensaje (Mongo ObjectId).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [contenido]
 *             properties:
 *               contenido:
 *                 type: string
 *                 maxLength: 3000
 *                 example: Mensaje editado
 *               content:
 *                 type: string
 *                 description: Alias de contenido.
 *             description: Se requiere contenido (o su alias content).
 *           example: { contenido: "Mensaje editado" }
 *     responses:
 *       '200':
 *         description: Mensaje actualizado correctamente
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
 *                       required: [message]
 *                       properties:
 *                         message: { $ref: '#/components/schemas/ChannelMessage' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Mensaje actualizado correctamente"
 *               data:
 *                 message:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e5
 *                   contenido: "Mensaje editado"
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                   fk_id_canal: 64a1b2c3d4e5f6a7b8c9d0e4
 *                   fk_id_miembro:
 *                     _id: 64a1b2c3d4e5f6a7b8c9d0e3
 *                     rol: user
 *                     fk_id_usuario:
 *                       _id: 64a1b2c3d4e5f6a7b8c9d0e1
 *                       nombre: Ana Pérez
 *                       email: ana@example.com
 *                   attachments: []
 *       '400':
 *         description: Ids/campos inválidos, mensaje vacío/largo o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
 *               invalid_channel:
 *                 value: { ok: false, status: 400, message: "Id de canal inválido" }
 *               invalid_message:
 *                 value: { ok: false, status: 400, message: "Id de mensaje inválido" }
 *               message_empty:
 *                 value: { ok: false, status: 400, message: "El mensaje debe contener texto o archivos" }
 *               message_long:
 *                 value: { ok: false, status: 400, message: "El mensaje no puede superar los 3000 caracteres" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         description: Sin acceso al workspace o el usuario no es el autor del mensaje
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
 *               not_author:
 *                 value: { ok: false, status: 403, message: "Solo el autor puede editar este mensaje" }
 *       '404':
 *         description: Workspace, canal o mensaje no encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               workspace_not_found:
 *                 value: { ok: false, status: 404, message: "Workspace no encontrado" }
 *               channel_not_found:
 *                 value: { ok: false, status: 404, message: "Canal no encontrado" }
 *               message_not_found:
 *                 value: { ok: false, status: 404, message: "Mensaje no encontrado" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
channel_router.put("/:channel_id/messages/:message_id", updateChannelMessage)

/**
 * @openapi
 * /api/workspaces/{workspace_id}/channels/{channel_id}/messages/{message_id}:
 *   delete:
 *     tags: [Mensajes de canal]
 *     summary: Eliminar un mensaje de canal
 *     description: Elimina un mensaje y sus adjuntos en Cloudinary. Puede hacerlo el autor o un moderador (owner/admin).
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *       - in: path
 *         name: channel_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del canal (Mongo ObjectId).
 *       - in: path
 *         name: message_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del mensaje (Mongo ObjectId).
 *     responses:
 *       '200':
 *         description: Mensaje eliminado correctamente (el documento devuelto no viene poblado)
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
 *                       required: [message]
 *                       properties:
 *                         message: { $ref: '#/components/schemas/ChannelMessage' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Mensaje eliminado correctamente"
 *               data:
 *                 message:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e5
 *                   contenido: "Hola equipo"
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                   fk_id_canal: 64a1b2c3d4e5f6a7b8c9d0e4
 *                   fk_id_miembro: 64a1b2c3d4e5f6a7b8c9d0e3
 *                   attachments: []
 *       '400':
 *         description: Workspace id, channel id o message id inválido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
 *               invalid_channel:
 *                 value: { ok: false, status: 400, message: "Id de canal inválido" }
 *               invalid_message:
 *                 value: { ok: false, status: 400, message: "Id de mensaje inválido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         description: Sin acceso al workspace o el usuario no es autor ni moderador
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
 *               forbidden_delete:
 *                 value: { ok: false, status: 403, message: "No tienes permisos para eliminar este mensaje" }
 *       '404':
 *         description: Workspace, canal o mensaje no encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               workspace_not_found:
 *                 value: { ok: false, status: 404, message: "Workspace no encontrado" }
 *               channel_not_found:
 *                 value: { ok: false, status: 404, message: "Canal no encontrado" }
 *               message_not_found:
 *                 value: { ok: false, status: 404, message: "Mensaje no encontrado" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
channel_router.delete("/:channel_id/messages/:message_id", deleteChannelMessage)

export default channel_router
