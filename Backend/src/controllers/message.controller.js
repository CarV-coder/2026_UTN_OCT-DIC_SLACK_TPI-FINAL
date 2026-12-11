import {
    createChannelMessage as createChannelMessage_service,
    deleteChannelMessage as deleteChannelMessage_service,
    deleteDirectMessage as deleteDirectMessage_service,
    getChannelMessages as getChannelMessages_service,
    getDirectMessageConversations as getDirectMessageConversations_service,
    getDirectMessages as getDirectMessages_service,
    sendDirectMessage as sendDirectMessage_service,
    updateChannelMessage as updateChannelMessage_service,
    updateDirectMessage as updateDirectMessage_service
} from "../services/message.service.js"

function extractMessageContent(body) {
    const { contenido, content } = body || {}
    return { contenido: contenido ?? content }
}

/* ==================== MENSAJES DE CANAL ==================== */

export async function createChannelMessage(request, response) {
    const { workspace_id, channel_id } = request.params
    const message = await createChannelMessage_service(
        workspace_id,
        channel_id,
        request.membership._id,
        extractMessageContent(request.body)
    )

    return response.status(201).send({
        ok: true,
        status: 201,
        message: "Mensaje enviado correctamente",
        data: {
            message
        }
    })
}

export async function getChannelMessages(request, response) {
    const { workspace_id, channel_id } = request.params
    const messages = await getChannelMessages_service(workspace_id, channel_id)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Mensajes del canal obtenidos correctamente",
        data: {
            messages
        }
    })
}

export async function updateChannelMessage(request, response) {
    const { workspace_id, channel_id, message_id } = request.params
    const message = await updateChannelMessage_service(
        workspace_id,
        channel_id,
        message_id,
        request.membership,
        extractMessageContent(request.body)
    )

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Mensaje actualizado correctamente",
        data: {
            message
        }
    })
}

export async function deleteChannelMessage(request, response) {
    const { workspace_id, channel_id, message_id } = request.params
    const message = await deleteChannelMessage_service(
        workspace_id,
        channel_id,
        message_id,
        request.membership
    )

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Mensaje eliminado correctamente",
        data: {
            message
        }
    })
}

/* ==================== MENSAJES DIRECTOS ==================== */

export async function sendDirectMessage(request, response) {
    const { workspace_id, receiver_member_id } = request.params
    const message = await sendDirectMessage_service(
        workspace_id,
        request.membership._id,
        receiver_member_id,
        extractMessageContent(request.body)
    )

    return response.status(201).send({
        ok: true,
        status: 201,
        message: "Mensaje directo enviado correctamente",
        data: {
            message
        }
    })
}

export async function getDirectMessages(request, response) {
    const { workspace_id, receiver_member_id } = request.params
    const messages = await getDirectMessages_service(
        workspace_id,
        request.membership._id,
        receiver_member_id
    )

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Mensajes directos obtenidos correctamente",
        data: {
            messages
        }
    })
}

/*
Bandeja global: todas las conversaciones directas del usuario autenticado,
sin depender de un workspace en la URL.
*/
export async function getDirectMessageConversations(request, response) {
    const conversations = await getDirectMessageConversations_service(request.user.id)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Conversaciones directas obtenidas correctamente",
        data: {
            conversations
        }
    })
}

export async function updateDirectMessage(request, response) {
    const { workspace_id, message_id } = request.params
    const message = await updateDirectMessage_service(
        workspace_id,
        message_id,
        request.membership,
        extractMessageContent(request.body)
    )

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Mensaje directo actualizado correctamente",
        data: {
            message
        }
    })
}

export async function deleteDirectMessage(request, response) {
    const { workspace_id, message_id } = request.params
    const message = await deleteDirectMessage_service(
        workspace_id,
        message_id,
        request.membership
    )

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Mensaje directo eliminado correctamente",
        data: {
            message
        }
    })
}
