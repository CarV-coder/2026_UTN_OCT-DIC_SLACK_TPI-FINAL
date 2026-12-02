import mongoose from "mongoose"
import user_repository from "../repositories/user.repository.js"
import ServerError from "../utils/error.util.js"

const MAX_USERNAME_LENGTH = 50

function sanitizeUser(user) {
    return {
        _id: user._id,
        nombre: user.nombre,
        email: user.email,
        activo: user.activo,
        email_verificado: user.email_verificado,
        fecha_creacion: user.fecha_creacion
    }
}

export async function getAllUsers() {
    const users = await user_repository.get()
    return users.map(sanitizeUser)
}

export async function getUserById(user_id) {
    if (!mongoose.Types.ObjectId.isValid(user_id)) {
        throw new ServerError("User id inválido", 400)
    }

    const user = await user_repository.getById(user_id)
    if (!user || !user.activo) {
        throw new ServerError("User not found", 404)
    }

    return sanitizeUser(user)
}

export async function searchUsers(term) {
    if (!term || typeof term !== "string" || !term.trim()) {
        throw new ServerError("El término de búsqueda es requerido", 400)
    }

    const users = await user_repository.getBySearchTerm(term.trim())
    return users.map(sanitizeUser)
}

export async function updateUser(user_id, { nombre }) {
    if (!mongoose.Types.ObjectId.isValid(user_id)) {
        throw new ServerError("User id inválido", 400)
    }

    if (!nombre || typeof nombre !== "string" || !nombre.trim()) {
        throw new ServerError("El nombre es requerido", 400)
    }

    const trimmed_name = nombre.trim()
    if (trimmed_name.length > MAX_USERNAME_LENGTH) {
        throw new ServerError(
            `El nombre no puede superar los ${MAX_USERNAME_LENGTH} caracteres`,
            400
        )
    }

    const user_updated = await user_repository.updateById(user_id, {
        nombre: trimmed_name
    })

    if (!user_updated) {
        throw new ServerError("Usuario no encontrado", 404)
    }

    return sanitizeUser(user_updated)
}

export async function desactivateUser(user_id) {
    if (!mongoose.Types.ObjectId.isValid(user_id)) {
        throw new ServerError("Usuario id inválido", 400)
    }

    const existing_user = await user_repository.getById(user_id)
    if (!existing_user || !existing_user.activo) {
        throw new ServerError("Usuario no encontrado", 404)
    }

    const user_desactivated = await user_repository.softDeleteById(user_id)
    return sanitizeUser(user_desactivated)
}

export async function reactivateUser(user_id) {
    if (!mongoose.Types.ObjectId.isValid(user_id)) {
        throw new ServerError("Usuario id inválido", 400)
    }

    const existing_user = await user_repository.getById(user_id)
    if (!existing_user || existing_user.activo) {
        throw new ServerError("Usuario no encontrado", 404)
    }

    const user_reactivated = await user_repository.updateById(user_id, { activo: true })
    return sanitizeUser(user_reactivated)
}