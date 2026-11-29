import {
    loginUser,
    registerUser,
    requestPasswordReset,
    resendEmailVerification,
    resetPassword as resetPassword_service,
    verifyUserEmail
} from "../services/auth.service.js"

export async function register(request, response) {
    const { username, email, password } = request.body || {}

    await registerUser(username, email, password)

    return response.status(201).send({
        ok: true,
        status: 201,
        message: "User registered successfully"
    })
}

export async function login(request, response) {
    const { email, password } = request.body || {}

    const auth_token = await loginUser(email, password)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "You have logged in successfully",
        data: { auth_token }
    })
}

export async function verifyEmail(request, response) {
    const token =
        request.params.verify_email_token
        || request.query.verification_token
        || request.query.verify_email_token

    await verifyUserEmail(token)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Usuario verificado exitosamente"
    })
}

export async function resendVerificationEmail(request, response) {
    // El email llega URL-encoded en el param, hay que decodificarlo
    const raw_email = request.params.email
        ? decodeURIComponent(request.params.email)
        : (request.body?.email || "")

    await resendEmailVerification(raw_email)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Correo de verificación reenviado exitosamente"
    })
}

export async function forgotPassword(request, response) {
    const { email } = request.body || {}

    await requestPasswordReset((email || "").trim())

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Si el correo está registrado, te enviamos un enlace para restablecer tu contraseña"
    })
}

export async function resetPassword(request, response) {
    const { reset_token, password } = request.body || {}

    await resetPassword_service(reset_token, password)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Contraseña restablecida correctamente"
    })
}
