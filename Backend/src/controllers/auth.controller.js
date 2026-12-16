import ENVIRONMENT from "../config/environment.config.js"
import {
    loginUser,
    reactivateAccountByToken,
    registerUser,
    requestAccountReactivation,
    requestPasswordReset,
    resendEmailVerification,
    resetPassword as resetPassword_service,
    verifyUserEmail
} from "../services/auth.service.js"
import {
    renderFormAction,
    renderLinkAction,
    renderStatusPage
} from "../utils/status-page.js"

export async function register(request, response) {
    const { username, email, password } = request.body || {}

    await registerUser(username, email, password)

    return response.status(201).send({
        ok: true,
        status: 201,
        message: "Usuario registrado exitosamente"
    })
}

export async function login(request, response) {
    const { email, password } = request.body || {}

    const auth_token = await loginUser(email, password)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Inicio de sesión exitoso",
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
    const raw_email = request.body?.email

    await resendEmailVerification(raw_email)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Correo de verificación reenviado exitosamente"
    })
}

export async function forgotPassword(request, response) {
    const { email } = request.body || {}

    await requestPasswordReset(email)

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

/* ==================== REACTIVACIÓN DE CUENTA ==================== */

/*
Solicitud publica: responde siempre lo mismo para no revelar si el email
existe o si la cuenta esta activa.
*/
export async function requestReactivation(request, response) {
    const { email } = request.body || {}

    await requestAccountReactivation(email)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Si el correo pertenece a una cuenta desactivada, te enviamos un enlace para reactivarla"
    })
}

/*
Link del mail: el navegador lo abre con GET. No muta nada, solo muestra
el formulario que confirma la reactivacion con el POST de abajo.
*/
export async function confirmReactivationPage(request, response) {
    const { reactivation_token } = request.params

    return response
        .status(200)
        .type("html")
        .send(renderStatusPage({
            title: "Reactivar cuenta",
            description: "Confirma que querés reactivar tu cuenta para volver a iniciar sesión.",
            actions: renderFormAction({
                action: "/api/auth/reactivate",
                fields: { reactivation_token },
                button_label: "Reactivar cuenta"
            })
        }))
}

export async function reactivateAccount(request, response) {
    const reactivation_token =
        request.body?.reactivation_token
        || request.body?.token
        || request.params.reactivation_token

    await reactivateAccountByToken(reactivation_token)

    if (request.is("application/x-www-form-urlencoded")) {
        const frontend_url = (ENVIRONMENT.URL_FRONTEND || "").trim().replace(/\/+$/, "")
        const login_link = frontend_url
            ? renderLinkAction({
                href: `${frontend_url}/login`,
                label: "Iniciar sesión"
            })
            : ""

        return response
            .status(200)
            .type("html")
            .send(renderStatusPage({
                title: "¡Cuenta reactivada!",
                description: "Tu cuenta ya está activa. Ya podés iniciar sesión.",
                actions: login_link
            }))
    }

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Cuenta reactivada correctamente"
    })
}
