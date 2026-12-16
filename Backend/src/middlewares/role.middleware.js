import ServerError from "../utils/error.util.js"

/*
Verifica el rol de la membresía ya cargada por workspaceMiddleware.
No hace queries a DB, solo lee request.membership que ya está en memoria.
*/
export function requireRole(...roles) {
    return (request, response, next) => {
        if (!roles.includes(request.membership?.rol)) {
            return next(new ServerError("No tienes permisos suficientes para hacer esta operacion", 403))
        }
        next()
    }
}

export default requireRole
