import ServerError from "../utils/error.util.js";
import { isAllowedFileType } from "./file.validation.js";
import fileService from "./file.service.js";

const uploadFiles = async (request, response) => {
    const files = request.files;

    if (!files || files.length === 0) {
        throw new ServerError("No se enviaron archivos", 400);
    }

    try {
        const uploadedFiles = await fileService.uploadFiles(files);

        return response.status(201).send({
            ok: true,
            status: 201,
            message: "Archivos subidos correctamente",
            data: {
                files: uploadedFiles
            }
        });
    } finally {
        await fileService.cleanupTempFiles(files);
    }
};

/*
Devuelve la firma para que el navegador suba el archivo directo a Cloudinary.
Asi el archivo no pasa por la funcion serverless y no aplica el limite de 4.5 MB.
*/
const createUploadSignature = async (request, response) => {
    const { file_name, file_type } = request.body || {};

    if (!file_type || typeof file_type !== "string") {
        throw new ServerError("El tipo de archivo es requerido", 400);
    }

    const safe_file_name = typeof file_name === "string" ? file_name : "";

    if (!isAllowedFileType(file_type, safe_file_name)) {
        throw new ServerError("Tipo de archivo no permitido", 400);
    }

    const signature = fileService.createUploadSignature({
        user_id: request.user.id,
        file_type
    });

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Firma de subida generada correctamente",
        data: signature
    });
};

export default {
    uploadFiles,
    createUploadSignature
};
