import path from "node:path";

export const MAX_UPLOAD_FILES = 5;
export const MAX_UPLOAD_FILE_SIZE_BYTES = 25 * 1024 * 1024;

export const ALLOWED_MIME_EXTENSIONS = {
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

export function isAllowedFileType(mimetype, originalname = "") {
    const allowedExtensions = ALLOWED_MIME_EXTENSIONS[mimetype];
    const ext = path.extname(originalname || "").toLowerCase();

    return Boolean(allowedExtensions) && (!ext || allowedExtensions.includes(ext));
}

export function getCloudinaryResourceType(mimetype = "") {
    if (mimetype.startsWith("image/")) {
        return "image";
    }
    if (mimetype.startsWith("video/")) {
        return "video";
    }
    return "raw";
}
