const REDACTED_VALUE = '[REDACTADO]'

/*
Rutas donde el ultimo segmento (o el que sigue al prefijo) es una credencial.
No se enmascaran segmentos conocidos que forman parte de la ruta, como "resend".
*/
const SENSITIVE_PATH_PARENTS = new Set([
    'verify-email',
    'accept-invite',
    'reset-password'
])

const PATH_SEGMENTS_WITHOUT_SECRET = new Set([
    'resend'
])

const SENSITIVE_QUERY_KEY_PATTERN = /(token|secret|password|passwd|authorization|api[_-]?key|email|correo|^code$)/i

const EMAIL_SEGMENT_PATTERN = /@|%40/i

function splitUrl(original_url) {
    const safe_url = (
        typeof original_url === 'string' && original_url.length > 0
            ? original_url
            : '/'
    )

    const query_index = safe_url.indexOf('?')

    if (query_index === -1) {
        return {
            path: safe_url,
            query: null
        }
    }

    return {
        path: safe_url.slice(0, query_index),
        query: safe_url.slice(query_index + 1)
    }
}

function isEmailLikeSegment(segment) {
    if (EMAIL_SEGMENT_PATTERN.test(segment)) {
        return true
    }

    try {
        const decoded_segment = decodeURIComponent(segment.replace(/\+/g, ' '))
        return EMAIL_SEGMENT_PATTERN.test(decoded_segment)
    } catch {
        return false
    }
}

function maskPath(path) {
    const segments = path.split('/')

    return segments
        .map((segment, index) => {
            if (index === 0 || segment.length === 0) {
                return segment
            }

            // Aunque la ruta ya no use el email en la URL, redactamos cualquier
            // segmento con formato de correo para no guardar PII en RequestLog.
            if (isEmailLikeSegment(segment)) {
                return REDACTED_VALUE
            }

            const parent_segment = segments[index - 1].toLowerCase()

            if (!SENSITIVE_PATH_PARENTS.has(parent_segment)) {
                return segment
            }

            if (PATH_SEGMENTS_WITHOUT_SECRET.has(segment.toLowerCase())) {
                return segment
            }

            return REDACTED_VALUE
        })
        .join('/')
}

function maskQueryString(query) {
    if (query === null) {
        return null
    }

    if (query.length === 0) {
        return ''
    }

    return query
        .split('&')
        .map((part) => {
            const separator_index = part.indexOf('=')
            const raw_key = separator_index === -1
                ? part
                : part.slice(0, separator_index)

            let decoded_key = raw_key

            try {
                decoded_key = decodeURIComponent(raw_key.replace(/\+/g, ' '))
            } catch {
                //Si la key no se puede decodificar, se usa el valor original.
            }

            if (!SENSITIVE_QUERY_KEY_PATTERN.test(decoded_key)) {
                return part
            }

            return `${raw_key}=${REDACTED_VALUE}`
        })
        .join('&')
}

/*
Devuelve:
- url: ruta + query string, con credenciales enmascaradas.
- endpoint: ruta completa sin query string, con los IDs reales.
*/
export function getMaskedRequestPaths(original_url) {
    const { path, query } = splitUrl(original_url)
    const masked_path = maskPath(path)
    const masked_query = maskQueryString(query)

    return {
        url: masked_query === null
            ? masked_path
            : `${masked_path}?${masked_query}`,
        endpoint: masked_path
    }
}
