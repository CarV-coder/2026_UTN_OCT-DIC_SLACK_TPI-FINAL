/*
Aca viven todas las templates HTML de los mails que manda la plataforma.
Cada template es una funcion que recibe los datos dinamicos (links, nombres, etc)
y devuelve el HTML listo para enviar.

Importante: los mails usan tablas y estilos INLINE porque la mayoria de los clientes
de correo (Gmail, Outlook) eliminan las etiquetas <style> y el CSS de <head>.
La estetica sigue la paleta de las pantallas de Inicio, Login y Registro: fondo
indigo/violeta, estrellas, tarjeta oscura, texto #F2F3F5 y accion principal en
blurple #5865F2.

Las animaciones (estrellas, halo y entrada de la tarjeta) viven en <style> como
mejora progresiva: si el cliente las soporta se ven, y si no, el mail mantiene
el mismo diseno estatico.
*/

export function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;")
}

const DEFAULT_EMAIL_THEME = {
    body_bg: "#1a0738",
    gradient: "linear-gradient(115deg, #1a0738 0%, #241075 32%, #1f3fc4 68%, #1d6fe0 100%)",
    glow_primary: "rgba(126, 44, 190, 0.55)",
    glow_secondary: "rgba(35, 110, 235, 0.55)",
    ring: "rgba(201, 207, 255, 0.5)",
    orb_core: "#7c89ff",
    orb_glow: "rgba(88, 101, 242, 0.65)"
}

const RESET_PASSWORD_THEME = {
    ...DEFAULT_EMAIL_THEME,
    body_bg: "#1c0a3d",
    gradient: "linear-gradient(118deg, #1a0738 0%, #35126e 34%, #6a2fd6 70%, #9a6bff 100%)",
    glow_primary: "rgba(168, 92, 255, 0.55)",
    glow_secondary: "rgba(106, 47, 214, 0.45)",
    ring: "rgba(224, 208, 255, 0.5)",
    orb_core: "#b98dff",
    orb_glow: "rgba(168, 92, 255, 0.65)"
}

const VERIFICATION_THEME = {
    ...DEFAULT_EMAIL_THEME,
    body_bg: "#06102e",
    gradient: "linear-gradient(125deg, #06102e 0%, #0b1d5c 38%, #123aa8 70%, #1b7bd6 100%)",
    glow_primary: "rgba(45, 150, 235, 0.5)",
    glow_secondary: "rgba(27, 123, 214, 0.4)",
    ring: "rgba(143, 214, 255, 0.5)",
    orb_core: "#7cc7ff",
    orb_glow: "rgba(45, 150, 235, 0.65)"
}

const REACTIVATION_THEME = {
    ...DEFAULT_EMAIL_THEME,
    body_bg: "#07231b",
    gradient: "linear-gradient(122deg, #07231b 0%, #0b3d2c 36%, #137a4f 70%, #1eb980 100%)",
    glow_primary: "rgba(30, 185, 128, 0.5)",
    glow_secondary: "rgba(19, 122, 79, 0.45)",
    ring: "rgba(168, 255, 220, 0.5)",
    orb_core: "#6ef0b5",
    orb_glow: "rgba(30, 185, 128, 0.65)"
}

function getFrontendOrigin(url) {
    try {
        return new URL(url).origin
    } catch {
        return ""
    }
}

/*
Plantilla base compartida por todos los correos.
- preheader: texto oculto que muestra la bandeja de entrada.
- eyebrow / title / ctaLabel se escapan automaticamente.
- intro / footnote / footerNote aceptan HTML seguro armado por el llamador.
- theme permite variar apenas los colores del fondo segun el tipo de correo.
*/
function baseEmailTemplate({
    preheader = "",
    eyebrow = "",
    title,
    intro,
    ctaLabel,
    ctaUrl,
    footnote = "",
    footerNote = "Este es un mensaje automático, no respondas a este correo.",
    theme = {}
}) {
    const palette = { ...DEFAULT_EMAIL_THEME, ...theme }

    const safe_preheader = escapeHtml(preheader)
    const safe_eyebrow = escapeHtml(eyebrow)
    const safe_title = escapeHtml(title)
    const safe_cta_label = escapeHtml(ctaLabel)
    const safe_cta_url = escapeHtml(ctaUrl)

    const frontend_origin = getFrontendOrigin(ctaUrl)
    const font_face = frontend_origin
        ? `@font-face {
                font-family: 'Anton';
                font-style: normal;
                font-weight: 400;
                font-display: swap;
                src: url('${frontend_origin}/fonts/anton-latin-400.woff2') format('woff2');
            }`
        : ""

    const sky_background = [
        `radial-gradient(65% 55% at 12% 16%, ${palette.glow_primary}, transparent 62%)`,
        `radial-gradient(60% 55% at 88% 84%, ${palette.glow_secondary}, transparent 62%)`,
        "radial-gradient(1px 1px at 22px 28px, rgba(255, 255, 255, 0.55), transparent 60%)",
        "radial-gradient(1.6px 1.6px at 138px 96px, rgba(255, 255, 255, 0.75), transparent 60%)",
        "radial-gradient(1.2px 1.2px at 84px 182px, rgba(255, 255, 255, 0.5), transparent 60%)",
        palette.gradient
    ].join(", ")

    const eyebrow_block = eyebrow
        ? `<p class="email-eyebrow" style="margin: 0 0 10px 0; font-size: 11px; font-weight: 700; letter-spacing: 0.18em; line-height: 1.4; text-transform: uppercase; color: ${palette.ring}; text-align: center;">
                ${safe_eyebrow}
            </p>`
        : ""

    const footnote_block = footnote
        ? `<p style="margin: 24px 0 0 0; padding-top: 20px; border-top: 1px solid #34363c; font-size: 12px; line-height: 1.6; color: #949ba4; text-align: center;">
                ${footnote}
            </p>`
        : ""

    const footer_block = footerNote
        ? `<p style="margin: 0; font-size: 12px; line-height: 1.6; color: #80848e; text-align: center;">
                ${footerNote}
            </p>`
        : ""

    return `<!DOCTYPE html>
<html lang="es" style="color-scheme: dark;">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="color-scheme" content="dark">
        <meta name="supported-color-schemes" content="dark">
        <meta name="x-apple-disable-message-reformatting">
        <title>${safe_title}</title>
        <style>
            ${font_face}

            .email-sky {
                animation: email-sky-drift 90s linear infinite;
            }

            .email-card {
                animation: email-card-in 0.7s ease-out both;
            }

            .email-orb {
                animation: email-spin 22s linear infinite;
            }

            .email-orb__core {
                animation: email-core-pulse 7s ease-in-out infinite;
            }

            .email-button:hover {
                background-color: #4752c4 !important;
            }

            @keyframes email-sky-drift {
                from {
                    background-position: 0 0, 0 0, 0 0, 0 0, 0 0, 0 0;
                }
                to {
                    background-position: 0 0, 0 0, 180px 120px, -160px 140px, 120px -180px, 0 0;
                }
            }

            @keyframes email-card-in {
                from {
                    opacity: 0;
                    transform: translateY(10px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }

            @keyframes email-spin {
                to {
                    transform: rotate(360deg);
                }
            }

            @keyframes email-core-pulse {
                0%, 100% {
                    transform: scale(1);
                    opacity: 0.85;
                }
                50% {
                    transform: scale(1.08);
                    opacity: 1;
                }
            }

            @media only screen and (max-width: 480px) {
                .email-shell {
                    padding: 22px 12px !important;
                }

                .email-card {
                    padding: 26px 18px !important;
                }

                .email-title {
                    font-size: 24px !important;
                }

                .email-intro {
                    font-size: 14px !important;
                }

                .email-orb {
                    width: 56px !important;
                    height: 56px !important;
                }

                .email-button {
                    display: block !important;
                    padding: 14px 16px !important;
                }
            }

            @media only screen and (max-width: 340px) {
                .email-shell {
                    padding: 18px 10px !important;
                }

                .email-card {
                    padding: 22px 14px !important;
                }

                .email-title {
                    font-size: 21px !important;
                }

                .email-eyebrow {
                    font-size: 10px !important;
                    letter-spacing: 0.14em !important;
                }
            }

            @media (prefers-reduced-motion: reduce) {
                .email-sky,
                .email-card,
                .email-orb,
                .email-orb__core {
                    animation: none !important;
                }
            }
        </style>
    </head>
    <body bgcolor="${palette.body_bg}" style="margin: 0; padding: 0; background-color: ${palette.body_bg}; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #f2f3f5;">
        <!-- Preheader oculto -->
        <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; color: transparent; mso-hide: all;">
            ${safe_preheader}
        </div>

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${palette.body_bg}" style="background-color: ${palette.body_bg};">
            <tr>
                <td
                    class="email-shell email-sky"
                    align="center"
                    valign="top"
                    bgcolor="${palette.body_bg}"
                    style="padding: 32px 16px; background-color: ${palette.body_bg}; background-image: ${sky_background}; background-size: cover, cover, 170px 170px, 230px 230px, 300px 300px, cover; background-repeat: no-repeat, no-repeat, repeat, repeat, repeat, no-repeat;"
                >
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; max-width: 560px;">
                        <tr>
                            <td align="center" style="padding: 0 0 18px 0;">
                                <!-- Orbe decorativo (sin logo ni texto) -->
                                <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin: 0 auto;">
                                    <tr>
                                        <td
                                            class="email-orb"
                                            width="64"
                                            height="64"
                                            align="center"
                                            valign="middle"
                                            bgcolor="#241075"
                                            style="width: 64px; height: 64px; background-color: #241075; border: 1px dashed ${palette.ring}; border-radius: 50%;"
                                        >
                                            <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
                                                <tr>
                                                    <td
                                                        class="email-orb__core"
                                                        width="32"
                                                        height="32"
                                                        align="center"
                                                        valign="middle"
                                                        bgcolor="${palette.orb_core}"
                                                        style="width: 32px; height: 32px; background-color: ${palette.orb_core}; background-image: radial-gradient(circle at 35% 30%, #ffffff 0%, ${palette.orb_core} 45%, ${palette.body_bg} 100%); border-radius: 50%; box-shadow: 0 0 26px ${palette.orb_glow};"
                                                    ></td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>

                        <!-- Tarjeta principal -->
                        <tr>
                            <td
                                class="email-card"
                                bgcolor="#1e1f22"
                                style="background-color: #1e1f22; border: 1px solid #34363c; border-radius: 8px; padding: 32px 24px; box-shadow: 0 18px 60px rgba(0, 0, 0, 0.45);"
                            >
                                ${eyebrow_block}

                                <h1 class="email-title" style="margin: 0 0 14px 0; font-family: 'Anton', 'Arial Narrow', Arial, sans-serif; font-size: 30px; line-height: 1.05; font-weight: 400; letter-spacing: 0.01em; text-transform: uppercase; color: #f2f3f5; text-align: center;">
                                    ${safe_title}
                                </h1>

                                <p class="email-intro" style="margin: 0 0 26px 0; font-size: 15px; line-height: 1.6; color: #b5bac1; text-align: center;">
                                    ${intro}
                                </p>

                                <!-- Botón -->
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                    <tr>
                                        <td align="center">
                                            <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin: 0 auto;">
                                                <tr>
                                                    <td align="center" bgcolor="#5865f2" style="background-color: #5865f2; border-radius: 8px; box-shadow: 0 12px 30px rgba(88, 101, 242, 0.38);">
                                                        <a
                                                            class="email-button"
                                                            href="${safe_cta_url}"
                                                            style="display: inline-block; max-width: 100%; padding: 14px 22px; font-size: 15px; font-weight: 700; line-height: 1.2; color: #ffffff; text-decoration: none; border-radius: 8px; mso-padding-alt: 14px 22px;"
                                                        >
                                                            ${safe_cta_label}
                                                        </a>
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                </table>

                                <!-- Link alternativo -->
                                <p class="email-fallback" style="margin: 26px 0 0 0; font-size: 13px; line-height: 1.6; color: #949ba4; text-align: center;">
                                    Si el botón no funciona, copiá y pegá este link en tu navegador:
                                    <br>
                                    <a href="${safe_cta_url}" style="color: #00a8fc; word-break: break-all;">
                                        ${safe_cta_url}
                                    </a>
                                </p>

                                ${footnote_block}
                            </td>
                        </tr>

                        <!-- Pie -->
                        <tr>
                            <td style="padding-top: 20px;">
                                ${footer_block}
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
</html>`
}

/*
Email de verificacion de correo electronico.
El link siempre apunta al FRONTEND (/verify-email) pasando el token por querystring.
*/
export function verificationEmailTemplate(verification_email_url) {
    return baseEmailTemplate({
        preheader: "Verificá tu correo electrónico para activar tu cuenta.",
        eyebrow: "Verificación de cuenta",
        title: "Verificá tu correo",
        intro: `¡Bienvenido! Necesitamos confirmar que este correo es tuyo para activar tu cuenta.
                Hacé clic en el botón de abajo para completar la verificación.`,
        ctaLabel: "Verificar mi cuenta",
        ctaUrl: verification_email_url,
        footnote: "Este enlace vence en 7 días. Si no creaste esta cuenta, ignorá este mensaje y no se hará ningún cambio.",
        theme: VERIFICATION_THEME
    })
}

/*
Email de restablecimiento de contrasena.
El link siempre apunta al FRONTEND (/reset-password) pasando el reset_token por querystring.
*/
export function resetPasswordEmailTemplate(reset_password_url) {
    return baseEmailTemplate({
        preheader: "Restablecé la contraseña de tu cuenta.",
        eyebrow: "Seguridad de la cuenta",
        title: "Restablecé tu contraseña",
        intro: `Recibimos una solicitud para restablecer la contraseña de tu cuenta.
                Hacé clic en el botón de abajo para elegir una nueva contraseña.`,
        ctaLabel: "Restablecer mi contraseña",
        ctaUrl: reset_password_url,
        footnote: "Este enlace vence en 1 hora y solo puede usarse una vez. Si no pediste restablecer tu contraseña, ignorá este mensaje y no se hará ningún cambio.",
        theme: RESET_PASSWORD_THEME
    })
}

/*
Email de reactivacion de una cuenta desactivada.
El link apunta al backend, que muestra una pagina de confirmacion y hace el POST.
*/
export function reactivationEmailTemplate(reactivation_url) {
    return baseEmailTemplate({
        preheader: "Reactivá tu cuenta para volver a usar la plataforma.",
        eyebrow: "Reactivación de cuenta",
        title: "Reactivá tu cuenta",
        intro: `Tu cuenta está desactivada. Si querés volver a usar la plataforma,
                confirmá la reactivación con el botón de abajo.`,
        ctaLabel: "Reactivar mi cuenta",
        ctaUrl: reactivation_url,
        footnote: "Este enlace vence en 1 hora y solo puede usarse una vez. Si no pediste reactivar tu cuenta, ignorá este mensaje y no se hará ningún cambio.",
        theme: REACTIVATION_THEME
    })
}

/*
Email de invitacion a un workspace.
El link puede apuntar al backend (pagina de confirmacion) o al frontend (/accept-invite).
*/
export function workspaceInvitationEmailTemplate(workspace_name, role, accept_link) {
    const safe_workspace_name = escapeHtml(workspace_name)
    const safe_role = escapeHtml(role)

    return baseEmailTemplate({
        preheader: `Te invitaron a unirte a ${workspace_name}.`,
        eyebrow: "Invitación",
        title: `Te invitaron a unirte a ${workspace_name}`,
        intro: `Has sido invitado a <strong style="color: #f2f3f5;">${safe_workspace_name}</strong>
                con el rol <strong style="color: #f2f3f5;">${safe_role}</strong>.
                Aceptá la invitación para empezar a colaborar.`,
        ctaLabel: "Aceptar invitación",
        ctaUrl: accept_link,
        footnote: "Este enlace expira en 7 días. Si no esperabas esta invitación, podés ignorar este mensaje."
    })
}
