import crypto from "node:crypto";
import os from "node:os";
import path from "node:path";
import multer from "multer";
import ServerError from "../utils/error.util.js";
import {
    MAX_UPLOAD_FILE_SIZE_BYTES,
    MAX_UPLOAD_FILES,
    isAllowedFileType
} from "../files/file.validation.js";

export { MAX_UPLOAD_FILE_SIZE_BYTES, MAX_UPLOAD_FILES };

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
        if (!isAllowedFileType(file.mimetype, file.originalname)) {
            return cb(new ServerError("Tipo de archivo no permitido", 400));
        }

        cb(null, true);
    }
});

export default upload;
