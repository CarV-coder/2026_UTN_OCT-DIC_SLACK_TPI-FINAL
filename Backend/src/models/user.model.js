import mongoose from "mongoose"

/* 
mongoose trabaja con schemas, basicamente nos permite definir que tipo de dato/estructura guardara un documento en una coleccion
*/
const userSchema = new mongoose.Schema(
    {
        nombre: {
            type: String,
            required: true,
            minlength: 2,
            maxlength: 50
        },
        email: {
            type: String,
            required: true,
            unique: true,
            maxlength: 50,
            lowercase: true,
            trim: true
        },
        password: {
            type: String,
            required: true,
            minlength: 8,
            maxlength: 100,
            select: false
        },
        fecha_creacion: {
            type: Date,
            default: Date.now
        },
        activo: {
            type: Boolean,
            default: true
        },
        email_verificado: {
            type: Boolean,
            default: false
        },
        /*
        Version del token: se incrementa al cambiar la contraseña.
        Los JWT y los links de reset emitidos con una version anterior dejan de valer.
        */
        token_version: {
            type: Number,
            default: 0
        },
        password_changed_at: {
            type: Date,
            default: null
        }
    }
)
userSchema.index({ activo: 1 })
export const USER_COLLECTION_NAME = 'Usuario'
const User = mongoose.model(USER_COLLECTION_NAME, userSchema)

export default User 