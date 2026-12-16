import path from "node:path";
import { createReadStream } from "node:fs";
import { fileTypeFromBuffer, fileTypeFromFile } from "file-type";
import ServerError from "../utils/error.util.js";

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

/*
Extensiones que file-type devuelve para cada MIME declarado.
DOC y XLS comparten el contenedor OLE (cfb), por eso ambos mapean a cfb.
*/
const EXPECTED_DETECTED_EXTENSIONS = {
    "image/jpeg": ["jpg"],
    "image/png": ["png"],
    "image/webp": ["webp"],
    "image/gif": ["gif"],
    "application/pdf": ["pdf"],
    "application/msword": ["cfb"],
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
    "application/vnd.ms-excel": ["cfb"],
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ["xlsx"],
    "application/zip": ["zip"],
    "application/x-zip-compressed": ["zip"],
    "video/mp4": ["mp4"],
    "video/webm": ["webm"],
    "video/quicktime": ["mov"]
};

const TEXT_PLAIN_MIME = "text/plain";
const FILE_CONTENT_MISMATCH_MESSAGE = "El contenido del archivo no coincide con el tipo declarado";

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

function assertAllowedMetadata(mimetype, originalname) {
    if (!isAllowedFileType(mimetype, originalname)) {
        throw new ServerError("Tipo de archivo no permitido", 400);
    }
}

function assertDetectedTypeMatches(detected, mimetype) {
    const expected_extensions = EXPECTED_DETECTED_EXTENSIONS[mimetype];

    if (!detected || !expected_extensions || !expected_extensions.includes(detected.ext)) {
        throw new ServerError(FILE_CONTENT_MISMATCH_MESSAGE, 400);
    }
}

function decodeUtf8Sample(buffer) {
    if (buffer.length === 0) {
        return "";
    }

    // El buffer puede estar cortado a mitad de un carácter multibyte.
    for (let cut = 0; cut <= 3 && cut < buffer.length; cut++) {
        const sample = cut === 0 ? buffer : buffer.subarray(0, buffer.length - cut);

        try {
            return new TextDecoder("utf-8", { fatal: true }).decode(sample);
        } catch {
            // Probamos quitando hasta 3 bytes finales antes de rechazar.
        }
    }

    throw new ServerError(FILE_CONTENT_MISMATCH_MESSAGE, 400);
}

async function validateTextFileFromPath(file_path) {
    const decoder = new TextDecoder("utf-8", { fatal: true });

    try {
        for await (const chunk of createReadStream(file_path)) {
            const text = decoder.decode(chunk, { stream: true });
            if (text.includes("\u0000")) {
                throw new ServerError(FILE_CONTENT_MISMATCH_MESSAGE, 400);
            }
        }

        const final_text = decoder.decode();
        if (final_text.includes("\u0000")) {
            throw new ServerError(FILE_CONTENT_MISMATCH_MESSAGE, 400);
        }
    } catch (error) {
        if (error instanceof ServerError) {
            throw error;
        }
        throw new ServerError(FILE_CONTENT_MISMATCH_MESSAGE, 400);
    }
}

export async function validateFileContentFromPath(file_path, { mimetype, originalname } = {}) {
    assertAllowedMetadata(mimetype, originalname);

    let detected;

    try {
        detected = await fileTypeFromFile(file_path);
    } catch {
        throw new ServerError(FILE_CONTENT_MISMATCH_MESSAGE, 400);
    }

    if (mimetype === TEXT_PLAIN_MIME) {
        if (detected && !detected.mime?.startsWith("text/")) {
            throw new ServerError(FILE_CONTENT_MISMATCH_MESSAGE, 400);
        }
        await validateTextFileFromPath(file_path);
        return { ext: "txt", mime: TEXT_PLAIN_MIME };
    }

    assertDetectedTypeMatches(detected, mimetype);
    return detected;
}

export async function validateFileContentFromBuffer(buffer, { mimetype, originalname } = {}) {
    assertAllowedMetadata(mimetype, originalname);

    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        throw new ServerError(FILE_CONTENT_MISMATCH_MESSAGE, 400);
    }

    if (mimetype === TEXT_PLAIN_MIME) {
        const text = decodeUtf8Sample(buffer);
        if (text.includes("\u0000")) {
            throw new ServerError(FILE_CONTENT_MISMATCH_MESSAGE, 400);
        }

        let detected;
        try {
            detected = await fileTypeFromBuffer(buffer);
        } catch {
            throw new ServerError(FILE_CONTENT_MISMATCH_MESSAGE, 400);
        }

        if (detected && !detected.mime?.startsWith("text/")) {
            throw new ServerError(FILE_CONTENT_MISMATCH_MESSAGE, 400);
        }

        return { ext: "txt", mime: TEXT_PLAIN_MIME };
    }

    let detected;
    try {
        detected = await fileTypeFromBuffer(buffer);
    } catch {
        throw new ServerError(FILE_CONTENT_MISMATCH_MESSAGE, 400);
    }

    assertDetectedTypeMatches(detected, mimetype);
    return detected;
}
