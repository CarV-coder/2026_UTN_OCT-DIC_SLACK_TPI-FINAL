import mongoose from "mongoose"
import directMessage_repository from "../repositories/directMessage.repository.js"
import member_repository from "../repositories/member.repository.js"
import messageChannel_repository from "../repositories/messageChannel.repository.js"
import ServerError from "../utils/error.util.js"
import { getChannelById } from "./channel.service.js"

const MAX_MESSAGE_LENGTH = 3000

function validateMessageContent(contenido) {
    if (!contenido || typeof contenido !== "string" || !contenido.trim()) {
        throw new ServerError("El contenido del mensaje es requerido", 400)
    }

    const trimmed_content = contenido.trim()
    if (trimmed_content.length > MAX_MESSAGE_LENGTH) {
        throw new ServerError(
            `El mensaje no puede superar los ${MAX_MESSAGE_LENGTH} caracteres`,
            400
        )
    }

    return trimmed_content
}

async function getValidReceiverMember(workspace_id, receiver_member_id, { requireActive = true } = {}) {
    if (!mongoose.Types.ObjectId.isValid(receiver_member_id)) {
        throw new ServerError("Receiver member id inválido", 400)
    }

    const receiver = await member_repository.getById(receiver_member_id)
    if (!receiver || String(receiver.fk_id_espacio_trabajo) !== String(workspace_id)) {
        throw new ServerError("Miembro receptor no encontrado en este workspace", 404)
    }

    if (requireActive && !receiver.activo) {
        throw new ServerError("El miembro receptor ya no pertenece a este workspace", 400)
    }

    if (receiver.invitacion_aceptada === false) {
        throw new ServerError("El miembro receptor aún no aceptó la invitación", 400)
    }

    return receiver
}

async function getChannelMessageOrThrow(workspace_id, channel_id, message_id) {
    await getChannelById(workspace_id, channel_id)

    if (!mongoose.Types.ObjectId.isValid(message_id)) {
        throw new ServerError("Message id inválido", 400)
    }

    const message = await messageChannel_repository.getById(message_id)
    if (!message || String(message.fk_id_canal) !== String(channel_id)) {
        throw new ServerError("Mensaje no encontrado", 404)
    }

    return message
}

async function getOwnedDirectMessageOrThrow(workspace_id, message_id, requester_membership) {
    if (!mongoose.Types.ObjectId.isValid(message_id)) {
        throw new ServerError("Message id inválido", 400)
    }

    const message = await directMessage_repository.getById(message_id)
    if (!message) {
        throw new ServerError("Mensaje directo no encontrado", 404)
    }

    if (String(message.fk_id_emisor) !== String(requester_membership._id)) {
        throw new ServerError("No tienes permisos sobre este mensaje directo", 403)
    }

    const receiver = await member_repository.getById(message.fk_id_receptor)
    if (receiver && String(receiver.fk_id_espacio_trabajo) !== String(workspace_id)) {
        throw new ServerError("Mensaje directo no pertenece a este workspace", 404)
    }

    return message
}

/* ==================== MENSAJES DE CANAL ==================== */

export async function createChannelMessage(workspace_id, channel_id, member_id, { contenido }) {
    await getChannelById(workspace_id, channel_id)
    const valid_content = validateMessageContent(contenido)

    return await messageChannel_repository.createMessageChannel(
        channel_id,
        member_id,
        valid_content
    )
}

export async function getChannelMessages(workspace_id, channel_id) {
    await getChannelById(workspace_id, channel_id)
    return await messageChannel_repository.getAllMessagesByChannelId(channel_id)
}

export async function updateChannelMessage(
    workspace_id,
    channel_id,
    message_id,
    requester_membership,
    { contenido }
) {
    const message = await getChannelMessageOrThrow(workspace_id, channel_id, message_id)

    if (String(message.fk_id_miembro) !== String(requester_membership._id)) {
        throw new ServerError("Solo el autor puede editar este mensaje", 403)
    }

    const valid_content = validateMessageContent(contenido)
    return await messageChannel_repository.updateMessageChannel(message_id, valid_content)
}

export async function deleteChannelMessage(
    workspace_id,
    channel_id,
    message_id,
    requester_membership
) {
    const message = await getChannelMessageOrThrow(workspace_id, channel_id, message_id)

    const is_author = String(message.fk_id_miembro) === String(requester_membership._id)
    const is_moderator = ["owner", "admin"].includes(requester_membership.rol)
    if (!is_author && !is_moderator) {
        throw new ServerError("No tienes permisos para eliminar este mensaje", 403)
    }

    return await messageChannel_repository.deleteMessageChannel(message_id)
}

/* ==================== MENSAJES DIRECTOS ==================== */

export async function sendDirectMessage(
    workspace_id,
    sender_member_id,
    receiver_member_id,
    { contenido }
) {
    await getValidReceiverMember(workspace_id, receiver_member_id)
    const valid_content = validateMessageContent(contenido)

    return await directMessage_repository.createDirectMessage(
        sender_member_id,
        receiver_member_id,
        valid_content
    )
}

export async function getDirectMessages(workspace_id, sender_member_id, receiver_member_id) {
    await getValidReceiverMember(workspace_id, receiver_member_id, { requireActive: false })
    return await directMessage_repository.getAllMessagesBetweenMembers(
        sender_member_id,
        receiver_member_id
    )
}

/*
Bandeja global de conversaciones directas del usuario.
Recorre todas sus membresias activas y devuelve una entrada por companero
de conversacion con el ultimo mensaje, el workspace al que pertenece y los
datos necesarios para navegar a /workspace/:workspace_id/dm/:member_id.
*/
export async function getDirectMessageConversations(user_id) {
    const memberships = await member_repository.getAllWorkspaceByUserId(user_id)
    if (memberships.length === 0) {
        return []
    }

    const membership_by_member_id = new Map(
        memberships.map((membership) => [String(membership.member_id), membership])
    )

    const messages = await directMessage_repository.getAllMessagesByMemberIds(
        memberships.map((membership) => membership.member_id)
    )

    const conversations = new Map()

    for (const message of messages) {
        const emisor = message.fk_id_emisor
        const receptor = message.fk_id_receptor
        if (!emisor || !receptor) {
            continue
        }

        const is_sender = membership_by_member_id.has(String(emisor._id))
        const is_receiver = membership_by_member_id.has(String(receptor._id))
        if (!is_sender && !is_receiver) {
            continue
        }

        const own_member = is_sender ? emisor : receptor
        const partner_member = is_sender ? receptor : emisor
        const own_membership = membership_by_member_id.get(String(own_member._id))
        const partner_user = partner_member.fk_id_usuario

        if (!own_membership || !partner_user) {
            continue
        }
        // Evitamos conversaciones con uno mismo (mismo usuario en dos espacios).
        if (String(partner_user._id) === String(user_id)) {
            continue
        }
        if (partner_member.activo === false) {
            continue
        }
        if (partner_member.invitacion_aceptada === false) {
            continue
        }

        const conversation_key = `${own_membership.workspace_id}:${partner_member._id}`

        // Los mensajes vienen ordenados del mas reciente al mas viejo:
        // el primero que aparece por conversacion es el ultimo mensaje.
        if (conversations.has(conversation_key)) {
            continue
        }

        conversations.set(conversation_key, {
            _id: conversation_key,
            workspace: {
                _id: own_membership.workspace_id,
                nombre: own_membership.workspace_nombre
            },
            partner_member_id: partner_member._id,
            partner: {
                _id: partner_user._id,
                nombre: partner_user.nombre || '',
                email: partner_user.email || '',
                rol: partner_member.rol
            },
            last_message: {
                _id: message._id,
                contenido: message.contenido,
                fecha_creacion: message.fecha_creacion,
                enviado_por_mi: is_sender
            }
        })
    }

    return Array.from(conversations.values()).sort(
        (a, b) =>
            new Date(b.last_message.fecha_creacion) -
            new Date(a.last_message.fecha_creacion)
    )
}

export async function updateDirectMessage(
    workspace_id,
    message_id,
    requester_membership,
    { contenido }
) {
    await getOwnedDirectMessageOrThrow(workspace_id, message_id, requester_membership)
    const valid_content = validateMessageContent(contenido)
    return await directMessage_repository.updateDirectMessage(message_id, valid_content)
}

export async function deleteDirectMessage(workspace_id, message_id, requester_membership) {
    await getOwnedDirectMessageOrThrow(workspace_id, message_id, requester_membership)
    return await directMessage_repository.deleteDirectMessage(message_id)
}
