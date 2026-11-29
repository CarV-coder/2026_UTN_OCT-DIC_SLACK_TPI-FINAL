import {
    desactivateUser as desactivateUser_service,
    getAllUsers,
    getUserById as getUserById_service,
    searchUsers as searchUsers_service,
    updateUser as updateUser_service
} from "../services/user.service.js"

export async function getUsers(request, response) {
    const users = await getAllUsers()
    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Get users list",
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
        message: "Get user details successfully",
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
        message: "Users search completed successfully",
        data: {
            users
        }
    })
}

export async function updateUser(request, response) {
    const { user_id } = request.params
    const { nombre, username } = request.body || {}
    const user = await updateUser_service(user_id, { nombre: nombre ?? username })

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "User updated successfully",
        data: {
            user
        }
    })
}

export async function desactivateUser(request, response) {
    const { user_id } = request.params
    const user = await desactivateUser_service(user_id)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "User deactivated successfully",
        data: {
            user
        }
    })
}