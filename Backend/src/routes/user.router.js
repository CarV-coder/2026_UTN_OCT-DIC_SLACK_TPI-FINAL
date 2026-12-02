import express from "express"
import {
    desactivateUser,
    getUserById,
    getUsers,
    reactivateUser,
    searchUsers,
    updateUser
} from "../controllers/user.controller.js"
import authMiddleware from "../middlewares/auth.middleware.js"

const user_router = express.Router()

user_router.get(
    "/",
    authMiddleware,
    getUsers
)

user_router.get(
    "/search",
    authMiddleware,
    searchUsers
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
    desactivateUser
)

user_router.put(
    "/:user_id/reactivate",
    reactivateUser
)

export default user_router
