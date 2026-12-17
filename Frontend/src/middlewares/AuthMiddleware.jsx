import React, { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import { isAuthTokenValid, removeAuthToken } from '../utils/authToken'

export default function AuthMiddleware() {
    const location = useLocation()
    const navigate = useNavigate()
    const [isAuthenticated, setIsAuthenticated] = useState(() => isAuthTokenValid())

    useEffect(() => {
        const valid = isAuthTokenValid()
        if (!valid) {
            removeAuthToken()
        }
        setIsAuthenticated(valid)
    }, [location.pathname])

    useEffect(() => {
        function handleUnauthorized(event) {
            removeAuthToken()
            setIsAuthenticated(false)
            navigate('/login', {
                replace: true,
                state: {
                    from: location,
                    notice: event?.detail?.message || 'Tu sesión expiró, iniciá sesión nuevamente'
                }
            })
        }

        window.addEventListener('auth:unauthorized', handleUnauthorized)
        return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
    }, [navigate, location])

    if (isAuthenticated) {
        return <Outlet />
    }

    return <Navigate to='/login' replace state={{ from: location }} />
}
