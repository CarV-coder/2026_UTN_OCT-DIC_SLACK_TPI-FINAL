import React, { createContext, useContext, useMemo } from "react"
import { Outlet, useParams } from "react-router"
import useChannel from "../hooks/useChannel"
import useChannelMessages from "../hooks/useChannelMessages"

/*
Este contexto guarda los datos del canal activo y sus mensajes
para la ruta /workspace/:workspace_id/:channel_id:
- useChannel         -> GET /api/workspaces/:workspace_id/channels/:channel_id
- useChannelMessages -> GET /api/workspaces/:workspace_id/channels/:channel_id/messages

Se divide en dos contextos (canal y mensajes) para que un cambio en los
mensajes no re-renderice a los consumidores de los datos del canal.
*/

export const ChannelDataContext = createContext(null)
export const ChannelMessagesContext = createContext(null)
export const ChannelMessageActionsContext = createContext(null)

export function ChannelContextProvider() {
    const { workspace_id, channel_id } = useParams()

    return (
        <ChannelStateProvider workspace_id={workspace_id} channel_id={channel_id}>
            <Outlet />
        </ChannelStateProvider>
    )
}

function ChannelStateProvider({ workspace_id, channel_id, children }) {
    const {
        channel_response,
        channel,
        channel_error,
        channel_loading,
        reloadChannel
    } = useChannel(workspace_id, channel_id)

    const {
        messages_response,
        messages,
        messages_error,
        messages_loading,
        message_action_loading,
        message_action_error,
        reloadMessages,
        sendMessage,
        editMessage,
        removeMessage,
        clearMessageActionError
    } = useChannelMessages(workspace_id, channel_id)

    const channel_data_value = useMemo(() => ({
        workspace_id,
        channel_id,
        channel_response,
        channel,
        channel_error,
        channel_loading,
        reloadChannel
    }), [
        workspace_id,
        channel_id,
        channel_response,
        channel,
        channel_error,
        channel_loading,
        reloadChannel
    ])

    const channel_messages_value = useMemo(() => ({
        workspace_id,
        channel_id,
        messages_response,
        messages,
        messages_error,
        messages_loading,
        message_action_loading,
        message_action_error
    }), [
        workspace_id,
        channel_id,
        messages_response,
        messages,
        messages_error,
        messages_loading,
        message_action_loading,
        message_action_error
    ])

    const channel_message_actions_value = useMemo(() => ({
        reloadMessages,
        sendMessage,
        editMessage,
        removeMessage,
        clearMessageActionError
    }), [
        reloadMessages,
        sendMessage,
        editMessage,
        removeMessage,
        clearMessageActionError
    ])

    return (
        <ChannelDataContext.Provider value={channel_data_value}>
            <ChannelMessageActionsContext.Provider value={channel_message_actions_value}>
                <ChannelMessagesContext.Provider value={channel_messages_value}>
                    {children}
                </ChannelMessagesContext.Provider>
            </ChannelMessageActionsContext.Provider>
        </ChannelDataContext.Provider>
    )
}

export function useChannelDataContext() {
    return useContext(ChannelDataContext)
}

export function useChannelMessagesContext() {
    return useContext(ChannelMessagesContext)
}

export function useChannelMessageActions() {
    return useContext(ChannelMessageActionsContext)
}
