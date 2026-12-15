import multer from 'multer'

//Middleware de errores (Oficina de errores)
//Si bien llamamos a next en este caso NO nos interesa usarlo PORQUE no hay oficina sig a la de errores

const MULTER_ERROR_MESSAGES = {
    LIMIT_FILE_SIZE: 'Uno de los archivos supera el tamaño máximo permitido (25 MB)',
    LIMIT_FILE_COUNT: 'No puedes adjuntar más de 5 archivos por mensaje',
    LIMIT_UNEXPECTED_FILE: 'Campo de archivos inválido'
}

//Conclusion simple: Con este middleware de errores centralizas cualquier error de tu API, todos los errores terminaran aqui y se manejaran desde aqui
function errorHandlerMiddleware(error, request, response, next) {

    if (error instanceof multer.MulterError) {
        return response.status(400).send(
            {
                ok: false,
                status: 400,
                message: MULTER_ERROR_MESSAGES[error.code] || 'Error al procesar los archivos adjuntos'
            }
        )
    }

    if (error.type === 'entity.parse.failed') {
        return response.status(400).send(
            {
                ok: false,
                status: 400,
                message: 'El cuerpo de la petición no es un JSON válido'
            }
        )
    }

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
