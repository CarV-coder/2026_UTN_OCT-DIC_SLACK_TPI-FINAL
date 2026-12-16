import mongoose from 'mongoose'
import { CHANNEL_COLLECTION_NAME } from './channel.model.js'
import { MEMBER_COLLECTION_NAME } from './member.model.js'
import { attachmentSchema } from './attachment.model.js'

const messageChannelSchema = new mongoose.Schema(
    {
        contenido: {
            type: String,
            default: '',
            maxlength: 3000
        },
        fecha_creacion: {
            type: Date,
            default: Date.now
        },
        fk_id_canal: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: CHANNEL_COLLECTION_NAME
        },
        fk_id_miembro: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: MEMBER_COLLECTION_NAME
        },
        attachments: {
            type: [attachmentSchema],
            default: []
        }
    }
)

messageChannelSchema.index({ fk_id_canal: 1, fecha_creacion: 1 })

export const MESSAGE_CHANNEL_COLLECTION_NAME = 'MensajeCanal'
const MessageChannel = mongoose.model(MESSAGE_CHANNEL_COLLECTION_NAME, messageChannelSchema)

export default MessageChannel
