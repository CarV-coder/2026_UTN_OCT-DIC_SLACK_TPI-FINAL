import express from "express"
import {
    confirmReactivationPage,
    forgotPassword,
    login,
    reactivateAccount,
    register,
    requestReactivation,
    resendVerificationEmail,
    resetPassword,
    verifyEmail
} from "../controllers/auth.controller.js"

const auth_router = express.Router()


auth_router.post(
    "/register",
    register
)

auth_router.post(
    "/login",
    login
)

auth_router.get(
    "/verify-email",
    verifyEmail
)

auth_router.post(
    "/verify-email/resend/:email",
    resendVerificationEmail
)

auth_router.post(
    "/forgot-password",
    forgotPassword
)

auth_router.post(
    "/reset-password",
    resetPassword
)

/* ==================== REACTIVACIÓN DE CUENTA ==================== */

// Publica: el token del mail es la credencial
auth_router.post(
    "/reactivate/request",
    requestReactivation
)

// Link del mail: muestra la pagina de confirmacion (no muta nada)
auth_router.get(
    "/reactivate/:reactivation_token",
    confirmReactivationPage
)

// Consume el token y reactiva la cuenta
auth_router.post(
    "/reactivate",
    reactivateAccount
)

export default auth_router
