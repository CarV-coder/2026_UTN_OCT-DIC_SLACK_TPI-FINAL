import { Router } from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import upload, { MAX_UPLOAD_FILES } from "../middlewares/upload.middleware.js";
import { createUploadSignature, uploadFilesController } from "./file.controller.js";

const file_router = Router();

/**
 * @openapi
 * /api/files/signature:
 *   post:
 *     tags: [Archivos]
 *     summary: Generar firma para subir directo a Cloudinary
 *     description: >
 *       Devuelve la firma y los datos necesarios para que el navegador suba un archivo
 *       directamente a Cloudinary sin pasar por el backend. El public_id queda bajo
 *       Charly-slack/{userId}/ para validar luego la propiedad del adjunto.
 *       Si se envía file_name con extensión, la extensión debe corresponder al MIME permitido.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [file_type]
 *             properties:
 *               file_name:
 *                 type: string
 *                 description: Nombre original del archivo (opcional; si tiene extensión se valida contra file_type).
 *                 example: foto.jpg
 *               file_type:
 *                 type: string
 *                 description: >
 *                   MIME permitido. Valores admitidos: image/jpeg, image/png, image/webp, image/gif,
 *                   application/pdf, application/msword,
 *                   application/vnd.openxmlformats-officedocument.wordprocessingml.document,
 *                   application/vnd.ms-excel,
 *                   application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,
 *                   text/plain, application/zip, application/x-zip-compressed,
 *                   video/mp4, video/webm, video/quicktime.
 *                 example: image/jpeg
 *           example: { file_name: "foto.jpg", file_type: "image/jpeg" }
 *     responses:
 *       '200':
 *         description: Firma de subida generada correctamente
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   required: [data]
 *                   properties:
 *                     data: { $ref: '#/components/schemas/UploadSignature' }
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Firma de subida generada correctamente"
 *               data:
 *                 public_id: "Charly-slack/64a1b2c3d4e5f6a7b8c9d0e1/550e8400-e29b-41d4-a716-446655440000"
 *                 timestamp: 1700000000
 *                 signature: "firma_hmac_sha1..."
 *                 api_key: "1234567890"
 *                 cloud_name: "mi-cloud"
 *                 resource_type: image
 *                 upload_url: "https://api.cloudinary.com/v1_1/mi-cloud/image/upload"
 *       '400':
 *         description: Tipo de archivo faltante/no permitido o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               file_type_required:
 *                 value: { ok: false, status: 400, message: "El tipo de archivo es requerido" }
 *               file_type_not_allowed:
 *                 value: { ok: false, status: 400, message: "Tipo de archivo no permitido" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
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
// Subida directa desde el navegador a Cloudinary (evita el limite de Vercel).
file_router.post(
    "/signature",
    authMiddleware,
    createUploadSignature
);

/**
 * @openapi
 * /api/files/upload:
 *   post:
 *     tags: [Archivos]
 *     summary: Subir archivos a través del backend
 *     description: >
 *       Sube hasta 5 archivos binarios a Cloudinary pasando por el backend. Se mantiene por
 *       compatibilidad; el flujo recomendado para el navegador es pedir una firma en
 *       /api/files/signature y subir directo a Cloudinary.
 *       Se valida el MIME + extensión y el contenido real del archivo; cada archivo puede pesar
 *       como máximo 25 MB. Los tipos permitidos son jpg/jpeg, png, webp, gif, pdf, doc, docx,
 *       xls, xlsx, txt, zip, mp4, webm y mov.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [files]
 *             properties:
 *               files:
 *                 type: array
 *                 minItems: 1
 *                 maxItems: 5
 *                 items: { type: string, format: binary }
 *                 description: Archivos a subir (campo files[], máximo 5 y 25 MB cada uno).
 *           encoding:
 *             files: { style: form }
 *     responses:
 *       '201':
 *         description: Archivos subidos correctamente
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
 *                       required: [files]
 *                       properties:
 *                         files:
 *                           type: array
 *                           items: { $ref: '#/components/schemas/UploadedFile' }
 *             example:
 *               ok: true
 *               status: 201
 *               message: "Archivos subidos correctamente"
 *               data:
 *                 files:
 *                   - url: "https://res.cloudinary.com/demo/image/upload/v123/Charly-slack/userId/uuid.jpg"
 *                     name: "foto.jpg"
 *                     type: "image/jpeg"
 *                     format: "jpg"
 *                     size: 245760
 *                     publicId: "Charly-slack/userId/uuid"
 *                     resourceType: "image"
 *       '400':
 *         description: >
 *           Archivos faltantes, cantidad/tamaño excedidos, campo inválido, tipo no permitido,
 *           contenido que no coincide con el tipo declarado o error de multer
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               no_files:
 *                 value: { ok: false, status: 400, message: "No se enviaron archivos" }
 *               type_not_allowed:
 *                 value: { ok: false, status: 400, message: "Tipo de archivo no permitido" }
 *               content_mismatch:
 *                 value: { ok: false, status: 400, message: "El contenido del archivo no coincide con el tipo declarado" }
 *               file_too_large:
 *                 value: { ok: false, status: 400, message: "Uno de los archivos supera el tamaño máximo permitido (25 MB)" }
 *               too_many_files:
 *                 value: { ok: false, status: 400, message: "No puedes adjuntar más de 5 archivos por mensaje" }
 *               unexpected_field:
 *                 value: { ok: false, status: 400, message: "Campo de archivos inválido" }
 *       '401':
 *         $ref: '#/components/responses/Unauthorized'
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
// Subida pasando por el backend. Se mantiene por compatibilidad.
file_router.post(
    "/upload",
    authMiddleware,
    upload.array("files", MAX_UPLOAD_FILES),
    uploadFilesController
);

export default file_router;
