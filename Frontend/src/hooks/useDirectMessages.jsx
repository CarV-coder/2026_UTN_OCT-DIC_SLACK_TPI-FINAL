import { useCallback, useEffect } from "react"
import useRequest from "./useRequest"
import {
    deleteDirectMessage,
    getDirectMessages,
    sendDirectMessage,
    updateDirectMessage
} from "../services/messageService"

function useDirectMessages(workspace_id, receiver_member_id) {
    const { response, error, loading, sendRequest, reset } = useRequest()
    const {
        loading: dm_action_loading,
        error: dm_action_error,
        sendRequest: sendActionRequest,
        reset: resetActionError
    } = useRequest()

    const reloadDirectMessages = useCallback(() => {
        if (!workspace_id || !receiver_member_id) {
            reset()
            return Promise.resolve(null)
        }
        return sendRequest((signal) => getDirectMessages(workspace_id, receiver_member_id, signal))
    }, [workspace_id, receiver_member_id, sendRequest, reset])

    useEffect(() => {
        resetActionError()
        if (!workspace_id || !receiver_member_id) {
            reset()
            return
        }
        sendRequest(
            (signal) => getDirectMessages(workspace_id, receiver_member_id, signal),
            { resetResponse: true }
        )
    }, [workspace_id, receiver_member_id, sendRequest, reset, resetActionError])

    const sendMessage = useCallback(async (contenido, attachments = []) => {
        if (!workspace_id || !receiver_member_id) {
            return null
        }
        const created = await sendActionRequest(
            (signal) => sendDirectMessage(workspace_id, receiver_member_id, contenido, attachments, signal)
        )
        if (created) {
            await reloadDirectMessages()
        }
        return created
    }, [workspace_id, receiver_member_id, sendActionRequest, reloadDirectMessages])

    const editMessage = useCallback(async (message_id, contenido) => {
        if (!workspace_id) {
            return null
        }
        const updated = await sendActionRequest(
            (signal) => updateDirectMessage(workspace_id, message_id, contenido, signal)
        )
        if (updated) {
            await reloadDirectMessages()
        }
        return updated
    }, [workspace_id, sendActionRequest, reloadDirectMessages])

    const removeMessage = useCallback(async (message_id) => {
        if (!workspace_id) {
            return null
        }
        const deleted = await sendActionRequest(
            (signal) => deleteDirectMessage(workspace_id, message_id, signal)
        )
        if (deleted) {
            await reloadDirectMessages()
        }
        return deleted
    }, [workspace_id, sendActionRequest, reloadDirectMessages])

    return {
        direct_messages_response: response,
        direct_messages: response?.data?.messages || [],
        direct_messages_error: error,
        direct_messages_loading: loading,
        dm_action_loading,
        dm_action_error,
        reloadDirectMessages,
        sendMessage,
        editMessage,
        removeMessage,
        clearDmActionError: resetActionError
    }
}

export default useDirectMessages
