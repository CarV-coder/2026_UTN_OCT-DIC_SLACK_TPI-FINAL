import React, { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react"
import { Outlet, useParams } from "react-router"
import useChannelsList from "../hooks/useChannelsList"
import useMemberList from "../hooks/useMemberList"
import useWorkspace from "../hooks/useWorkspace"
import useWorkspaceList from "../hooks/useWorkspaceList"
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
import {
    getAuthSnapshot,
    getServerAuthSnapshot,
    subscribeAuthChanges
} from "../utils/authToken"

/*
Este contexto guarda a nivel de ruta los datos del workspace
determinado por el workspace_id de la url /workspace/:workspace_id

Consulta las tres APIs principales del workspace mediante hooks dedicados:
- useWorkspace     -> GET /api/workspaces/:workspace_id
- useChannelsList  -> GET /api/workspaces/:workspace_id/channels
- useMemberList    -> GET /api/workspaces/:workspace_id/members

El value se divide en varios contextos para que un cambio en canales o
miembros no re-renderice a los consumidores de workspace, sesión o acciones.
*/

const WorkspaceDataContext = createContext(null)
const ChannelsContext = createContext(null)
const MembersContext = createContext(null)
const WorkspaceSessionContext = createContext(null)
const WorkspaceActionsContext = createContext(null)
const WorkspaceListContext = createContext(null)

/*
El provider exterior no tiene estado: crea el <Outlet /> una sola vez y lo
pasa como children al provider con estado. Asi los cambios de estado no
re-renderizan el arbol de la ruta, solo a los consumidores del contexto que
cambio. Tampoco se keyea por workspace_id: los hooks de datos ocultan la
respuesta anterior hasta cargar la del workspace actual.
*/
export function WorkspaceProvider() {
    const { workspace_id } = useParams()

    return (
        <WorkspaceStateProvider workspace_id={workspace_id}>
            <Outlet />
        </WorkspaceStateProvider>
    )
}

function patchResponseData(setResponse, key, updater) {
    setResponse((previous) => {
        const current_items = previous?.data?.[key] || []
        return {
            ...(previous || { ok: true, status: 200, data: {} }),
            data: {
                ...(previous?.data || {}),
                [key]: updater(current_items)
            }
        }
    })
}

function WorkspaceStateProvider({ workspace_id, children }) {
    const {
        workspace_loading,
        workspace_response,
        workspace,
        workspace_error,
        reloadWorkspace,
        setWorkspaceResponse
    } = useWorkspace(workspace_id)

    const {
        channels_loading,
        channels_response,
        channels,
        channels_error,
        reloadChannels,
        setChannelsResponse
    } = useChannelsList(workspace_id)

    const {
        members_loading,
        members_response,
        members,
        members_error,
        reloadMembers,
        setMembersResponse
    } = useMemberList(workspace_id)

    const {
        workspaces_response,
        workspaces_error,
        workspaces_loading,
        reloadWorkspaces,
        setWorkspacesResponse
    } = useWorkspaceList()

    /*
    La sesión se lee de un store externo para que el nombre actualizado en el
    perfil (o un logout en otra pestaña) se refleje sin recargar.
    */
    const auth_snapshot = useSyncExternalStore(
        subscribeAuthChanges,
        getAuthSnapshot,
        getServerAuthSnapshot
    )
    const currentUser = auth_snapshot.user
    const current_user_id = currentUser?.id

    const currentMember = useMemo(() => {
        if (!current_user_id || !Array.isArray(members)) {
            return null
        }
        return (
            members.find(
                (member) => String(member.fk_id_usuario?._id || member.fk_id_usuario) === String(current_user_id)
            ) || null
        )
    }, [members, current_user_id])

    const currentRole = currentMember?.rol || null
    const isOwner = currentRole === "owner"
    const isAdmin = currentRole === "admin"
    const canManage = isOwner || isAdmin

    const patchWorkspaceList = useCallback((updater) => {
        patchResponseData(setWorkspacesResponse, "workspaces", updater)
    }, [setWorkspacesResponse])

    const patchChannels = useCallback((updater) => {
        patchResponseData(setChannelsResponse, "channels", updater)
    }, [setChannelsResponse])

    const patchMembers = useCallback((updater) => {
        patchResponseData(setMembersResponse, "members", updater)
    }, [setMembersResponse])

    const updateCurrentWorkspace = useCallback(async (data, signal) => {
        const res = await updateWorkspace(workspace_id, data, signal)
        const workspace_updated = res?.data?.workspace_updated
        if (workspace_updated) {
            setWorkspaceResponse((previous) => ({
                ...(previous || { ok: true, status: 200, data: {} }),
                data: {
                    ...(previous?.data || {}),
                    workspace_selected: workspace_updated
                }
            }))
            patchWorkspaceList((current) =>
                current.map((item) =>
                    String(item.workspace_id) === String(workspace_id)
                        ? {
                            ...item,
                            workspace_nombre: workspace_updated.nombre ?? item.workspace_nombre,
                            workspace_description:
                                workspace_updated.description ?? item.workspace_description
                        }
                        : item
                )
            )
        }
        return res
    }, [workspace_id, setWorkspaceResponse, patchWorkspaceList])

    const deleteCurrentWorkspace = useCallback(async (signal) => {
        return deleteWorkspace(workspace_id, signal)
    }, [workspace_id])

    const createWorkspaceChannel = useCallback(async (data, signal) => {
        const res = await createChannel(workspace_id, data, signal)
        const created_channel = res?.data?.channel
        if (created_channel) {
            patchChannels((current) => [
                ...current.filter((channel) => channel._id !== created_channel._id),
                created_channel
            ])
        }
        return created_channel || null
    }, [workspace_id, patchChannels])

    const updateWorkspaceChannel = useCallback(async (channel_id, data, signal) => {
        const res = await updateChannel(workspace_id, channel_id, data, signal)
        const updated_channel = res?.data?.channel
        if (updated_channel) {
            patchChannels((current) =>
                current.map((channel) =>
                    channel._id === updated_channel._id ? updated_channel : channel
                )
            )
        }
        return updated_channel || null
    }, [workspace_id, patchChannels])

    const deleteWorkspaceChannel = useCallback(async (channel_id, signal) => {
        const res = await deleteChannel(workspace_id, channel_id, signal)
        const deleted_channel = res?.data?.channel
        const deleted_id = deleted_channel?._id || channel_id
        if (deleted_channel) {
            patchChannels((current) =>
                current.filter((channel) => channel._id !== deleted_id)
            )
        }
        return deleted_channel || null
    }, [workspace_id, patchChannels])

    const inviteWorkspaceMember = useCallback(async (data, signal) => {
        const res = await inviteMember(workspace_id, data, signal)
        const membership = res?.data?.membership
        if (membership?._id) {
            patchMembers((current) => {
                const already_exists = current.some(
                    (member) => String(member._id) === String(membership._id)
                )
                return already_exists
                    ? current.map((member) =>
                        String(member._id) === String(membership._id) ? membership : member
                    )
                    : [...current, membership]
            })
        }
        return res
    }, [workspace_id, patchMembers])

    const updateWorkspaceMemberRole = useCallback(async (member_id, role, signal) => {
        const res = await updateMemberRole(workspace_id, member_id, role, signal)
        const member_updated = res?.data?.member_updated
        if (member_updated) {
            patchMembers((current) =>
                current.map((member) =>
                    String(member._id) === String(member_updated._id) ? member_updated : member
                )
            )
        }
        return res
    }, [workspace_id, patchMembers])

    const removeWorkspaceMember = useCallback(async (member_id, signal) => {
        const res = await removeMember(workspace_id, member_id, signal)
        const member_deleted = res?.data?.member_deleted
        const deleted_id = member_deleted?._id || member_id
        if (res) {
            patchMembers((current) =>
                current.filter((member) => String(member._id) !== String(deleted_id))
            )
        }
        return res
    }, [workspace_id, patchMembers])

    const reloadAllWorkspaceData = useCallback(() => {
        return Promise.all([
            reloadWorkspace(),
            reloadChannels(),
            reloadMembers()
        ])
    }, [reloadWorkspace, reloadChannels, reloadMembers])

    const workspace_data_value = useMemo(() => ({
        workspace_id,
        workspace_loading,
        workspace_response,
        workspace,
        workspace_error,
        reloadWorkspace
    }), [
        workspace_id,
        workspace_loading,
        workspace_response,
        workspace,
        workspace_error,
        reloadWorkspace
    ])

    const channels_value = useMemo(() => ({
        channels_loading,
        channels_response,
        channels,
        channels_error,
        reloadChannels
    }), [
        channels_loading,
        channels_response,
        channels,
        channels_error,
        reloadChannels
    ])

    const members_value = useMemo(() => ({
        members_loading,
        members_response,
        members,
        members_error,
        reloadMembers
    }), [
        members_loading,
        members_response,
        members,
        members_error,
        reloadMembers
    ])

    const session_value = useMemo(() => ({
        currentUser,
        currentMember,
        currentRole,
        isOwner,
        isAdmin,
        canManage
    }), [
        currentUser,
        currentMember,
        currentRole,
        isOwner,
        isAdmin,
        canManage
    ])

    const actions_value = useMemo(() => ({
        workspace_id,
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

    const workspace_list_value = useMemo(() => ({
        workspaces_response,
        workspaces_error,
        workspaces_loading,
        reloadWorkspaces
    }), [
        workspaces_response,
        workspaces_error,
        workspaces_loading,
        reloadWorkspaces
    ])

    return (
        <WorkspaceListContext.Provider value={workspace_list_value}>
            <WorkspaceActionsContext.Provider value={actions_value}>
                <WorkspaceDataContext.Provider value={workspace_data_value}>
                    <ChannelsContext.Provider value={channels_value}>
                        <MembersContext.Provider value={members_value}>
                            <WorkspaceSessionContext.Provider value={session_value}>
                                {children}
                            </WorkspaceSessionContext.Provider>
                        </MembersContext.Provider>
                    </ChannelsContext.Provider>
                </WorkspaceDataContext.Provider>
            </WorkspaceActionsContext.Provider>
        </WorkspaceListContext.Provider>
    )
}

function useRequiredContext(context, hook_name) {
    const value = useContext(context)
    if (!value) {
        throw new Error(`${hook_name} debe usarse dentro de WorkspaceProvider`)
    }
    return value
}

export function useWorkspaceData() {
    return useRequiredContext(WorkspaceDataContext, "useWorkspaceData")
}

export function useChannels() {
    return useRequiredContext(ChannelsContext, "useChannels")
}

export function useMembers() {
    return useRequiredContext(MembersContext, "useMembers")
}

export function useWorkspaceSession() {
    return useRequiredContext(WorkspaceSessionContext, "useWorkspaceSession")
}

export function useWorkspaceActions() {
    return useRequiredContext(WorkspaceActionsContext, "useWorkspaceActions")
}

export function useWorkspaceListContext() {
    return useRequiredContext(WorkspaceListContext, "useWorkspaceListContext")
}
