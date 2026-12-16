import DirectMessage from "../models/directMessage.model.js"

const DM_PARTICIPANTS_POPULATE = [
    {
        path: 'fk_id_emisor',
        select: 'rol fk_id_usuario',
        populate: {
            path: 'fk_id_usuario',
            select: 'nombre email'
        }
    },
    {
        path: 'fk_id_receptor',
        select: 'rol fk_id_usuario',
        populate: {
            path: 'fk_id_usuario',
            select: 'nombre email'
        }
    }
]

class DirectMessageRepository {
    async createDirectMessage(sender_member_id, receiver_member_id, content, attachments = []) {
        const created = await DirectMessage.create({
            fk_id_emisor: sender_member_id,
            fk_id_receptor: receiver_member_id,
            contenido: content,
            attachments
        })
        return await created.populate(DM_PARTICIPANTS_POPULATE)
    }

    async getById(message_id) {
        return await DirectMessage.findById(message_id).lean()
    }

    async deleteDirectMessage(message_id) {
        return await DirectMessage.findByIdAndDelete(message_id)
    }

    async getAttachmentsByMemberIds(member_ids) {
        if (!member_ids || member_ids.length === 0) {
            return []
        }
        const docs = await DirectMessage
            .find({
                $or: [
                    { fk_id_emisor: { $in: member_ids } },
                    { fk_id_receptor: { $in: member_ids } }
                ],
                'attachments.0': { $exists: true }
            })
            .select('attachments')
            .lean()
        return docs.flatMap((doc) => doc.attachments || [])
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
            { returnDocument: 'after', runValidators: true }
        ).populate(DM_PARTICIPANTS_POPULATE)
    }

    async getAllMessagesBetweenMembers(sender_member_id, receiver_member_id) {
        return await DirectMessage
            .find({
                $or: [
                    { fk_id_emisor: sender_member_id, fk_id_receptor: receiver_member_id },
                    { fk_id_emisor: receiver_member_id, fk_id_receptor: sender_member_id }
                ]
            })
            .populate(DM_PARTICIPANTS_POPULATE)
            .sort({ fecha_creacion: 1 })
            .lean()
    }
}
const directMessage_repository = new DirectMessageRepository()
export default directMessage_repository
