import Member from "../models/member.model.js"

class MemberRepository {
    async create(userId, workspaceId, role, invitacion_aceptada = false) {
        return await Member.create({
            fk_id_usuario: userId,
            fk_id_espacio_trabajo: workspaceId,
            rol: role,
            invitacion_aceptada
        })
    }

    async getById(memberId) {
        return await Member.findById(memberId).lean()
    }

    async deleteById(memberId) {
        return await Member.findByIdAndDelete(memberId)
    }

    async softDeleteById(memberId) {
        return await Member.findByIdAndUpdate(
            memberId,
            { activo: false },
            { returnDocument: 'after', runValidators: true }
        )
    }

    async reactivateInvitationById(memberId, role) {
        return await Member.findByIdAndUpdate(
            memberId,
            {
                rol: role,
                invitacion_aceptada: false,
                activo: true
            },
            { returnDocument: 'after', runValidators: true }
        )
    }

    async getAllIdsByWorkspaceId(workspace_id) {
        return await Member.find({ fk_id_espacio_trabajo: workspace_id }).distinct('_id')
    }

    async deleteAllByWorkspaceId(workspace_id) {
        return await Member.deleteMany({ fk_id_espacio_trabajo: workspace_id })
    }

    async updateRoleById(memberId, role) {
        return await Member.findByIdAndUpdate(
            memberId,
            { rol: role },
            { returnDocument: 'after', runValidators: true }
        ).populate('fk_id_usuario', 'nombre email fecha_creacion')
    }

    async acceptInvitationById(memberId) {
        return await Member.findByIdAndUpdate(
            memberId,
            { invitacion_aceptada: true, activo: true },
            { returnDocument: 'after', runValidators: true }
        )
    }

    /* 
    formato: 
        {
            member_id,
            member_rol,
            workspace_id,
            workspace_nombre,
            workspace_fecha_creacion
        }

    */
    async getAllWorkspaceByUserId(user_id) {
        //Traer todas las membresias activas de un usuario
        const result = await Member
            .find({
                fk_id_usuario: user_id,
                activo: true,
                invitacion_aceptada: true
            })
            .select('rol fecha_creacion fk_id_espacio_trabajo')
            .populate(
                'fk_id_espacio_trabajo',
                'nombre description fecha_creacion'
            )
            .lean()

        return result
            .filter(membership => membership.fk_id_espacio_trabajo)
            .map(
                membership => {
                    return {
                        member_id: membership._id,
                        member_rol: membership.rol,
                        workspace_id: membership.fk_id_espacio_trabajo._id,
                        workspace_nombre: membership.fk_id_espacio_trabajo.nombre,
                        workspace_description: membership.fk_id_espacio_trabajo.description,
                        workspace_fecha_creacion: membership.fk_id_espacio_trabajo.fecha_creacion
                    }
                }
            )
    }
    //Traer todos miembros de un espacio de trabajo
    async getAllMembershipsByWorkspaceid(workspace_id) {
        return await Member
            .find({ fk_id_espacio_trabajo: workspace_id, activo: true })
            .select('rol activo invitacion_aceptada fecha_creacion fk_id_usuario fk_id_espacio_trabajo')
            .populate(
                'fk_id_usuario',
                'nombre email fecha_creacion'
            )
            .lean()
    }

    async getMembershipByUserAndWorkspace(user_id, workspace_id) {
        return await Member
            .findOne({ fk_id_usuario: user_id, fk_id_espacio_trabajo: workspace_id })
            .lean()
    }
}

const member_repository = new MemberRepository()
export default member_repository
