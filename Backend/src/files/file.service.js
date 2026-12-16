import crypto from "node:crypto";
import fs from "node:fs/promises";
import cloudinary from "../config/cloudinary.js";
import ENVIRONMENT from "../config/environment.config.js";
import ServerError from "../utils/error.util.js";
import {
    MAX_UPLOAD_FILES,
    getCloudinaryResourceType,
    isAllowedFileType
} from "./file.validation.js";

function ensureCloudinaryConfigured() {
    if (
        !ENVIRONMENT.CLOUDINARY_CLOUD_NAME
        || !ENVIRONMENT.CLOUDINARY_API_KEY
        || !ENVIRONMENT.CLOUDINARY_API_SECRET
    ) {
        throw new ServerError("El almacenamiento de archivos no está configurado en el servidor", 500);
    }
}

function buildUploadOptions(file) {
    const options = {
        resource_type: "auto",
        folder: "Charly-slack"
    };

    // Optimización automática de peso/formato en Cloudinary sin consumir RAM en Node.
    if (file.mimetype?.startsWith("image/") && file.mimetype !== "image/gif") {
        options.quality = "auto";
        options.fetch_format = "auto";
    } else if (file.mimetype?.startsWith("video/")) {
        options.quality = "auto";
    }

    return options;
}

function mapCloudinaryResult(file, result) {
    return {
        url: result.secure_url,
        name: file.originalname,
        type: file.mimetype,
        format: result.format,
        size: result.bytes,
        publicId: result.public_id,
        resourceType: result.resource_type
    };
}

const uploadFile = async (file) => {
    ensureCloudinaryConfigured();
    const options = buildUploadOptions(file);

    try {
        if (file.path) {
            const result = await cloudinary.uploader.upload(file.path, options);
            return mapCloudinaryResult(file, result);
        }

        return await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
                if (error) {
                    return reject(error);
                }
                resolve(mapCloudinaryResult(file, result));
            });

            stream.end(file.buffer);
        });
    } finally {
        if (file.path) {
            await fs.unlink(file.path).catch(() => {});
        }
    }
};

/*
Sube todos los archivos en paralelo. Si alguno falla, borra de Cloudinary
los que si se subieron para no dejar archivos huerfanos.
*/
const uploadFiles = async (files = []) => {
    if (!files.length) {
        return [];
    }

    const results = await Promise.allSettled(files.map((file) => uploadFile(file)));
    const uploaded = results
        .filter((result) => result.status === "fulfilled")
        .map((result) => result.value);
    const failed = results.find((result) => result.status === "rejected");

    if (failed) {
        await deleteFiles(uploaded);
        throw failed.reason;
    }

    return uploaded;
};

const deleteFile = async (publicId, resourceType = "image") => {
    if (!publicId) {
        return null;
    }
    ensureCloudinaryConfigured();
    return cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType,
        invalidate: true
    });
};

/*
Borra adjuntos de Cloudinary sin duplicar publicId/resourceType.
Los errores se registran pero no interrumpen la operacion principal.
*/
const deleteFiles = async (attachments = []) => {
    const unique = new Map();

    for (const attachment of attachments) {
        if (!attachment?.publicId) {
            continue;
        }
        const resourceType = attachment.resourceType || "image";
        unique.set(`${resourceType}:${attachment.publicId}`, {
            publicId: attachment.publicId,
            resourceType
        });
    }

    if (unique.size === 0) {
        return [];
    }

    const entries = Array.from(unique.values());
    const results = await Promise.allSettled(
        entries.map(({ publicId, resourceType }) => deleteFile(publicId, resourceType))
    );

    results.forEach((result, index) => {
        if (result.status === "rejected") {
            console.error(
                "[FileService] No se pudo borrar el archivo de Cloudinary:",
                entries[index].publicId,
                result.reason
            );
        }
    });

    return results;
};

/*
Genera una firma para que el frontend suba directo a Cloudinary.
El public_id se arma en el backend bajo la carpeta del usuario para poder
validar despues que el adjunto pertenece a quien lo envia.
*/
const createUploadSignature = ({ user_id, file_type }) => {
    ensureCloudinaryConfigured();
    const resource_type = getCloudinaryResourceType(file_type);
    const public_id = `Charly-slack/${user_id}/${crypto.randomUUID()}`;
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = cloudinary.utils.api_sign_request(
        { public_id, timestamp },
        ENVIRONMENT.CLOUDINARY_API_SECRET
    );

    return {
        public_id,
        timestamp,
        signature,
        api_key: ENVIRONMENT.CLOUDINARY_API_KEY,
        cloud_name: ENVIRONMENT.CLOUDINARY_CLOUD_NAME,
        resource_type,
        upload_url: `https://api.cloudinary.com/v1_1/${ENVIRONMENT.CLOUDINARY_CLOUD_NAME}/${resource_type}/upload`
    };
};

/*
Valida los metadatos que envia el frontend luego de subir directo a Cloudinary
y los normaliza al formato del schema de adjuntos.
*/
const normalizeDirectAttachments = (attachments = [], user_id) => {
    if (attachments === undefined || attachments === null) {
        return [];
    }

    if (!Array.isArray(attachments)) {
        throw new ServerError("Los adjuntos deben ser una lista", 400);
    }

    if (attachments.length > MAX_UPLOAD_FILES) {
        throw new ServerError(
            `No puedes adjuntar más de ${MAX_UPLOAD_FILES} archivos por mensaje`,
            400
        );
    }

    if (attachments.length === 0) {
        return [];
    }

    ensureCloudinaryConfigured();
    const expected_url_prefix = `https://res.cloudinary.com/${ENVIRONMENT.CLOUDINARY_CLOUD_NAME}/`;
    const expected_public_id_prefix = `Charly-slack/${user_id}/`;

    return attachments.map((attachment) => {
        if (!attachment || typeof attachment !== "object") {
            throw new ServerError("Adjunto inválido", 400);
        }

        const public_id = typeof attachment.publicId === "string" ? attachment.publicId.trim() : "";
        const name = typeof attachment.name === "string" ? attachment.name.trim() : "";
        const type = typeof attachment.type === "string" ? attachment.type.trim() : "";
        const resource_type = typeof attachment.resourceType === "string"
            ? attachment.resourceType.trim()
            : "";
        const url = typeof attachment.url === "string" ? attachment.url.trim() : "";

        if (!public_id || !name || !type || !resource_type || !url) {
            throw new ServerError("Adjunto inválido", 400);
        }

        if (name.length > 255) {
            throw new ServerError("El nombre del adjunto es demasiado largo", 400);
        }

        if (!public_id.startsWith(expected_public_id_prefix)) {
            throw new ServerError("Adjunto inválido", 400);
        }

        if (!isAllowedFileType(type, name)) {
            throw new ServerError("Tipo de archivo no permitido", 400);
        }

        if (resource_type !== getCloudinaryResourceType(type)) {
            throw new ServerError("Adjunto inválido", 400);
        }

        if (!url.startsWith(expected_url_prefix)) {
            throw new ServerError("Adjunto inválido", 400);
        }

        const normalized = {
            url,
            name,
            type,
            publicId: public_id,
            resourceType: resource_type
        };

        if (typeof attachment.format === "string" && attachment.format.trim()) {
            normalized.format = attachment.format.trim();
        }

        const size = Number(attachment.size);
        if (Number.isFinite(size) && size >= 0) {
            normalized.size = size;
        }

        return normalized;
    });
};

const cleanupTempFiles = async (files = []) => {
    if (!files.length) return;
    await Promise.allSettled(
        files
            .filter((file) => file?.path)
            .map((file) => fs.unlink(file.path))
    );
};

export default {
    uploadFile,
    uploadFiles,
    deleteFile,
    deleteFiles,
    createUploadSignature,
    normalizeDirectAttachments,
    cleanupTempFiles
};
