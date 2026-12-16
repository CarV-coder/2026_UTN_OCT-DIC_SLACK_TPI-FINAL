import { useCallback, useEffect } from "react"
import useRequest from "./useRequest"
import {
    createChannelMessage,
    deleteChannelMessage,
    getChannelMessages,
    updateChannelMessage
} from "../services/messageService"

function useChannelMessages(workspace_id, channel_id) {
    const { response, error, loading, sendRequest, reset } = useRequest()
    const {
        loading: message_action_loading,
        error: message_action_error,
        sendRequest: sendActionRequest,
        reset: resetActionError
    } = useRequest()

    const reloadMessages = useCallback(() => {
        if (!workspace_id || !channel_id) {
            reset()
            return Promise.resolve(null)
        }
        return sendRequest((signal) => getChannelMessages(workspace_id, channel_id, signal))
    }, [workspace_id, channel_id, sendRequest, reset])

    useEffect(() => {
        resetActionError()
        if (!workspace_id || !channel_id) {
            reset()
            return
        }
        sendRequest(
            (signal) => getChannelMessages(workspace_id, channel_id, signal),
            { resetResponse: true }
        )
    }, [workspace_id, channel_id, sendRequest, reset, resetActionError])

    const sendMessage = useCallback(async (contenido, attachments = []) => {
        if (!workspace_id || !channel_id) {
            return null
        }
        const created = await sendActionRequest(
            (signal) => createChannelMessage(workspace_id, channel_id, contenido, attachments, signal)
        )
        if (created) {
            await reloadMessages()
        }
        return created
    }, [workspace_id, channel_id, sendActionRequest, reloadMessages])

    const editMessage = useCallback(async (message_id, contenido) => {
        if (!workspace_id || !channel_id) {
            return null
        }
        const updated = await sendActionRequest(
            (signal) => updateChannelMessage(workspace_id, channel_id, message_id, contenido, signal)
        )
        if (updated) {
            await reloadMessages()
        }
        return updated
    }, [workspace_id, channel_id, sendActionRequest, reloadMessages])

    const removeMessage = useCallback(async (message_id) => {
        if (!workspace_id || !channel_id) {
            return null
        }
        const deleted = await sendActionRequest(
            (signal) => deleteChannelMessage(workspace_id, channel_id, message_id, signal)
        )
        if (deleted) {
            await reloadMessages()
        }
        return deleted
    }, [workspace_id, channel_id, sendActionRequest, reloadMessages])

    return {
        messages_response: response,
        messages: response?.data?.messages || [],
        messages_error: error,
        messages_loading: loading,
        message_action_loading,
        message_action_error,
        reloadMessages,
        sendMessage,
        editMessage,
        removeMessage,
        clearMessageActionError: resetActionError
    }
}

export default useChannelMessages
