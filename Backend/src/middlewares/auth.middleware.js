import jwt from 'jsonwebtoken'
import ENVIRONMENT from '../config/environment.config.js'
import user_repository from '../repositories/user.repository.js'
import ServerError from '../utils/error.util.js'

async function authMiddleware(request, response, next) {
    try {
        /* 
        Cuando un usuario haga alguna operacion que necesite auth:
            - Crear un espacio de trabajo
            - Crear un mensaje
        
        Vamos a recibir de los headers de la consulta el auth_token, lo solemos esperar en un header llamado authorization pero podes cambiarlo
        */
        const auth_header = request.headers.authorization //'Bearer token_value'
        if (!auth_header || typeof auth_header !== 'string') {
            throw new ServerError('El encabezado de autorización es requerido', 401)
        }

        //auth_header.split(' ') = ['Bearer', 'token_value']
        const [auth_scheme, auth_token, ...extra_parts] = auth_header.trim().split(/\s+/)
        if (
            extra_parts.length > 0
            || !auth_token
            || !auth_scheme
            || auth_scheme.toLowerCase() !== 'bearer'
        ) {
            throw new ServerError('El encabezado de autorización está malformado', 401)
        }


        //Verificamos la firma, para ver si coinciden (Si esto falla lanza error)
        //Si todo sale bien podemos leer el contenido que dejamos en ese token
        const payload = jwt.verify(auth_token, ENVIRONMENT.JWT_SECRET_KEY)

        //Solo aceptamos tokens emitidos para iniciar sesion.
        //Asi un token de verificacion de email o de reseteo no sirve como credencial.
        if (payload.purpose !== 'auth') {
            throw new ServerError('El token de sesión es inválido', 401)
        }

        if (!payload.id) {
            throw new ServerError('El token de sesión es inválido', 401)
        }

        /*
        Revisamos que el usuario siga activo y que el token siga vigente.
        Al cambiar la contraseña se incrementa token_version, por lo que
        cualquier token emitido antes deja de ser valido.
        */
        const auth_state = await user_repository.getAuthStateById(payload.id)

        if (!auth_state || auth_state.activo === false) {
            throw new ServerError('Usuario no encontrado o desactivado', 401)
        }

        if ((payload.token_version ?? 0) !== (auth_state.token_version ?? 0)) {
            throw new ServerError('Tu sesión expiró, iniciá sesión nuevamente', 401)
        }

        //Mutamos la request para que ahora guarde dentro de la nueva propiedad user los datos de la credencial
        request.user = {
            id: payload.id,
            name: payload.name,
            email: payload.email
        }

        //Que vaya al sig middleware/controlador
        next()
    }
    catch (error) {
        //Centralizamos el formato de respuesta en error.middleware.js
        if (error instanceof jwt.TokenExpiredError) {
            return next(new ServerError('Tu sesión expiró, iniciá sesión nuevamente', 401))
        }

        if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.NotBeforeError) {
            return next(new ServerError('El token de sesión es inválido', 401))
        }

        return next(error)
    }
}

export default authMiddleware
