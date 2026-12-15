import ServerError from "../utils/error.util.js";
import fileService from "./file.service.js";

const uploadFiles = async (request, response) => {
    const files = request.files;

    if (!files || files.length === 0) {
        throw new ServerError("No se enviaron archivos", 400);
    }

    const uploadedFiles = await Promise.all(
        files.map((file) => fileService.uploadFile(file))
    );

    return response.status(201).send({
        ok: true,
        status: 201,
        message: "Archivos subidos correctamente",
        data: {
            files: uploadedFiles
        }
    });
};

export default {
    uploadFiles
};