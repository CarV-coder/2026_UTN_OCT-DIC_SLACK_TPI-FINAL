import mongoose from "mongoose"
import channel_repository from "../repositories/channel.repository.js"
import messageChannel_repository from "../repositories/messageChannel.repository.js"
import { deleteFiles } from "../files/file.service.js"
import ServerError from "../utils/error.util.js"

const MAX_CHANNEL_DESCRIPTION_LENGTH = 500
const MAX_CHANNEL_NAME_LENGTH = 30

function validateChannelFields({ name, description }, { requireName = false } = {}) {
    const update_data = {}

    if (requireName || name !== undefined) {
        if (!name || typeof name !== "string" || !name.trim()) {
            throw new ServerError("El nombre del canal es requerido", 400)
        }
        const trimmed_name = name.trim()
        if (trimmed_name.length > MAX_CHANNEL_NAME_LENGTH) {
            throw new ServerError(
                `El nombre del canal no puede superar los ${MAX_CHANNEL_NAME_LENGTH} caracteres`,
                400
            )
        }
        update_data.name = trimmed_name
    }

    if (description !== undefined) {
        if (typeof description !== "string") {
            throw new ServerError("La descripción debe ser un texto", 400)
        }
        const trimmed_description = description.trim()
        if (trimmed_description.length > MAX_CHANNEL_DESCRIPTION_LENGTH) {
            throw new ServerError(
                `La descripción no puede superar los ${MAX_CHANNEL_DESCRIPTION_LENGTH} caracteres`,
                400
            )
        }
        update_data.description = trimmed_description
    }

    return update_data
}

export async function createChannel(workspace_id, { name, description }) {
    const { name: valid_name, description: valid_description } = validateChannelFields(
        { name, description },
        { requireName: true }
    )

    const existing_channel = await channel_repository.getByNameAndWorkspaceId(
        valid_name,
        workspace_id
    )
    if (existing_channel) {
        throw new ServerError("Ya existe un canal con ese nombre en el workspace", 400)
    }

    return await channel_repository.createChannel(valid_name, valid_description, workspace_id)
}

export async function getChannelsByWorkspaceId(workspace_id) {
    return await channel_repository.getAllChannelsByWorkspaceId(workspace_id)
}

export async function getChannelById(workspace_id, channel_id) {
    if (!mongoose.Types.ObjectId.isValid(channel_id)) {
        throw new ServerError("Id de canal inválido", 400)
    }

    const channel = await channel_repository.getById(channel_id)
    if (!channel || String(channel.fk_id_espacio_trabajo) !== String(workspace_id)) {
        throw new ServerError("Canal no encontrado", 404)
    }

    return channel
}

export async function updateChannel(workspace_id, channel_id, { name, description }) {
    const current_channel = await getChannelById(workspace_id, channel_id)
    const update_data = validateChannelFields({ name, description })

    if (Object.keys(update_data).length === 0) {
        throw new ServerError("Debes enviar al menos el nombre o la descripción para actualizar", 400)
    }

    if (update_data.name && update_data.name !== current_channel.name) {
        const duplicate = await channel_repository.getByNameAndWorkspaceId(
            update_data.name,
            workspace_id
        )
        if (duplicate) {
            throw new ServerError("Ya existe un canal con ese nombre en el workspace", 400)
        }
    }

    return await channel_repository.updateById(channel_id, update_data)
}

export async function deleteChannel(workspace_id, channel_id) {
    await getChannelById(workspace_id, channel_id)
    const attachments = await messageChannel_repository.getAttachmentsByChannelIds([channel_id])
    await messageChannel_repository.deleteAllByChannelId(channel_id)
    const deleted_channel = await channel_repository.deleteById(channel_id)
    if (deleted_channel) {
        await deleteFiles(attachments)
    }
    return deleted_channel
}

export async function searchChannels(workspace_id, term) {
    if (!term || typeof term !== "string" || !term.trim()) {
        throw new ServerError("El término de búsqueda es requerido", 400)
    }

    return await channel_repository.getBySearchTerm(term.trim(), workspace_id)
}
