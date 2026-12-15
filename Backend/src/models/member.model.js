import mongoose from 'mongoose'
import { USER_COLLECTION_NAME } from './user.model.js'
import { WORKSPACE_COLLECTION_NAME } from './workspace.model.js'

const memberSchema = new mongoose.Schema(
    {
        fk_id_usuario:{
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: USER_COLLECTION_NAME /* La coleccion a la que hacemos referencia */
        },
        fk_id_espacio_trabajo: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: WORKSPACE_COLLECTION_NAME
        },
        rol: {
            type: String,
            enum: ['user', 'admin', 'owner'],
            default: 'user'
        },
        fecha_creacion: {
            type: Date,
            default: Date.now
        },
        activo: {
            type: mongoose.Schema.Types.Boolean,
            default: true
        },
        invitacion_aceptada: {
            type: mongoose.Schema.Types.Boolean,
            default: false
        }
    }
)

memberSchema.index(
    { fk_id_usuario: 1, fk_id_espacio_trabajo: 1 },
    { unique: true }
)
memberSchema.index({ fk_id_espacio_trabajo: 1, activo: 1 })

export const MEMBER_COLLECTION_NAME = 'Miembro'
const Member = mongoose.model(MEMBER_COLLECTION_NAME, memberSchema)

export default Member