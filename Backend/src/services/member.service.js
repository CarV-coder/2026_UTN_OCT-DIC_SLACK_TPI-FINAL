import jwt from "jsonwebtoken"
import mongoose from "mongoose"
import ENVIRONMENT from "../config/environment.config.js"
import mailer_transporter from "../config/mailer.config.js"
import member_repository from "../repositories/member.repository.js"
import user_repository from "../repositories/user.repository.js"
import ServerError from "../utils/error.util.js"

const INVITABLE_ROLES = ["admin", "user"]
const INVITATION_EXPIRATION = "7d"

function validateMemberInWorkspace(member, workspace_id) {
    if (!member || String(member.fk_id_espacio_trabajo) !== String(workspace_id)) {
        throw new ServerError("Miembro no encontrado en este workspace", 404)
    }
}

export async function getMembersByWorkspaceId(workspace_id) {
    return await member_repository.getAllMembershipsByWorkspaceid(workspace_id)
}

export async function updateMemberRole(workspace_id, member_id, role) {
    if (!mongoose.Types.ObjectId.isValid(member_id)) {
        throw new ServerError("Member id inválido", 400)
    }

    if (!INVITABLE_ROLES.includes(role)) {
        throw new ServerError("El rol debe ser 'admin' o 'user'", 400)
    }

    const member = await member_repository.getById(member_id)
    validateMemberInWorkspace(member, workspace_id)

    if (member.rol === "owner") {
        throw new ServerError("No se puede modificar el rol del propietario del workspace", 403)
    }

    return await member_repository.updateRoleById(member_id, role)
}

export async function removeMember(workspace_id, member_id) {
    if (!mongoose.Types.ObjectId.isValid(member_id)) {
        throw new ServerError("Member id inválido", 400)
    }

    const member = await member_repository.getById(member_id)
    validateMemberInWorkspace(member, workspace_id)

    if (member.rol === "owner") {
        throw new ServerError("No se puede eliminar al propietario del workspace", 403)
    }

    return await member_repository.deleteById(member_id)
}

export async function inviteMember(workspace, { email, role = "user" }) {
    if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new ServerError("Email válido es requerido", 400)
    }

    if (!INVITABLE_ROLES.includes(role)) {
        throw new ServerError("El rol debe ser 'admin' o 'user'", 400)
    }

    const user = await user_repository.getByEmail(email)
    if (!user || !user.activo) {
        throw new ServerError("Usuario no encontrado", 404)
    }

    const existing_membership = await member_repository.getMembershipByUserAndWorkspace(
        user._id,
        workspace._id
    )
    if (existing_membership) {
        throw new ServerError(
            "El usuario ya tiene una membresía o invitación pendiente en este workspace",
            400
        )
    }

    const membership = await member_repository.create(user._id, workspace._id, role, false)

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
    const accept_link = `${backend_url}/api/workspaces/${workspace._id}/members/accept-invite/${invitation_token}`

    await mailer_transporter.sendMail({
        to: user.email,
        from: ENVIRONMENT.GMAIL_USER,
        subject: `Invitación a ${workspace.nombre}`,
        html: `
        <body>
            <h1>Te invitaron a unirte a ${workspace.nombre}</h1>
            <p>Has sido invitado con el rol <strong>${role}</strong>.</p>
            <a href="${accept_link}">Click aquí para aceptar la invitación</a>
            <p>Este enlace expira en 7 días.</p>
        </body>
        `
    })

    return {
        membership,
        invitation_sent: true
    }
}

export async function acceptInvitation(workspace_id, invitation_token) {
    if (!mongoose.Types.ObjectId.isValid(workspace_id)) {
        throw new ServerError("Workspace id inválido", 400)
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
    ) {
        throw new ServerError("Token de invitación inválido", 400)
    }

    const membership = await member_repository.getById(payload.member_id)
    validateMemberInWorkspace(membership, workspace_id)

    if (membership.invitacion_aceptada) {
        throw new ServerError("La invitación ya fue aceptada", 400)
    }

    return await member_repository.acceptInvitationById(membership._id)
}
