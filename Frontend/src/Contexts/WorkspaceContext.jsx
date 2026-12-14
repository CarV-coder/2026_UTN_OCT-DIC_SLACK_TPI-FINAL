import React, { createContext, useCallback, useContext, useMemo } from "react"
import { Outlet, useParams } from "react-router"
import useChannelsList from "../hooks/useChannelsList"
import useMemberList from "../hooks/useMemberList"
import useWorkspace from "../hooks/useWorkspace"
import {
    createChannel,
    deleteChannel,
    updateChannel
} from "../services/channelService"
import {
    inviteMember,
    removeMember,
    updateMemberRole
} from "../services/memberService"
import {
    deleteWorkspace,
    updateWorkspace
} from "../services/workspaceService"
import { getAuthToken, getCurrentUserFromToken } from "../utils/authToken"

/*
Este contexto guarda a nivel de ruta los datos del workspace
determinado por el workspace_id de la url /workspace/:workspace_id

Consulta las tres APIs principales del workspace mediante hooks dedicados:
- useWorkspace     -> GET /api/workspaces/:workspace_id
- useChannelsList  -> GET /api/workspaces/:workspace_id/channels
- useMemberList    -> GET /api/workspaces/:workspace_id/members
*/

const WorkspaceContext = createContext(null)

/*
El wrapper keyea el contenido por workspace_id: al cambiar de espacio todos
los hooks (workspace, canales y miembros) arrancan limpios y no quedan datos
del espacio anterior durante el primer render.
*/
export function WorkspaceProvider() {
    const { workspace_id } = useParams()

    return <WorkspaceProviderInner key={workspace_id} workspace_id={workspace_id} />
}

function WorkspaceProviderInner({ workspace_id }) {
    const {
        workspace_loading,
        workspace_response,
        workspace,
        workspace_error,
        reloadWorkspace
    } = useWorkspace(workspace_id)

    const {
        channels_loading,
        channels_response,
        channels,
        channels_error,
        reloadChannels
    } = useChannelsList(workspace_id)

    const {
        members_loading,
        members_response,
        members,
        members_error,
        reloadMembers
    } = useMemberList(workspace_id)

    const authToken = getAuthToken()
    const currentUser = useMemo(() => getCurrentUserFromToken(authToken), [authToken])

    const currentMember = useMemo(() => {
        if (!currentUser?.id || !Array.isArray(members)) {
            return null
        }
        return (
            members.find(
                (member) => String(member.fk_id_usuario?._id || member.fk_id_usuario) === String(currentUser.id)
            ) || null
        )
    }, [members, currentUser?.id])

    const currentRole = currentMember?.rol || null
    const isOwner = currentRole === "owner"
    const isAdmin = currentRole === "admin"
    const canManage = isOwner || isAdmin

    const updateCurrentWorkspace = useCallback(async (data) => {
        const res = await updateWorkspace(workspace_id, data)
        await reloadWorkspace()
        return res
    }, [workspace_id, reloadWorkspace])

    const deleteCurrentWorkspace = useCallback(async () => {
        return deleteWorkspace(workspace_id)
    }, [workspace_id])

    const createWorkspaceChannel = useCallback(async (data) => {
        const res = await createChannel(workspace_id, data)
        await reloadChannels()
        return res?.data?.channel || null
    }, [workspace_id, reloadChannels])

    const updateWorkspaceChannel = useCallback(async (channel_id, data) => {
        const res = await updateChannel(workspace_id, channel_id, data)
        await reloadChannels()
        return res?.data?.channel || null
    }, [workspace_id, reloadChannels])

    const deleteWorkspaceChannel = useCallback(async (channel_id) => {
        const res = await deleteChannel(workspace_id, channel_id)
        await reloadChannels()
        return res?.data?.channel || null
    }, [workspace_id, reloadChannels])

    const inviteWorkspaceMember = useCallback(async (data) => {
        const res = await inviteMember(workspace_id, data)
        await reloadMembers()
        return res
    }, [workspace_id, reloadMembers])

    const updateWorkspaceMemberRole = useCallback(async (member_id, role) => {
        const res = await updateMemberRole(workspace_id, member_id, role)
        await reloadMembers()
        return res
    }, [workspace_id, reloadMembers])

    const removeWorkspaceMember = useCallback(async (member_id) => {
        const res = await removeMember(workspace_id, member_id)
        await reloadMembers()
        return res
    }, [workspace_id, reloadMembers])

    const reloadAllWorkspaceData = useCallback(() => {
        return Promise.all([
            reloadWorkspace(),
            reloadChannels(),
            reloadMembers()
        ])
    }, [reloadWorkspace, reloadChannels, reloadMembers])

    const contextValue = useMemo(() => ({
        workspace_id,
        workspace_loading,
        workspace_response,
        workspace,
        workspace_error,
        reloadWorkspace,

        channels_loading,
        channels_response,
        channels,
        channels_error,
        reloadChannels,

        members_loading,
        members_response,
        members,
        members_error,
        reloadMembers,

        currentUser,
        currentMember,
        currentRole,
        isOwner,
        isAdmin,
        canManage,

        updateCurrentWorkspace,
        deleteCurrentWorkspace,
        createWorkspaceChannel,
        updateWorkspaceChannel,
        deleteWorkspaceChannel,
        inviteWorkspaceMember,
        updateWorkspaceMemberRole,
        removeWorkspaceMember,
        reloadAllWorkspaceData
    }), [
        workspace_id,
        workspace_loading,
        workspace_response,
        workspace,
        workspace_error,
        reloadWorkspace,
        channels_loading,
        channels_response,
        channels,
        channels_error,
        reloadChannels,
        members_loading,
        members_response,
        members,
        members_error,
        reloadMembers,
        currentUser,
        currentMember,
        currentRole,
        isOwner,
        isAdmin,
        canManage,
        updateCurrentWorkspace,
        deleteCurrentWorkspace,
        createWorkspaceChannel,
        updateWorkspaceChannel,
        deleteWorkspaceChannel,
        inviteWorkspaceMember,
        updateWorkspaceMemberRole,
        removeWorkspaceMember,
        reloadAllWorkspaceData
    ])

    return (
        <WorkspaceContext.Provider value={contextValue}>
            <Outlet />
        </WorkspaceContext.Provider>
    )
}

export function useWorkspaceContext() {
    const context = useContext(WorkspaceContext)
    if (!context) {
        throw new Error("useWorkspaceContext debe usarse dentro de WorkspaceProvider")
    }
    return context
}
