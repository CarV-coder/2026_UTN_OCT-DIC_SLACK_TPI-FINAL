import mongoose from "mongoose"
import directMessage_repository from "../repositories/directMessage.repository.js"
import member_repository from "../repositories/member.repository.js"
import messageChannel_repository from "../repositories/messageChannel.repository.js"
import ServerError from "../utils/error.util.js"
import { getChannelById } from "./channel.service.js"
import {
    cleanupTempFiles,
    deleteFiles,
    normalizeDirectAttachments,
    uploadFiles
} from "../files/file.service.js"
import { MAX_UPLOAD_FILES } from "../files/file.validation.js"

const MAX_MESSAGE_LENGTH = 3000

function validateMessageContent(contenido, hasAttachments = false) {

    if (typeof contenido !== "string") {
        contenido = "";
    }

    const trimmed_content = contenido.trim();

    if (!trimmed_content && !hasAttachments) {
        throw new ServerError(
            "El mensaje debe contener texto o archivos",
            400
        );
    }

    if (trimmed_content.length > MAX_MESSAGE_LENGTH) {
        throw new ServerError(
            `El mensaje no puede superar los ${MAX_MESSAGE_LENGTH} caracteres`,
            400
        );
    }

    return trimmed_content;
}

async function getValidReceiverMember(workspace_id, receiver_member_id, { requireActive = true } = {}) {
    if (!mongoose.Types.ObjectId.isValid(receiver_member_id)) {
        throw new ServerError("Id de miembro receptor inválido", 400)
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
        throw new ServerError("Id de mensaje inválido", 400)
    }

    const message = await messageChannel_repository.getById(message_id)
    if (!message || String(message.fk_id_canal) !== String(channel_id)) {
        throw new ServerError("Mensaje no encontrado", 404)
    }

    return message
}

async function getOwnedDirectMessageOrThrow(workspace_id, message_id, requester_membership) {
    if (!mongoose.Types.ObjectId.isValid(message_id)) {
        throw new ServerError("Id de mensaje inválido", 400)
    }

    const message = await directMessage_repository.getById(message_id)
    if (!message) {
        throw new ServerError("Mensaje directo no encontrado", 404)
    }

    if (String(message.fk_id_emisor) !== String(requester_membership._id)) {
        throw new ServerError("No tienes permisos sobre este mensaje directo", 403)
    }

    /* Si el receptor no existe o es de otro workspace, el mensaje tampoco
    pertenece a este workspace. Antes se saltaba la validacion cuando receiver era null. */
    const receiver = await member_repository.getById(message.fk_id_receptor)
    if (!receiver || String(receiver.fk_id_espacio_trabajo) !== String(workspace_id)) {
        throw new ServerError("Mensaje directo no pertenece a este workspace", 404)
    }

    return message
}

function validateTotalAttachments(files_count, direct_attachments_count) {
    if (files_count + direct_attachments_count > MAX_UPLOAD_FILES) {
        throw new ServerError(
            `No puedes adjuntar más de ${MAX_UPLOAD_FILES} archivos por mensaje`,
            400
        );
    }
}

/* ==================== MENSAJES DE CANAL ==================== */

export async function createChannelMessage(
    workspace_id,
    channel_id,
    member_id,
    { contenido, attachments: direct_attachments = [] },
    files = [],
    user_id
) {
    let direct_uploaded = [];
    let attachments = [];

    try {
        direct_uploaded = await normalizeDirectAttachments(
            direct_attachments,
            user_id
        );
        validateTotalAttachments(files.length, direct_uploaded.length);

        await getChannelById(workspace_id, channel_id);

        const server_uploaded = await uploadFiles(files);
        attachments = [...server_uploaded, ...direct_uploaded];

        const valid_content = validateMessageContent(
            contenido,
            attachments.length > 0
        );

        return await messageChannel_repository.createMessageChannel(
            channel_id,
            member_id,
            valid_content,
            attachments
        );

    } catch (error) {
        // Si falla cualquier paso, borramos lo que ya se haya subido (servidor o cliente).
        await deleteFiles([...attachments, ...direct_uploaded]);
        throw error;
    } finally {
        await cleanupTempFiles(files);
    }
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

    const deleted_message = await messageChannel_repository.deleteMessageChannel(message_id)
    if (deleted_message) {
        await deleteFiles(message.attachments || [])
    }

    return deleted_message
}

/* ==================== MENSAJES DIRECTOS ==================== */

export async function sendDirectMessage(
    workspace_id,
    sender_member_id,
    receiver_member_id,
    { contenido, attachments: direct_attachments = [] },
    files = [],
    user_id
) {
    let direct_uploaded = [];
    let attachments = [];

    try {
        direct_uploaded = await normalizeDirectAttachments(
            direct_attachments,
            user_id
        );
        validateTotalAttachments(files.length, direct_uploaded.length);

        await getValidReceiverMember(
            workspace_id,
            receiver_member_id
        );

        const server_uploaded = await uploadFiles(files);
        attachments = [...server_uploaded, ...direct_uploaded];

        const valid_content = validateMessageContent(
            contenido,
            attachments.length > 0
        );

        return await directMessage_repository.createDirectMessage(
            sender_member_id,
            receiver_member_id,
            valid_content,
            attachments
        );

    } catch (error) {
        await deleteFiles([...attachments, ...direct_uploaded]);
        throw error;
    } finally {
        await cleanupTempFiles(files);
    }
}

export async function getDirectMessages(workspace_id, sender_member_id, receiver_member_id) {
    await getValidReceiverMember(workspace_id, receiver_member_id, { requireActive: false })
    return await directMessage_repository.getAllMessagesBetweenMembers(
        sender_member_id,
        receiver_member_id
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
    const message = await getOwnedDirectMessageOrThrow(
        workspace_id,
        message_id,
        requester_membership
    )
    const deleted_message = await directMessage_repository.deleteDirectMessage(message_id)
    if (deleted_message) {
        await deleteFiles(message.attachments || [])
    }

    return deleted_message
}
