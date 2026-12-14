import mongoose from 'mongoose'
import { USER_COLLECTION_NAME } from './user.model.js'

const requestLogSchema = new mongoose.Schema(
    {
        ip: {
            type: String,
            required: true
        },
        url: {
            type: String,
            required: true
        },
        endpoint: {
            type: String,
            required: true
        },
        metodo: {
            type: String,
            required: true,
            uppercase: true
        },
        status: {
            type: Number,
            default: null
        },
        tiempo_ejecucion_ms: {
            type: Number,
            required: true,
            min: 0
        },
        timestamp: {
            type: Date,
            default: Date.now
        },
        user_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: USER_COLLECTION_NAME,
            default: null
        }
    },
    {
        versionKey: false
    }
)

// Las consultas habituales seran "ultimos accesos" y "accesos de un usuario".
requestLogSchema.index({ timestamp: -1 })
requestLogSchema.index({ user_id: 1, timestamp: -1 })

export const REQUEST_LOG_COLLECTION_NAME = 'RegistroConsulta'
const RequestLog = mongoose.model(REQUEST_LOG_COLLECTION_NAME, requestLogSchema)

export default RequestLog
