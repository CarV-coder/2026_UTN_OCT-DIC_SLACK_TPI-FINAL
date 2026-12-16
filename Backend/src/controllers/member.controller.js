import ENVIRONMENT from "../config/environment.config.js"
import {
    acceptInvitation as acceptInvitation_service,
    getMembersByWorkspaceId,
    inviteMember as inviteMember_service,
    removeMember as removeMember_service,
    updateMemberRole as updateMemberRole_service
} from "../services/member.service.js"
import ServerError from "../utils/error.util.js"
import {
    renderFormAction,
    renderLinkAction,
    renderStatusPage
} from "../utils/status-page.js"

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

    return response
        .status(200)
        .type('html')
        .send(renderStatusPage({
            title: "Aceptar invitación",
            description: "Confirma que querés unirte a este espacio de trabajo.",
            actions: renderFormAction({
                action: `/api/workspaces/${workspace_id}/members/accept-invite`,
                fields: { invitation_token },
                button_label: "Aceptar invitación"
            })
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
            ? renderLinkAction({
                href: frontend_url,
                label: "Ir a la plataforma"
            })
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
