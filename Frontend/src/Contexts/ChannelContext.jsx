import React, { createContext, useContext, useMemo } from "react"
import { Outlet, useParams } from "react-router"
import useChannel from "../hooks/useChannel"
import useChannelMessages from "../hooks/useChannelMessages"

/*
Este contexto guarda los datos del canal activo y sus mensajes
para la ruta /workspace/:workspace_id/:channel_id:
- useChannel         -> GET /api/workspaces/:workspace_id/channels/:channel_id
- useChannelMessages -> GET /api/workspaces/:workspace_id/channels/:channel_id/messages
*/

export const ChannelContext = createContext(null)

export function ChannelContextProvider() {
    const { workspace_id, channel_id } = useParams()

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

    const contextValue = useMemo(() => ({
        workspace_id,
        channel_id,
        channel_response,
        channel,
        channel_error,
        channel_loading,
        reloadChannel,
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
    }), [
        workspace_id,
        channel_id,
        channel_response,
        channel,
        channel_error,
        channel_loading,
        reloadChannel,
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
    ])

    return (
        <ChannelContext.Provider value={contextValue}>
            <Outlet />
        </ChannelContext.Provider>
    )
}

export function useChannelContext() {
    return useContext(ChannelContext)
}
