import {
    deactivateUser as deactivateUser_service,
    getUserById as getUserById_service,
    updateUser as updateUser_service
} from "../services/user.service.js"
import ServerError from "../utils/error.util.js"

/*
Un usuario solo puede consultar, modificarse o desactivarse a si mismo.
Sin esto cualquier token valido permitia listar datos de todos o editar/desactivar a cualquier otro.
*/
function requireSelf(request, user_id) {
    if (String(request.user.id) !== String(user_id)) {
        throw new ServerError("No tienes permisos para acceder a este usuario", 403)
    }
}

export async function getUserById(request, response) {
    const user_id = request.params.user_id
    requireSelf(request, user_id)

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

export async function deactivateUser(request, response) {
    const { user_id } = request.params
    requireSelf(request, user_id)

    const user = await deactivateUser_service(user_id)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Usuario desactivado exitosamente",
        data: {
            user
        }
    })
}
