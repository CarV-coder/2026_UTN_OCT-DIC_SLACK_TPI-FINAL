import channel_repository from "../repositories/channel.repository.js"
import directMessage_repository from "../repositories/directMessage.repository.js"
import member_repository from "../repositories/member.repository.js"
import messageChannel_repository from "../repositories/messageChannel.repository.js"
import workspace_repository from "../repositories/workspace.repository.js"
import ServerError from "../utils/error.util.js"

const MAX_WORKSPACE_NAME_LENGTH = 30
const MAX_WORKSPACE_DESCRIPTION_LENGTH = 255
const DEFAULT_WORKSPACE_CHANNELS = ["Informal", "Nuevo-canal"]

function validateWorkspaceFields({ name, description }, { requireName = false } = {}) {
    const update_data = {}

    if (requireName || name !== undefined) {
        if (!name || typeof name !== "string" || !name.trim()) {
            throw new ServerError("El nombre del workspace es requerido", 400)
        }
        const trimmed_name = name.trim()
        if (trimmed_name.length > MAX_WORKSPACE_NAME_LENGTH) {
            throw new ServerError(
                `El nombre del workspace no puede superar los ${MAX_WORKSPACE_NAME_LENGTH} caracteres`,
                400
            )
        }
        update_data.nombre = trimmed_name
    }

    if (description !== undefined) {
        if (typeof description !== "string") {
            throw new ServerError("La descripción debe ser un texto", 400)
        }
        const trimmed_description = description.trim()
        if (trimmed_description.length > MAX_WORKSPACE_DESCRIPTION_LENGTH) {
            throw new ServerError(
                `La descripción no puede superar los ${MAX_WORKSPACE_DESCRIPTION_LENGTH} caracteres`,
                400
            )
        }
        update_data.description = trimmed_description
    }

    return update_data
}

export async function createWorkspace(user_id, { name, description }) {
    const { nombre, description: valid_description } = validateWorkspaceFields(
        { name, description },
        { requireName: true }
    )

    const workspace_created = await workspace_repository.createWorkspace(nombre, valid_description)
    let owner_membership
    const default_channels = []

    try {
        owner_membership = await member_repository.create(
            user_id,
            workspace_created._id,
            "owner",
            true
        )

        for (const channel_name of DEFAULT_WORKSPACE_CHANNELS) {
            default_channels.push(
                await channel_repository.createChannel(
                    channel_name,
                    "",
                    workspace_created._id
                )
            )
        }
    } catch (error) {
        await Promise.allSettled([
            channel_repository.deleteAllByWorkspaceId(workspace_created._id),
            member_repository.deleteAllByWorkspaceId(workspace_created._id),
            workspace_repository.deleteById(workspace_created._id)
        ])
        throw error
    }

    return {
        workspace_created,
        owner_membership,
        default_channels
    }
}

export async function getWorkspacesByUserId(user_id) {
    return await member_repository.getAllWorkspaceByUserId(user_id)
}

export async function updateWorkspace(workspace_id, { name, description }) {
    const update_data = validateWorkspaceFields({ name, description })

    if (Object.keys(update_data).length === 0) {
        throw new ServerError("Debes enviar al menos name o description para actualizar", 400)
    }

    const workspace_updated = await workspace_repository.updateById(workspace_id, update_data)
    if (!workspace_updated) {
        throw new ServerError("Workspace no encontrado", 404)
    }

    return workspace_updated
}

export async function deleteWorkspace(workspace_id) {
    const [channels, member_ids] = await Promise.all([
        channel_repository.getAllChannelsByWorkspaceId(workspace_id),
        member_repository.getAllIdsByWorkspaceId(workspace_id)
    ])

    await Promise.all([
        ...channels.map((channel) => messageChannel_repository.deleteAllByChannelId(channel._id)),
        directMessage_repository.deleteAllByMemberIds(member_ids)
    ])

    await channel_repository.deleteAllByWorkspaceId(workspace_id)
    await member_repository.deleteAllByWorkspaceId(workspace_id)

    const workspace_deleted = await workspace_repository.deleteById(workspace_id)
    if (!workspace_deleted) {
        throw new ServerError("Workspace no encontrado", 404)
    }

    return workspace_deleted
}
