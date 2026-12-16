import express from "express"
import {
    deactivateUser,
    getUserById,
    updateUser
} from "../controllers/user.controller.js"
import authMiddleware from "../middlewares/auth.middleware.js"
import ServerError from "../utils/error.util.js"

const user_router = express.Router()

/*
El listado (GET /api/users) y la búsqueda global de usuarios fueron eliminados
por privacidad. Dejamos /search respondiendo 404 para que no lo capture /:user_id.
*/
user_router.get(
    "/search",
    (request, response, next) => next(new ServerError("Ruta no encontrada", 404))
)

user_router.get(
    "/:user_id",
    authMiddleware,
    getUserById
)

user_router.put(
    "/:user_id",
    authMiddleware,
    updateUser
)

user_router.delete(
    "/:user_id",
    authMiddleware,
    deactivateUser
)

export default user_router
