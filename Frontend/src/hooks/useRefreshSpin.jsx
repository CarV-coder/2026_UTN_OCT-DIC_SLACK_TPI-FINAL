import { useCallback, useEffect, useRef, useState } from "react"

const MIN_SPIN_DURATION = 600

/*
Mantiene un icono girando mientras se ejecuta una recarga.
La duracion minima evita que el movimiento pase desapercibido cuando la
respuesta del backend llega demasiado rapido.
*/
function useRefreshSpin() {
    const [isSpinning, setIsSpinning] = useState(false)
    const spinning_ref = useRef(false)
    const mounted_ref = useRef(true)
    const timeout_ref = useRef(null)

    useEffect(() => {
        mounted_ref.current = true

        return () => {
            mounted_ref.current = false
            clearTimeout(timeout_ref.current)
        }
    }, [])

    const finishSpin = useCallback(() => {
        spinning_ref.current = false
        if (mounted_ref.current) {
            setIsSpinning(false)
        }
    }, [])

    const run = useCallback(async (action) => {
        if (spinning_ref.current) {
            return null
        }

        spinning_ref.current = true
        setIsSpinning(true)
        clearTimeout(timeout_ref.current)
        const started_at = Date.now()

        try {
            return await action?.()
        } catch {
            return null
        } finally {
            const elapsed = Date.now() - started_at
            const remaining = Math.max(0, MIN_SPIN_DURATION - elapsed)

            if (remaining === 0) {
                finishSpin()
            } else {
                timeout_ref.current = setTimeout(finishSpin, remaining)
            }
        }
    }, [finishSpin])

    return {
        isSpinning,
        run
    }
}

export default useRefreshSpin
