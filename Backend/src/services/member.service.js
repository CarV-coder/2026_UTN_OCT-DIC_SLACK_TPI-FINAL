import jwt from "jsonwebtoken"
import mongoose from "mongoose"
import ENVIRONMENT from "../config/environment.config.js"
import mailer_transporter from "../config/mailer.config.js"
import member_repository from "../repositories/member.repository.js"
import user_repository from "../repositories/user.repository.js"
import { workspaceInvitationEmailTemplate } from "../utils/email-templates.js"
import ServerError from "../utils/error.util.js"

const INVITABLE_ROLES = ["admin", "user"]
const INVITATION_EXPIRATION = "7d"

function validateMemberInWorkspace(member, workspace_id) {
    if (!member || String(member.fk_id_espacio_trabajo) !== String(workspace_id) || !member.activo) {
        throw new ServerError("Miembro no encontrado en este workspace", 404)
    }
}

async function getManageableMember(workspace_id, member_id, requester_membership, { selfError, ownerError, adminError }) {
    if (!mongoose.Types.ObjectId.isValid(member_id)) {
        throw new ServerError("Id de miembro inválido", 400)
    }

    const member = await member_repository.getById(member_id)
    validateMemberInWorkspace(member, workspace_id)

    if (requester_membership && String(member._id) === String(requester_membership._id)) {
        throw new ServerError(selfError, 403)
    }

    if (member.rol === "owner") {
        throw new ServerError(ownerError, 403)
    }

    if (requester_membership && requester_membership.rol !== "owner" && member.rol === "admin") {
        throw new ServerError(adminError, 403)
    }

    return member
}

export async function getMembersByWorkspaceId(workspace_id) {
    return await member_repository.getAllMembershipsByWorkspaceId(workspace_id)
}

export async function updateMemberRole(workspace_id, member_id, role, requester_membership) {
    if (!INVITABLE_ROLES.includes(role)) {
        throw new ServerError("El rol debe ser 'admin' o 'user'", 400)
    }

    await getManageableMember(workspace_id, member_id, requester_membership, {
        selfError: "No puedes modificar tu propio rol",
        ownerError: "No se puede modificar el rol del propietario del workspace",
        adminError: "Solo el propietario puede modificar el rol de un administrador"
    })

    return await member_repository.updateRoleById(member_id, role)
}

export async function removeMember(workspace_id, member_id, requester_membership) {
    await getManageableMember(workspace_id, member_id, requester_membership, {
        selfError: "No puedes eliminarte a ti mismo del workspace",
        ownerError: "No se puede eliminar al propietario del workspace",
        adminError: "Solo el propietario puede eliminar a un administrador"
    })

    return await member_repository.softDeleteById(member_id)
}

export async function inviteMember(workspace, { email, role = "user" }) {
    if (!email || typeof email !== "string") {
        throw new ServerError("El correo electrónico es requerido", 400)
    }

    const trimmed_email = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed_email)) {
        throw new ServerError("El correo electrónico no es válido", 400)
    }

    if (!INVITABLE_ROLES.includes(role)) {
        throw new ServerError("El rol debe ser 'admin' o 'user'", 400)
    }

    const user = await user_repository.getByEmail(trimmed_email)
    if (!user || !user.activo) {
        throw new ServerError("Usuario no encontrado", 404)
    }

    if (!user.email_verificado) {
        throw new ServerError("El usuario aún no verificó su correo electrónico", 400)
    }

    const existing_membership = await member_repository.getMembershipByUserAndWorkspace(
        user._id,
        workspace._id
    )
    if (existing_membership && existing_membership.activo) {
        throw new ServerError(
            "El usuario ya tiene una membresía o invitación pendiente en este workspace",
            400
        )
    }

    const was_reactivated = Boolean(existing_membership)
    const membership = was_reactivated
        ? await member_repository.reactivateInvitationById(existing_membership._id, role)
        : await member_repository.create(user._id, workspace._id, role, false)

    const rollbackMembership = async () => {
        if (was_reactivated) {
            await member_repository.softDeleteById(membership._id)
        } else {
            await member_repository.deleteById(membership._id)
        }
    }

    const invitation_token = jwt.sign(
        {
            member_id: membership._id,
            workspace_id: workspace._id,
            user_id: user._id,
            purpose: "workspace_invitation"
        },
        ENVIRONMENT.JWT_SECRET_KEY,
        { expiresIn: INVITATION_EXPIRATION }
    )

    const backend_url = (ENVIRONMENT.URL_BACKEND || "").replace(/\/$/, "")
    const frontend_url = (ENVIRONMENT.URL_FRONTEND || "").replace(/\/$/, "")

    let accept_link
    if (backend_url) {
        accept_link = `${backend_url}/api/workspaces/${workspace._id}/members/accept-invite/${invitation_token}`
    } else if (frontend_url) {
        accept_link = `${frontend_url}/accept-invite?workspace_id=${encodeURIComponent(workspace._id)}&invitation_token=${encodeURIComponent(invitation_token)}`
    } else {
        await rollbackMembership()
        throw new ServerError(
            "Falta configurar URL_BACKEND o URL_FRONTEND para armar el enlace de invitación",
            500
        )
    }

    /*
    Si el mail falla, revertimos la membresia recien creada/reactivada.
    Sin esto el usuario quedaba con una invitacion pendiente que nunca recibio
    y no se le podia volver a invitar.
    */
    try {
        await mailer_transporter.sendMail({
            to: user.email,
            from: ENVIRONMENT.GMAIL_USER,
            subject: `Invitación a ${workspace.nombre}`,
            html: workspaceInvitationEmailTemplate(workspace.nombre, role, accept_link)
        })
    } catch (error) {
        await rollbackMembership()
        console.error("[inviteMember] Error enviando la invitacion:", error)
        throw new ServerError("No se pudo enviar la invitación, intenta nuevamente", 500)
    }

    return {
        membership,
        invitation_sent: true
    }
}

export async function acceptInvitation(workspace_id, invitation_token) {
    if (!mongoose.Types.ObjectId.isValid(workspace_id)) {
        throw new ServerError("Id de workspace inválido", 400)
    }

    if (!invitation_token || typeof invitation_token !== "string") {
        throw new ServerError("Token de invitación requerido", 400)
    }

    let payload
    try {
        payload = jwt.verify(invitation_token, ENVIRONMENT.JWT_SECRET_KEY)
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            throw new ServerError("La invitación expiró", 400)
        }
        if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.NotBeforeError) {
            throw new ServerError("Token de invitación inválido", 400)
        }
        throw error
    }

    if (
        payload.purpose !== "workspace_invitation"
        || String(payload.workspace_id) !== String(workspace_id)
        || !mongoose.Types.ObjectId.isValid(payload.member_id)
        || !mongoose.Types.ObjectId.isValid(payload.user_id)
    ) {
        throw new ServerError("Token de invitación inválido", 400)
    }

    const membership = await member_repository.getById(payload.member_id)
    validateMemberInWorkspace(membership, workspace_id)

    if (String(membership.fk_id_usuario) !== String(payload.user_id)) {
        throw new ServerError("Token de invitación inválido", 400)
    }

    const user_state = await user_repository.getAuthStateById(payload.user_id)
    if (!user_state || user_state.activo === false) {
        throw new ServerError("Usuario no encontrado o desactivado", 403)
    }

    if (membership.invitacion_aceptada) {
        throw new ServerError("La invitación ya fue aceptada", 400)
    }

    return await member_repository.acceptInvitationById(membership._id)
}
