import mongoose from "mongoose"
import { MEMBER_COLLECTION_NAME } from "./member.model.js"
import { attachmentSchema } from "./attachment.model.js"

const directMessageSchema = new mongoose.Schema(
    {
        fk_id_emisor: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: MEMBER_COLLECTION_NAME
        },
        fk_id_receptor: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: MEMBER_COLLECTION_NAME
        },
        contenido: {
            type: String,
            default: "",
            maxlength: 3000
        },
        fecha_creacion: {
            type: Date,
            default: Date.now
        },
        attachments: {
            type: [attachmentSchema],
            default: []
        }
    }
)

directMessageSchema.index({ fk_id_emisor: 1, fk_id_receptor: 1, fecha_creacion: 1 })
directMessageSchema.index({ fk_id_receptor: 1, fk_id_emisor: 1, fecha_creacion: 1 })

export const DIRECT_MESSAGE_COLLECTION_NAME = "MensajeDirecto"
const DirectMessage = mongoose.model(DIRECT_MESSAGE_COLLECTION_NAME, directMessageSchema)

export default DirectMessage
