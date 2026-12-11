import DirectMessage from "../models/directMessage.model.js"

class DirectMessageRepository {
    async createDirectMessage(sender_member_id, receiver_member_id, content) {
        return await DirectMessage.create({
            fk_id_emisor: sender_member_id,
            fk_id_receptor: receiver_member_id,
            contenido: content
        })
    }

    async getById(message_id) {
        return await DirectMessage.findById(message_id)
    }

    async deleteDirectMessage(message_id) {
        return await DirectMessage.findByIdAndDelete(message_id)
    }

    async deleteAllByMemberIds(member_ids) {
        if (!member_ids || member_ids.length === 0) {
            return { deletedCount: 0 }
        }
        return await DirectMessage.deleteMany({
            $or: [
                { fk_id_emisor: { $in: member_ids } },
                { fk_id_receptor: { $in: member_ids } }
            ]
        })
    }

    async updateDirectMessage(message_id, content) {
        return await DirectMessage.findByIdAndUpdate(
            message_id,
            { contenido: content },
            { returnDocument: 'after' }
        )
    }

    async getAllMessagesBetweenMembers(sender_member_id, receiver_member_id) {
        return await DirectMessage
            .find({
                $or: [
                    { fk_id_emisor: sender_member_id, fk_id_receptor: receiver_member_id },
                    { fk_id_emisor: receiver_member_id, fk_id_receptor: sender_member_id }
                ]
            })
            .populate({
                path: 'fk_id_emisor',
                select: 'rol fk_id_usuario',
                populate: {
                    path: 'fk_id_usuario',
                    select: 'nombre email'
                }
            })
            .populate({
                path: 'fk_id_receptor',
                select: 'rol fk_id_usuario',
                populate: {
                    path: 'fk_id_usuario',
                    select: 'nombre email'
                }
            })
            .sort({ fecha_creacion: 1 })
    }

    /*
    Trae todos los mensajes directos en los que participa alguna de las
    membresias del usuario. Se usa para armar la bandeja de conversaciones
    de /direct-messages: el orden descendente permite quedarse con el
    primer mensaje de cada conversacion (el mas reciente).
    */
    async getAllMessagesByMemberIds(member_ids) {
        if (!member_ids || member_ids.length === 0) {
            return []
        }

        return await DirectMessage
            .find({
                $or: [
                    { fk_id_emisor: { $in: member_ids } },
                    { fk_id_receptor: { $in: member_ids } }
                ]
            })
            .populate({
                path: 'fk_id_emisor',
                select: 'rol activo invitacion_aceptada fk_id_usuario',
                populate: {
                    path: 'fk_id_usuario',
                    select: 'nombre email'
                }
            })
            .populate({
                path: 'fk_id_receptor',
                select: 'rol activo invitacion_aceptada fk_id_usuario',
                populate: {
                    path: 'fk_id_usuario',
                    select: 'nombre email'
                }
            })
            .sort({ fecha_creacion: -1 })
    }
}
const directMessage_repository = new DirectMessageRepository()
export default directMessage_repository
