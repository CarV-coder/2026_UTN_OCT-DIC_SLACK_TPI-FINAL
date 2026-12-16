import { waitUntil } from '@vercel/functions'
import requestLog_repository from '../repositories/requestLog.repository.js'
import { getMaskedRequestPaths } from '../utils/log.util.js'

function requestLoggerMiddleware(request, response, next) {
    // Los preflights CORS no aportan informacion y generan escrituras innecesarias.
    if (request.method === 'OPTIONS') {
        return next()
    }

    //Momento exacto en el que el servidor recibio la consulta.
    const timestamp = new Date()
    const start_time = performance.now()

    const { url, endpoint } = getMaskedRequestPaths(
        request.originalUrl || request.url
    )

    let log_registered = false

    function registerRequestLog() {
        //finish y close pueden dispararse los dos; registramos una sola vez.
        if (log_registered) {
            return
        }

        log_registered = true

        const status = response.headersSent ? response.statusCode : null
        const execution_time = Number(
            (performance.now() - start_time).toFixed(2)
        )

        /*
        No se guarda el body, ni headers, ni cookies.
        user_id solo existe si authMiddleware valido el token de la consulta.
        */
        const log_data = {
            ip: request.ip || request.socket?.remoteAddress || 'desconocida',
            url,
            endpoint,
            metodo: request.method,
            status,
            tiempo_ejecucion_ms: execution_time,
            timestamp,
            user_id: request.user?.id ?? null
        }

        const write_promise = requestLog_repository
            .create(log_data)
            .catch((error) => {
                console.error(
                    '[RequestLogger] No se pudo guardar el registro de la consulta:',
                    error
                )
            })

        /*
        En Vercel, waitUntil mantiene viva la funcion hasta terminar el insert
        sin demorar la respuesta. En local, la promesa continua normalmente.
        */
        waitUntil(write_promise)
    }

    response.once('finish', registerRequestLog)
    response.once('close', registerRequestLog)

    next()
}

export default requestLoggerMiddleware
