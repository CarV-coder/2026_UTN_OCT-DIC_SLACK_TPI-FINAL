import fs from "node:fs/promises";
import cloudinary from "../config/cloudinary.js";
import ENVIRONMENT from "../config/environment.config.js";
import ServerError from "../utils/error.util.js";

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
    deleteFile,
    cleanupTempFiles
};