import ENVIRONMENT from "../config/environment.config.js"
import {
    acceptInvitation as acceptInvitation_service,
    getMembersByWorkspaceId,
    inviteMember as inviteMember_service,
    removeMember as removeMember_service,
    updateMemberRole as updateMemberRole_service
} from "../services/member.service.js"
import { escapeHtml } from "../utils/email-templates.js"
import ServerError from "../utils/error.util.js"

/*
Pagina HTML simple para confirmar acciones desde un correo.
Mantiene la estetica de Discord con estilos embebidos (no es un mail,
por eso puede usar <style>).
*/
function renderStatusPage({ title, description, actions = "" }) {
    const safe_title = escapeHtml(title)
    const safe_description = escapeHtml(description)

    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${safe_title}</title>
    <style>
        :root { color-scheme: dark; }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            background-color: #1e1f22;
            color: #f2f3f5;
            font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
            -webkit-font-smoothing: antialiased;
        }
        .card {
            width: 100%;
            max-width: 440px;
            padding: 32px;
            background-color: #2b2d31;
            border: 1px solid #3f4147;
            border-radius: 16px;
            box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35);
        }
        h1 {
            margin: 0 0 10px;
            font-size: 22px;
            line-height: 1.25;
            text-align: center;
        }
        p {
            margin: 0 0 24px;
            font-size: 15px;
            line-height: 1.6;
            color: #b5bac1;
            text-align: center;
        }
        form { margin: 0; }
        button,
        .button {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 100%;
            padding: 12px 16px;
            border: none;
            border-radius: 8px;
            background-color: #5865f2;
            color: #ffffff;
            font-family: inherit;
            font-size: 15px;
            font-weight: 600;
            text-decoration: none;
            cursor: pointer;
            transition: background-color 0.15s ease;
        }
        button:hover,
        .button:hover { background-color: #4752c4; }
        button:focus-visible,
        .button:focus-visible {
            outline: 2px solid #ffffff;
            outline-offset: 2px;
        }
        .muted {
            margin: 20px 0 0;
            font-size: 12px;
            color: #80848e;
        }
        @media (prefers-reduced-motion: reduce) {
            button, .button { transition: none; }
        }
    </style>
</head>
<body>
    <main class="card">
        <h1>${safe_title}</h1>
        <p>${safe_description}</p>
        ${actions}
        <p class="muted">Confirmación segura</p>
    </main>
</body>
</html>`
}

export async function getMembers(request, response) {
    const { workspace_id } = request.params
    const members = await getMembersByWorkspaceId(workspace_id)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Miembros del workspace obtenidos correctamente",
        data: { members }
    })
}

export async function inviteMember(request, response) {
    const { email, role } = request.body || {}
    const invitation_result = await inviteMember_service(request.workspace, { email, role })

    return response.status(201).send({
        ok: true,
        status: 201,
        message: "Invitación enviada correctamente",
        data: invitation_result
    })
}

/*
El link del mail apunta aca. NO acepta la invitacion: solo muestra una
pagina de confirmacion que hace un POST.
Asi los escaneres de correo (Gmail, Outlook) que abren links automaticamente
no aceptan invitaciones sin que la persona haga nada.
*/
export async function redirectToAcceptInvitation(request, response) {
    const { workspace_id, invitation_token } = request.params

    const safe_workspace_id = escapeHtml(workspace_id)
    const safe_invitation_token = escapeHtml(invitation_token)

    return response
        .status(200)
        .type('html')
        .send(renderStatusPage({
            title: "Aceptar invitación",
            description: "Confirma que querés unirte a este espacio de trabajo.",
            actions: `<form method="POST" action="/api/workspaces/${safe_workspace_id}/members/accept-invite">
                <input type="hidden" name="invitation_token" value="${safe_invitation_token}">
                <button type="submit">Aceptar invitación</button>
            </form>`
        }))
}

export async function acceptInvitation(request, response) {
    const { workspace_id } = request.params
    const invitation_token =
        request.body?.invitation_token
        || request.body?.token
        || request.params.invitation_token

    const membership = await acceptInvitation_service(workspace_id, invitation_token)

    if (request.is("application/x-www-form-urlencoded")) {
        const frontend_url = (ENVIRONMENT.URL_FRONTEND || "").trim().replace(/\/+$/, "")
        const redirect_link = frontend_url
            ? `<a class="button" href="${escapeHtml(frontend_url)}">Ir a la plataforma</a>`
            : ""

        return response
            .status(200)
            .type("html")
            .send(renderStatusPage({
                title: "¡Invitación aceptada!",
                description: "Ya sos miembro de este espacio de trabajo.",
                actions: redirect_link
            }))
    }

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Invitación aceptada correctamente",
        data: { membership }
    })
}

export async function updateMemberRole(request, response) {
    const { workspace_id, member_id } = request.params
    const { role, rol } = request.body || {}

    // Aceptamos tanto "role" como "rol" por compatibilidad, pero validamos que venga algo
    const resolved_role = role ?? rol
    if (!resolved_role || typeof resolved_role !== "string") {
        throw new ServerError("El rol es requerido", 400)
    }

    const member_updated = await updateMemberRole_service(
        workspace_id,
        member_id,
        resolved_role,
        request.membership
    )

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Rol de miembro actualizado correctamente",
        data: { member_updated }
    })
}

export async function removeMember(request, response) {
    const { workspace_id, member_id } = request.params
    const member_deleted = await removeMember_service(
        workspace_id,
        member_id,
        request.membership
    )

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Miembro eliminado correctamente",
        data: { member_deleted }
    })
}
