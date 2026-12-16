import multer from 'multer'
import ENVIRONMENT from '../config/environment.config.js'
import { renderLinkAction, renderStatusPage } from '../utils/status-page.js'
import {
    MAX_UPLOAD_FILES,
    MAX_UPLOAD_FILE_SIZE_BYTES
} from '../files/file.validation.js'

//Middleware de errores (Oficina de errores)
//Si bien llamamos a next en este caso NO nos interesa usarlo PORQUE no hay oficina sig a la de errores

const MAX_UPLOAD_FILE_SIZE_MB = Math.round(MAX_UPLOAD_FILE_SIZE_BYTES / (1024 * 1024))

const MULTER_ERROR_MESSAGES = {
    LIMIT_FILE_SIZE: `Uno de los archivos supera el tamaño máximo permitido (${MAX_UPLOAD_FILE_SIZE_MB} MB)`,
    LIMIT_FILE_COUNT: `No puedes adjuntar más de ${MAX_UPLOAD_FILES} archivos por mensaje`,
    LIMIT_UNEXPECTED_FILE: 'Campo de archivos inválido'
}

function resolveHttpError(error) {
    if (error instanceof multer.MulterError) {
        return {
            status: 400,
            message: MULTER_ERROR_MESSAGES[error.code] || 'Error al procesar los archivos adjuntos'
        }
    }

    if (error.type === 'entity.parse.failed') {
        return {
            status: 400,
            message: 'El cuerpo de la petición no es un JSON válido'
        }
    }

    //Error esperable del sistema
    if (error.status) {
        return {
            status: error.status,
            message: error.message
        }
    }

    if (error.name === 'CastError') {
        return {
            status: 400,
            message: 'El identificador enviado es inválido'
        }
    }

    if (error.name === 'ValidationError') {
        const message = Object.values(error.errors || {})
            .map((err) => err.message)
            .join(', ') || 'Los datos enviados son inválidos'

        return {
            status: 400,
            message
        }
    }

    if (error.code === 11000) {
        return {
            status: 409,
            message: 'Ya existe un registro con esos datos'
        }
    }

    //Es un error inesperado
    console.log('[Middleware de Error]:', error)
    return {
        status: 500,
        message: 'Error interno del servidor'
    }
}

function renderErrorPage(request, { status, message }) {
    const frontend_url = (ENVIRONMENT.URL_FRONTEND || '').trim().replace(/\/+$/, '')
    const platform_link = frontend_url
        ? renderLinkAction({
            href: frontend_url,
            label: 'Ir a la plataforma',
            variant: 'secondary'
        })
        : ''

    let title = 'No se pudo completar la acción'
    if (request.path?.includes('accept-invite')) {
        title = 'No se pudo aceptar la invitación'
    } else if (request.path?.includes('reactivate')) {
        title = 'No se pudo reactivar la cuenta'
    }

    return renderStatusPage({
        title,
        description: message,
        actions: platform_link,
        variant: 'error'
    })
}

//Conclusion simple: Con este middleware de errores centralizas cualquier error de tu API, todos los errores terminaran aqui y se manejaran desde aqui
function errorHandlerMiddleware(error, request, response, next) {
    const resolved_error = resolveHttpError(error)

    /*
    Los formularios HTML de los mails (aceptar invitación, reactivar cuenta)
    también pasan por acá. Si el request viene urlencoded devolvemos una
    página HTML estilizada en lugar de JSON crudo.
    */
    if (request.is('application/x-www-form-urlencoded')) {
        return response
            .status(resolved_error.status)
            .type('html')
            .send(renderErrorPage(request, resolved_error))
    }

    return response.status(resolved_error.status).send(
        {
            ok: false,
            status: resolved_error.status,
            message: resolved_error.message
        }
    )
}

export default errorHandlerMiddleware
