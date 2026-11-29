import {
    acceptInvitation as acceptInvitation_service,
    getMembersByWorkspaceId,
    inviteMember as inviteMember_service,
    removeMember as removeMember_service,
    updateMemberRole as updateMemberRole_service
} from "../services/member.service.js"
import ServerError from "../utils/error.util.js"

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

export async function acceptInvitation(request, response) {
    const { workspace_id, invitation_token } = request.params
    const membership = await acceptInvitation_service(workspace_id, invitation_token)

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

    const member_updated = await updateMemberRole_service(workspace_id, member_id, resolved_role)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Rol de miembro actualizado correctamente",
        data: { member_updated }
    })
}

export async function removeMember(request, response) {
    const { workspace_id, member_id } = request.params
    const member_deleted = await removeMember_service(workspace_id, member_id)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Miembro eliminado correctamente",
        data: { member_deleted }
    })
}
