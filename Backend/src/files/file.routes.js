import { Router } from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import upload, { MAX_UPLOAD_FILES } from "../middlewares/upload.middleware.js";
import { createUploadSignature, uploadFilesController } from "./file.controller.js";

const file_router = Router();

// Subida directa desde el navegador a Cloudinary (evita el limite de Vercel).
file_router.post(
    "/signature",
    authMiddleware,
    createUploadSignature
);

// Subida pasando por el backend. Se mantiene por compatibilidad.
file_router.post(
    "/upload",
    authMiddleware,
    upload.array("files", MAX_UPLOAD_FILES),
    uploadFilesController
);

export default file_router;
