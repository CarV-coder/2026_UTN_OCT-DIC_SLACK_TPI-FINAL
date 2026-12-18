import express from "express"
import {
    deleteDirectMessage,
    getDirectMessages,
    sendDirectMessage,
    updateDirectMessage
} from "../controllers/message.controller.js"
import upload from "../middlewares/upload.middleware.js"

const directMessage_router = express.Router({ mergeParams: true })

// authMiddleware + workspaceMiddleware ya corrieron en workspace_router
// antes de montar este sub-router

/**
 * @openapi
 * /api/workspaces/{workspace_id}/direct-messages/{receiver_member_id}:
 *   get:
 *     tags: [Mensajes directos]
 *     summary: Listar la conversación directa con un miembro
 *     description: >
 *       Devuelve todos los mensajes directos intercambiados entre el miembro autenticado y el
 *       miembro receptor, ordenados por fecha de creación ascendente.
 *       El receptor debe pertenecer al workspace y haber aceptado la invitación; puede estar
 *       inactivo porque este listado no valida su estado activo.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *       - in: path
 *         name: receiver_member_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador de la membresía del receptor (Mongo ObjectId).
 *     responses:
 *       '200':
 *         description: Mensajes directos obtenidos correctamente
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
 *                           items: { $ref: '#/components/schemas/DirectMessage' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Mensajes directos obtenidos correctamente"
 *               data:
 *                 messages:
 *                   - _id: 64a1b2c3d4e5f6a7b8c9d0e6
 *                     contenido: "Hola, ¿cómo estás?"
 *                     fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                     fk_id_emisor:
 *                       _id: 64a1b2c3d4e5f6a7b8c9d0e3
 *                       rol: user
 *                       fk_id_usuario:
 *                         _id: 64a1b2c3d4e5f6a7b8c9d0e1
 *                         nombre: Ana Pérez
 *                         email: ana@example.com
 *                     fk_id_receptor:
 *                       _id: 64a1b2c3d4e5f6a7b8c9d0e7
 *                       rol: user
 *                       fk_id_usuario:
 *                         _id: 64a1b2c3d4e5f6a7b8c9d0e8
 *                         nombre: Luis Gómez
 *                         email: luis@example.com
 *                     attachments: []
 *       '400':
 *         description: Workspace id o receptor id inválido, o el receptor aún no aceptó la invitación
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
 *               invalid_receiver:
 *                 value: { ok: false, status: 400, message: "Id de miembro receptor inválido" }
 *               pending_invitation:
 *                 value: { ok: false, status: 400, message: "El miembro receptor aún no aceptó la invitación" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         $ref: '#/components/responses/ForbiddenWorkspace'
 *       '404':
 *         description: Workspace no encontrado o receptor inexistente/en otro workspace
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               workspace_not_found:
 *                 value: { ok: false, status: 404, message: "Workspace no encontrado" }
 *               receiver_not_found:
 *                 value: { ok: false, status: 404, message: "Miembro receptor no encontrado en este workspace" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
directMessage_router.get("/:receiver_member_id", getDirectMessages)

/**
 * @openapi
 * /api/workspaces/{workspace_id}/direct-messages/{receiver_member_id}:
 *   post:
 *     tags: [Mensajes directos]
 *     summary: Enviar un mensaje directo
 *     description: >
 *       Envía un mensaje directo al miembro receptor con texto opcional y hasta 5 archivos adjuntos
 *       en total. Acepta application/json con metadata de adjuntos ya subidos a Cloudinary (flujo de
 *       firma, con validación de que pertenecen al usuario y pesan como máximo 25 MB) o
 *       multipart/form-data con archivos binarios (máximo 25 MB cada uno).
 *       El contenido es requerido si no se envían archivos/adjuntos.
 *       El receptor debe estar activo, pertenecer al workspace y haber aceptado la invitación.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *       - in: path
 *         name: receiver_member_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador de la membresía del receptor (Mongo ObjectId).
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
 *                 example: Hola, ¿cómo estás?
 *               content:
 *                 type: string
 *                 description: Alias de contenido.
 *               attachments:
 *                 type: array
 *                 maxItems: 5
 *                 description: Adjuntos ya subidos a Cloudinary mediante firma.
 *                 items: { $ref: '#/components/schemas/AttachmentInput' }
 *           example:
 *             contenido: "Hola, ¿cómo estás?"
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
 *                 example: Hola, ¿cómo estás?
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
 *         description: Mensaje directo enviado correctamente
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
 *                         message: { $ref: '#/components/schemas/DirectMessage' }
 *             example:
 *               ok: true
 *               status: 201
 *               message: "Mensaje directo enviado correctamente"
 *               data:
 *                 message:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e6
 *                   contenido: "Hola, ¿cómo estás?"
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                   fk_id_emisor:
 *                     _id: 64a1b2c3d4e5f6a7b8c9d0e3
 *                     rol: user
 *                     fk_id_usuario:
 *                       _id: 64a1b2c3d4e5f6a7b8c9d0e1
 *                       nombre: Ana Pérez
 *                       email: ana@example.com
 *                   fk_id_receptor:
 *                     _id: 64a1b2c3d4e5f6a7b8c9d0e7
 *                     rol: user
 *                     fk_id_usuario:
 *                       _id: 64a1b2c3d4e5f6a7b8c9d0e8
 *                       nombre: Luis Gómez
 *                       email: luis@example.com
 *                   attachments: []
 *       '400':
 *         description: >
 *           Ids/datos inválidos, receptor inactivo o sin invitación aceptada, mensaje vacío/largo,
 *           reglas de adjuntos/archivos, contenido no coincidente o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
 *               invalid_receiver:
 *                 value: { ok: false, status: 400, message: "Id de miembro receptor inválido" }
 *               receiver_inactive:
 *                 value: { ok: false, status: 400, message: "El miembro receptor ya no pertenece a este workspace" }
 *               receiver_pending:
 *                 value: { ok: false, status: 400, message: "El miembro receptor aún no aceptó la invitación" }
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
 *         description: Workspace no encontrado o receptor inexistente/en otro workspace
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               workspace_not_found:
 *                 value: { ok: false, status: 404, message: "Workspace no encontrado" }
 *               receiver_not_found:
 *                 value: { ok: false, status: 404, message: "Miembro receptor no encontrado en este workspace" }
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
directMessage_router.post("/:receiver_member_id", upload.array("files", 5), sendDirectMessage)

/**
 * @openapi
 * /api/workspaces/{workspace_id}/direct-messages/{message_id}:
 *   put:
 *     tags: [Mensajes directos]
 *     summary: Actualizar un mensaje directo
 *     description: >
 *       Actualiza el texto de un mensaje directo. Solo el emisor puede editarlo.
 *       El mensaje debe pertenecer a un receptor del workspace indicado.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *       - in: path
 *         name: message_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del mensaje directo (Mongo ObjectId).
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
 *                 example: Mensaje directo editado
 *               content:
 *                 type: string
 *                 description: Alias de contenido.
 *             description: Se requiere contenido (o su alias content).
 *           example: { contenido: "Mensaje directo editado" }
 *     responses:
 *       '200':
 *         description: Mensaje directo actualizado correctamente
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
 *                         message: { $ref: '#/components/schemas/DirectMessage' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Mensaje directo actualizado correctamente"
 *               data:
 *                 message:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e6
 *                   contenido: "Mensaje directo editado"
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                   fk_id_emisor:
 *                     _id: 64a1b2c3d4e5f6a7b8c9d0e3
 *                     rol: user
 *                     fk_id_usuario:
 *                       _id: 64a1b2c3d4e5f6a7b8c9d0e1
 *                       nombre: Ana Pérez
 *                       email: ana@example.com
 *                   fk_id_receptor:
 *                     _id: 64a1b2c3d4e5f6a7b8c9d0e7
 *                     rol: user
 *                     fk_id_usuario:
 *                       _id: 64a1b2c3d4e5f6a7b8c9d0e8
 *                       nombre: Luis Gómez
 *                       email: luis@example.com
 *                   attachments: []
 *       '400':
 *         description: Ids inválidos, mensaje vacío/largo o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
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
 *         description: Sin acceso al workspace o el usuario autenticado no es el emisor del mensaje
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
 *               not_owner:
 *                 value: { ok: false, status: 403, message: "No tienes permisos sobre este mensaje directo" }
 *       '404':
 *         description: Mensaje directo no encontrado o su receptor no pertenece al workspace
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               workspace_not_found:
 *                 value: { ok: false, status: 404, message: "Workspace no encontrado" }
 *               message_not_found:
 *                 value: { ok: false, status: 404, message: "Mensaje directo no encontrado" }
 *               message_other_workspace:
 *                 value: { ok: false, status: 404, message: "Mensaje directo no pertenece a este workspace" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
directMessage_router.put("/:message_id", updateDirectMessage)

/**
 * @openapi
 * /api/workspaces/{workspace_id}/direct-messages/{message_id}:
 *   delete:
 *     tags: [Mensajes directos]
 *     summary: Eliminar un mensaje directo
 *     description: >
 *       Elimina un mensaje directo y sus adjuntos en Cloudinary. Solo el emisor puede eliminarlo.
 *       El documento devuelto no viene poblado.
 *     parameters:
 *       - in: path
 *         name: workspace_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del workspace (Mongo ObjectId).
 *       - in: path
 *         name: message_id
 *         required: true
 *         schema: { type: string }
 *         description: Identificador del mensaje directo (Mongo ObjectId).
 *     responses:
 *       '200':
 *         description: Mensaje directo eliminado correctamente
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
 *                         message: { $ref: '#/components/schemas/DirectMessage' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Mensaje directo eliminado correctamente"
 *               data:
 *                 message:
 *                   _id: 64a1b2c3d4e5f6a7b8c9d0e6
 *                   contenido: "Hola, ¿cómo estás?"
 *                   fecha_creacion: "2026-01-15T10:30:00.000Z"
 *                   fk_id_emisor: 64a1b2c3d4e5f6a7b8c9d0e3
 *                   fk_id_receptor: 64a1b2c3d4e5f6a7b8c9d0e7
 *                   attachments: []
 *       '400':
 *         description: Workspace id o message id inválido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_workspace:
 *                 value: { ok: false, status: 400, message: "Workspace id inválido" }
 *               invalid_message:
 *                 value: { ok: false, status: 400, message: "Id de mensaje inválido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
 *       '403':
 *         description: Sin acceso al workspace o el usuario autenticado no es el emisor del mensaje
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
 *               not_owner:
 *                 value: { ok: false, status: 403, message: "No tienes permisos sobre este mensaje directo" }
 *       '404':
 *         description: Mensaje directo no encontrado o su receptor no pertenece al workspace
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               workspace_not_found:
 *                 value: { ok: false, status: 404, message: "Workspace no encontrado" }
 *               message_not_found:
 *                 value: { ok: false, status: 404, message: "Mensaje directo no encontrado" }
 *               message_other_workspace:
 *                 value: { ok: false, status: 404, message: "Mensaje directo no pertenece a este workspace" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
directMessage_router.delete("/:message_id", deleteDirectMessage)

export default directMessage_router
