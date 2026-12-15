import crypto from "node:crypto";
import os from "node:os";
import path from "node:path";
import multer from "multer";
import ServerError from "../utils/error.util.js";

export const MAX_UPLOAD_FILES = 5;
export const MAX_UPLOAD_FILE_SIZE_BYTES = 25 * 1024 * 1024;

const ALLOWED_MIME_EXTENSIONS = {
    // Imágenes y GIFs
    "image/jpeg": [".jpg", ".jpeg"],
    "image/png": [".png"],
    "image/webp": [".webp"],
    "image/gif": [".gif"],

    // Documentos
    "application/pdf": [".pdf"],
    "application/msword": [".doc"],
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    "application/vnd.ms-excel": [".xls"],
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
    "text/plain": [".txt"],
    "application/zip": [".zip"],
    "application/x-zip-compressed": [".zip"],

    // Videos
    "video/mp4": [".mp4"],
    "video/webm": [".webm"],
    "video/quicktime": [".mov"]
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, os.tmpdir());
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname || "").toLowerCase();
        cb(null, `slack-upload-${crypto.randomUUID()}${ext}`);
    }
});

const upload = multer({
    storage,

    limits: {
        fileSize: MAX_UPLOAD_FILE_SIZE_BYTES,
        files: MAX_UPLOAD_FILES
    },

    fileFilter: (req, file, cb) => {
        const allowedExtensions = ALLOWED_MIME_EXTENSIONS[file.mimetype];
        const ext = path.extname(file.originalname || "").toLowerCase();

        if (!allowedExtensions || (ext && !allowedExtensions.includes(ext))) {
            return cb(new ServerError("Tipo de archivo no permitido", 400));
        }

        cb(null, true);
    }
});

export default upload;