/* 
Un repository es donde manejamos la comunicacion con nuestros datos (Generalmente la DB)
*/

import User from "../models/user.model.js"
import { escapeRegex } from "../utils/regex.util.js"

class UserRepository {

    async create(nombre, email, password) {
        return await User.create({ nombre: nombre, email: email, password: password })
    }

    async get() {
        const result = await User.find({ activo: true })
        return result
    }

    async getByCreationDate(min_date, max_date) {
        const result = await User.find({
            fecha_creacion: {
                $gte: new Date(min_date), //Establece una fecha minima
                $lt: new Date(max_date) //Establece una fecha maxima
            }
        })
        return result
    }

    async getByName(name) {
        const result = await User.find({
            nombre: name,
            activo: true
        })
        return result
    }

    async getBySearchTerm(term) {
        const result = await User.find({
            nombre: {
                $regex: escapeRegex(term),
                $options: 'i' //Permite buscar de forma 'no case sensitive' (Sin diferenciar entre mayus y minus)
            },
            activo: true
        })
            .limit(5)

        return result
    }

    async getById(user_id) {
        const result = await User.findById(user_id)

        return result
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
        return await User.findByIdAndUpdate(
            user_id,
            {
                $set: { activo: false },
                // Invalida los JWT y los links de reset emitidos antes de desactivar
                $inc: { token_version: 1 }
            },
            { returnDocument: 'after' }
        )
    }

    async deleteById(user_id) {
        return await User.findByIdAndDelete(user_id)
    }

    async getByEmail(email) {
        //Te devuelve null (si no encuentra) o un objeto con el resultado
        return await User.findOne({ email: email })
    }

    async getByEmailWithPassword(email) {
        return await User.findOne({ email: email }).select("+password")
    }

    async updateById(user_id, update_data) {
        return await User.findByIdAndUpdate(
            user_id,
            update_data,
            { returnDocument: 'after' }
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
            { returnDocument: 'after' }
        )
    }

}

//El UserRepostory es un sigleton, solo tiene una instancia
const user_repository = new UserRepository()

export default user_repository
