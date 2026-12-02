import {
    desactivateUser as desactivateUser_service,
    getAllUsers,
    getUserById as getUserById_service,
    searchUsers as searchUsers_service,
    updateUser as updateUser_service,
    reactivateUser as reactivateUser_service
} from "../services/user.service.js"
import ServerError from "../utils/error.util.js"

/*
Un usuario solo puede modificarse o desactivarse a si mismo.
Sin esto cualquier token valido permitia editar/desactivar a cualquier otro.
*/
function requireSelf(request, user_id) {
    if (String(request.user.id) !== String(user_id)) {
        throw new ServerError("No tienes permisos para modificar este usuario", 403)
    }
}

export async function getUsers(request, response) {
    const users = await getAllUsers()
    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Lista de usuarios obtenida exitosamente",
        data: {
            users
        }
    })
}

export async function getUserById(request, response) {
    const user_id = request.params.user_id
    const user = await getUserById_service(user_id)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Detalles del usuario obtenidos exitosamente",
        data: {
            user
        }
    })
}

export async function searchUsers(request, response) {
    const term = request.query.term || request.query.q
    const users = await searchUsers_service(term)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Usuarios encontrados exitosamente",
        data: {
            users
        }
    })
}

export async function updateUser(request, response) {
    const { user_id } = request.params
    requireSelf(request, user_id)

    const { nombre, username } = request.body || {}
    const user = await updateUser_service(user_id, { nombre: nombre ?? username })

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Usuario actualizado exitosamente",
        data: {
            user
        }
    })
}

export async function desactivateUser(request, response) {
    const { user_id } = request.params
    requireSelf(request, user_id)

    const user = await desactivateUser_service(user_id)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Usuario desactivado exitosamente",
        data: {
            user
        }
    })
}

export async function reactivateUser(request, response) {
    const { user_id } = request.params
    requireSelf(request, user_id)

    const user = await reactivateUser_service(user_id)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Usuario reactivado exitosamente",
        data: {
            user
        }
    })
}