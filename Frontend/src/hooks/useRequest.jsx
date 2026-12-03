import { useCallback, useEffect, useRef, useState } from "react";

/*
Hook reutilizable para manejar el ciclo de vida de peticiones HTTP:
loading, response, error, cancelación automática ante desmontaje o
peticiones superpuestas (evita race conditions).
*/
function useRequest() {
    const [loading, setLoading] = useState(false)
    const [response, setResponse] = useState(null)
    const [error, setError] = useState(null)

    const isMountedRef = useRef(true)
    const requestIdRef = useRef(0)
    const abortControllerRef = useRef(null)

    useEffect(() => {
        isMountedRef.current = true
        return () => {
            isMountedRef.current = false
            abortControllerRef.current?.abort()
        }
    }, [])

    const reset = useCallback(() => {
        abortControllerRef.current?.abort()
        requestIdRef.current += 1
        if (isMountedRef.current) {
            setLoading(false)
            setResponse(null)
            setError(null)
        }
    }, [])

    const sendRequest = useCallback(async (requestFn, { resetResponse = false } = {}) => {
        abortControllerRef.current?.abort()
        const controller = new AbortController()
        abortControllerRef.current = controller
        const requestId = ++requestIdRef.current

        setLoading(true)
        setError(null)
        if (resetResponse) {
            setResponse(null)
        }

        try {
            const result = await requestFn(controller.signal)
            if (!isMountedRef.current || requestId !== requestIdRef.current) {
                return null
            }
            setResponse(result)
            setError(null)
            return result
        } catch (err) {
            if (err?.name === 'AbortError') {
                return null
            }
            if (!isMountedRef.current || requestId !== requestIdRef.current) {
                return null
            }
            setResponse(null)
            setError(err?.message || 'Ocurrió un error inesperado')
            return null
        } finally {
            if (isMountedRef.current && requestId === requestIdRef.current) {
                setLoading(false)
            }
        }
    }, [])

    return {
        loading,
        response,
        error,
        sendRequest,
        reset,
        setResponse
    }
}

export default useRequest
