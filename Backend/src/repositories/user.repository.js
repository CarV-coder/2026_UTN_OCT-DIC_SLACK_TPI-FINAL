/* 
Un repository es donde manejamos la comunicacion con nuestros datos (Generalmente la DB)
*/

import User from "../models/user.model.js"
import { escapeRegex } from "../utils/regex.util.js"

const PUBLIC_USER_FIELDS = 'nombre email activo email_verificado fecha_creacion'

class UserRepository {

    async create(nombre, email, password) {
        return await User.create({ nombre: nombre, email: email, password: password })
    }

    async get() {
        return await User.find({ activo: true }).select(PUBLIC_USER_FIELDS).lean()
    }

    async getBySearchTerm(term) {
        return await User.find({
            nombre: {
                $regex: escapeRegex(term),
                $options: 'i' //Permite buscar de forma 'no case sensitive' (Sin diferenciar entre mayus y minus)
            },
            activo: true
        })
            .select(PUBLIC_USER_FIELDS)
            .limit(5)
            .lean()
    }

    async getById(user_id) {
        return await User
            .findById(user_id)
            .select(`${PUBLIC_USER_FIELDS} token_version`)
            .lean()
    }

    /*
    Datos minimos que necesita el middleware de auth para validar la sesion.
    Evita traer el hash de la contraseña en cada request.
    */
    async getAuthStateById(user_id) {
        return await User
            .findById(user_id)
            .select('activo token_version')
            .lean()
    }

    async softDeleteById(user_id) {
        return await User.findOneAndUpdate(
            { _id: user_id, activo: true },
            {
                $set: { activo: false },
                // Invalida los JWT y los links de reset emitidos antes de desactivar
                $inc: { token_version: 1 }
            },
            { returnDocument: 'after', runValidators: true }
        )
    }

    async deleteById(user_id) {
        return await User.findByIdAndDelete(user_id)
    }

    /*
    Reactiva una cuenta desactivada e invalida el link de reactivacion.
    El $inc de token_version hace que el JWT de reactivacion sea de un solo uso.
    */
    async reactivateById(user_id) {
        return await User.findOneAndUpdate(
            { _id: user_id, activo: false },
            {
                $set: { activo: true },
                $inc: { token_version: 1 }
            },
            { returnDocument: 'after', runValidators: true }
        )
    }

    async getByEmail(email) {
        return await User
            .findOne({ email: String(email).trim().toLowerCase() })
            .select(`${PUBLIC_USER_FIELDS} token_version`)
            .lean()
    }

    async getByEmailWithPassword(email) {
        return await User
            .findOne({ email: String(email).trim().toLowerCase() })
            .select("+password")
            .lean()
    }

    async updateById(user_id, update_data) {
        return await User.findByIdAndUpdate(
            user_id,
            update_data,
            { returnDocument: 'after', runValidators: true }
        )
    }

    async updatePasswordById(user_id, password_hash) {
        return await User.findByIdAndUpdate(
            user_id,
            {
                $set: {
                    password: password_hash,
                    password_changed_at: new Date()
                },
                // Invalida los JWT y los links de reset emitidos antes del cambio
                $inc: { token_version: 1 }
            },
            { returnDocument: 'after', runValidators: true }
        )
    }

}

//El UserRepostory es un sigleton, solo tiene una instancia
const user_repository = new UserRepository()

export default user_repository
