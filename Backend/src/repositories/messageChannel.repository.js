import MessageChannel from "../models/messageChannel.model.js"

class MessageChannelRepository {
    async createMessageChannel(channel_id, member_id, content) {
        return await MessageChannel.create({
            fk_id_canal: channel_id,
            fk_id_miembro: member_id,
            contenido: content
        })
    }

    async getById(message_id) {
        return await MessageChannel.findById(message_id)
    }

    async deleteMessageChannel(message_id) {
        return await MessageChannel.findByIdAndDelete(message_id)
    }

    async deleteAllByChannelId(channel_id) {
        return await MessageChannel.deleteMany({ fk_id_canal: channel_id })
    }

    async updateMessageChannel(message_id, content) {
        return await MessageChannel.findByIdAndUpdate(
            message_id,
            { contenido: content },
            { returnDocument: 'after' }
        )
    }

    async getAllMessagesByChannelId(channel_id) {
        return await MessageChannel
            .find({ fk_id_canal: channel_id })
            .populate({
                path: 'fk_id_miembro',
                select: 'rol fk_id_usuario',
                populate: {
                    path: 'fk_id_usuario',
                    select: 'nombre email'
                }
            })
            .sort({ fecha_creacion: 1 })
    }
}
const messageChannel_repository = new MessageChannelRepository()
export default messageChannel_repository
