import MessageChannel from "../models/messageChannel.model.js"

const MESSAGE_AUTHOR_POPULATE = {
    path: 'fk_id_miembro',
    select: 'rol fk_id_usuario',
    populate: {
        path: 'fk_id_usuario',
        select: 'nombre email'
    }
}

class MessageChannelRepository {
    async createMessageChannel(channel_id, member_id, content, attachments = []) {
        const created = await MessageChannel.create({
            fk_id_canal: channel_id,
            fk_id_miembro: member_id,
            contenido: content,
            attachments
        })
        return await created.populate(MESSAGE_AUTHOR_POPULATE)
    }

    async getById(message_id) {
        return await MessageChannel.findById(message_id).lean()
    }

    async deleteMessageChannel(message_id) {
        return await MessageChannel.findByIdAndDelete(message_id)
    }

    async deleteAllByChannelId(channel_id) {
        return await MessageChannel.deleteMany({ fk_id_canal: channel_id })
    }

    async deleteAllByChannelIds(channel_ids) {
        if (!channel_ids || channel_ids.length === 0) {
            return { deletedCount: 0 }
        }
        return await MessageChannel.deleteMany({ fk_id_canal: { $in: channel_ids } })
    }

    async getAttachmentsByChannelIds(channel_ids) {
        if (!channel_ids || channel_ids.length === 0) {
            return []
        }
        const docs = await MessageChannel
            .find({ fk_id_canal: { $in: channel_ids }, 'attachments.0': { $exists: true } })
            .select('attachments')
            .lean()
        return docs.flatMap((doc) => doc.attachments || [])
    }

    async updateMessageChannel(message_id, content) {
        return await MessageChannel.findByIdAndUpdate(
            message_id,
            { contenido: content },
            { returnDocument: 'after', runValidators: true }
        ).populate(MESSAGE_AUTHOR_POPULATE)
    }

    async getAllMessagesByChannelId(channel_id) {
        return await MessageChannel
            .find({ fk_id_canal: channel_id })
            .populate(MESSAGE_AUTHOR_POPULATE)
            .sort({ fecha_creacion: 1 })
            .lean()
    }
}
const messageChannel_repository = new MessageChannelRepository()
export default messageChannel_repository
