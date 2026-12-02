import express from "express"
import {
    forgotPassword,
    login,
    register,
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

auth_router.get(
    "/verify-email/resend/:email",
    resendVerificationEmail
)

auth_router.post(
    "/verify-email/resend",
    resendVerificationEmail
)

auth_router.post(
    "/verify-email/resend/:email",
    resendVerificationEmail
)

auth_router.get(
    "/verify-email/:verify_email_token",
    verifyEmail
)

auth_router.post(
    "/forgot-password",
    forgotPassword
)

auth_router.post(
    "/reset-password",
    resetPassword
)

export default auth_router
