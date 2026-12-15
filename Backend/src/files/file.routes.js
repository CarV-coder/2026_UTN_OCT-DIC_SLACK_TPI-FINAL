import { Router } from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import upload, { MAX_UPLOAD_FILES } from "../middlewares/upload.middleware.js";
import fileController from "./file.controller.js";

const file_router = Router();

file_router.post(
    "/upload",
    authMiddleware,
    upload.array("files", MAX_UPLOAD_FILES),
    fileController.uploadFiles
);

export default file_router;