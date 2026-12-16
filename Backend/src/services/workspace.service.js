import channel_repository from "../repositories/channel.repository.js"
import directMessage_repository from "../repositories/directMessage.repository.js"
import member_repository from "../repositories/member.repository.js"
import messageChannel_repository from "../repositories/messageChannel.repository.js"
import workspace_repository from "../repositories/workspace.repository.js"
import { deleteFiles } from "../files/file.service.js"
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
    let default_channels = []

    try {
        [owner_membership, default_channels] = await Promise.all([
            member_repository.create(
                user_id,
                workspace_created._id,
                "owner",
                true
            ),
            channel_repository.createChannels(
                DEFAULT_WORKSPACE_CHANNELS,
                workspace_created._id
            )
        ])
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
    const memberships = await member_repository.getAllWorkspacesByUserId(user_id)

    // El repositorio devuelve datos crudos; el DTO se arma en la capa de servicio.
    return memberships
        .filter((membership) => membership.fk_id_espacio_trabajo)
        .map((membership) => ({
            member_id: membership._id,
            member_rol: membership.rol,
            workspace_id: membership.fk_id_espacio_trabajo._id,
            workspace_nombre: membership.fk_id_espacio_trabajo.nombre,
            workspace_description: membership.fk_id_espacio_trabajo.description,
            workspace_fecha_creacion: membership.fk_id_espacio_trabajo.fecha_creacion
        }))
}

export async function updateWorkspace(workspace_id, { name, description }) {
    const update_data = validateWorkspaceFields({ name, description })

    if (Object.keys(update_data).length === 0) {
        throw new ServerError("Debes enviar al menos el nombre o la descripción para actualizar", 400)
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

    const channel_ids = channels.map((channel) => channel._id)
    const [channel_attachments, dm_attachments] = await Promise.all([
        messageChannel_repository.getAttachmentsByChannelIds(channel_ids),
        directMessage_repository.getAttachmentsByMemberIds(member_ids)
    ])

    await Promise.all([
        messageChannel_repository.deleteAllByChannelIds(channel_ids),
        directMessage_repository.deleteAllByMemberIds(member_ids),
        channel_repository.deleteAllByWorkspaceId(workspace_id),
        member_repository.deleteAllByWorkspaceId(workspace_id)
    ])

    const workspace_deleted = await workspace_repository.deleteById(workspace_id)
    if (!workspace_deleted) {
        throw new ServerError("Workspace no encontrado", 404)
    }

    await deleteFiles([...channel_attachments, ...dm_attachments])

    return workspace_deleted
}
