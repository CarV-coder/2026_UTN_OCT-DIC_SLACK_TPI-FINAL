import {
    createChannel as createChannel_service,
    deleteChannel as deleteChannel_service,
    getChannelById as getChannelById_service,
    getChannelsByWorkspaceId,
    searchChannels as searchChannels_service,
    updateChannel as updateChannel_service
} from "../services/channel.service.js"

export async function createChannel(request, response) {
    const { workspace_id } = request.params
    const { name, description } = request.body || {}

    const channel = await createChannel_service(workspace_id, { name, description })

    return response.status(201).send({
        ok: true,
        status: 201,
        message: "Canal creado correctamente",
        data: {
            channel
        }
    })
}

export async function getChannels(request, response) {
    const { workspace_id } = request.params
    const channels = await getChannelsByWorkspaceId(workspace_id)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Canales obtenidos correctamente",
        data: {
            channels
        }
    })
}

export async function searchChannels(request, response) {
    const { workspace_id } = request.params
    const term = request.query.term || request.query.q

    const channels = await searchChannels_service(workspace_id, term)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Búsqueda de canales completada",
        data: {
            channels
        }
    })
}

export async function getChannelById(request, response) {
    const { workspace_id, channel_id } = request.params
    const channel = await getChannelById_service(workspace_id, channel_id)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Canal obtenido correctamente",
        data: {
            channel
        }
    })
}

export async function updateChannel(request, response) {
    const { workspace_id, channel_id } = request.params
    const { name, description } = request.body || {}

    const channel = await updateChannel_service(workspace_id, channel_id, { name, description })

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Canal actualizado correctamente",
        data: {
            channel
        }
    })
}

export async function deleteChannel(request, response) {
    const { workspace_id, channel_id } = request.params
    const channel = await deleteChannel_service(workspace_id, channel_id)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Canal eliminado correctamente",
        data: {
            channel
        }
    })
}
