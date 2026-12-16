import { useCallback, useEffect, useState } from "react"
import useRequest from "./useRequest"
import {
    deleteDirectMessage,
    getDirectMessages,
    sendDirectMessage,
    updateDirectMessage
} from "../services/messageService"

function useDirectMessages(workspace_id, receiver_member_id) {
    const { response, error, loading, sendRequest, reset, setResponse } = useRequest()
    const {
        loading: dm_action_loading,
        error: dm_action_error,
        sendRequest: sendActionRequest,
        reset: resetActionError
    } = useRequest()

    const request_key = `${workspace_id || ""}:${receiver_member_id || ""}`
    const [loaded_key, setLoadedKey] = useState(request_key)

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
            setLoadedKey(null)
            return
        }
        setLoadedKey(request_key)
        sendRequest(
            (signal) => getDirectMessages(workspace_id, receiver_member_id, signal),
            { resetResponse: true }
        )
    }, [workspace_id, receiver_member_id, request_key, sendRequest, reset, resetActionError])

    /* Actualiza la lista local sin volver a pedir todos los mensajes directos. */
    const patchMessages = useCallback((updater) => {
        setResponse((previous) => {
            const current_messages = previous?.data?.messages || []
            return {
                ...(previous || { ok: true, status: 200, data: {} }),
                data: {
                    ...(previous?.data || {}),
                    messages: updater(current_messages)
                }
            }
        })
    }, [setResponse])

    const sendMessage = useCallback(async (contenido, attachments = []) => {
        if (!workspace_id || !receiver_member_id) {
            return null
        }
        const created = await sendActionRequest(
            (signal) => sendDirectMessage(workspace_id, receiver_member_id, contenido, attachments, signal)
        )
        const created_message = created?.data?.message
        if (created_message) {
            patchMessages((current) => [
                ...current.filter((message) => message._id !== created_message._id),
                created_message
            ])
        }
        return created
    }, [workspace_id, receiver_member_id, sendActionRequest, patchMessages])

    const editMessage = useCallback(async (message_id, contenido) => {
        if (!workspace_id) {
            return null
        }
        const updated = await sendActionRequest(
            (signal) => updateDirectMessage(workspace_id, message_id, contenido, signal)
        )
        const updated_message = updated?.data?.message
        if (updated_message) {
            patchMessages((current) =>
                current.map((message) =>
                    message._id === updated_message._id ? updated_message : message
                )
            )
        }
        return updated
    }, [workspace_id, sendActionRequest, patchMessages])

    const removeMessage = useCallback(async (message_id) => {
        if (!workspace_id) {
            return null
        }
        const deleted = await sendActionRequest(
            (signal) => deleteDirectMessage(workspace_id, message_id, signal)
        )
        const deleted_id = deleted?.data?.message?._id || message_id
        if (deleted) {
            patchMessages((current) =>
                current.filter((message) => message._id !== deleted_id)
            )
        }
        return deleted
    }, [workspace_id, sendActionRequest, patchMessages])

    const is_stale = loaded_key !== request_key

    return {
        direct_messages_response: is_stale ? null : response,
        direct_messages: is_stale ? [] : response?.data?.messages || [],
        direct_messages_error: is_stale ? null : error,
        direct_messages_loading: loading || is_stale,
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
