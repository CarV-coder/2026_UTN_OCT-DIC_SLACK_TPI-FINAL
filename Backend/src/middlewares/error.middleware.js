//Middleware de errores (Oficina de errores)
//Si bien llamamos a next en este caso NO nos interesa usarlo PORQUE no hay oficina sig a la de errores

//Conclusion simple: Con este middleware de errores centralizas cualquier error de tu API, todos los errores terminaran aqui y se manejaran desde aqui
function errorHandlerMiddleware(error, request, response, next) {

    //Error esperable del sistema
    if (error.status) {
        return response.status(error.status).send(
            {
                ok: false,
                status: error.status,
                message: error.message
            }
        )
    }

    if (error.name === 'CastError') {
        return response.status(400).send(
            {
                ok: false,
                status: 400,
                message: 'Identificador inválido'
            }
        )
    }

    if (error.name === 'ValidationError') {
        const message = Object.values(error.errors || {})
            .map((err) => err.message)
            .join(', ') || 'Datos inválidos'

        return response.status(400).send(
            {
                ok: false,
                status: 400,
                message
            }
        )
    }

    if (error.code === 11000) {
        return response.status(409).send(
            {
                ok: false,
                status: 409,
                message: 'Ya existe un registro con esos datos'
            }
        )
    }

    //Es un error inesperado
    console.log('[Middleware de Error]:', error)
    //Error generico
    return response.status(500).send(
        {
            ok: false,
            status: 500,
            message: 'Internal server error'
        }
    )
}

export default errorHandlerMiddleware
