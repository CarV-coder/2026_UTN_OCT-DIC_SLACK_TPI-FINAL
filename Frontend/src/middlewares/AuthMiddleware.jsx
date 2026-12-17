import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import {
  decodeAuthToken,
  getAuthSnapshot,
  getServerAuthSnapshot,
  isAuthTokenValid,
  removeAuthToken,
  subscribeAuthChanges
} from '../utils/authToken'

export default function AuthMiddleware() {
    const location = useLocation()
    const navigate = useNavigate()

    // El listener de 401 se registra una sola vez; la ruta actual se lee
    // desde un ref para no re-suscribirlo en cada navegación.
    const location_ref = useRef(location)
    location_ref.current = location

    const auth_snapshot = useSyncExternalStore(
        subscribeAuthChanges,
        getAuthSnapshot,
        getServerAuthSnapshot
    )

    /*
    El token puede vencer sin que cambie localStorage. Programamos una
    revalidación para el momento de expiración.
    */
    const [, set_expiry_tick] = useState(0)
    useEffect(() => {
        const payload = decodeAuthToken(auth_snapshot.token)
        if (typeof payload?.exp !== 'number') {
            return undefined
        }

        const remaining_ms = payload.exp * 1000 - Date.now()
        if (remaining_ms <= 0) {
            return undefined
        }

        const timeout_id = setTimeout(
            () => set_expiry_tick((previous) => previous + 1),
            Math.min(remaining_ms, 2147483647)
        )
        return () => clearTimeout(timeout_id)
    }, [auth_snapshot.token])

    // Si el token guardado dejó de ser válido, se limpia una sola vez.
    useEffect(() => {
        if (auth_snapshot.token && !isAuthTokenValid(auth_snapshot.token)) {
            removeAuthToken()
        }
    }, [auth_snapshot.token])

    useEffect(() => {
        function handleUnauthorized(event) {
            removeAuthToken()
            navigate('/login', {
                replace: true,
                state: {
                    from: location_ref.current,
                    notice: event?.detail?.message || 'Tu sesión expiró, iniciá sesión nuevamente'
                }
            })
        }

        window.addEventListener('auth:unauthorized', handleUnauthorized)
        return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
    }, [navigate])

    /*
    Se valida de forma síncrona en el render: nunca se monta <Outlet />
    antes de confirmar la sesión.
    */
    if (isAuthTokenValid(auth_snapshot.token)) {
        return <Outlet />
    }

    return <Navigate to='/login' replace state={{ from: location }} />
}
