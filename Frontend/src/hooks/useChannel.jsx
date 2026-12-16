import { useCallback, useEffect, useState } from "react"
import useRequest from "./useRequest"
import { getChannelById } from "../services/channelService"

function useChannel(workspace_id, channel_id) {
    const { response, error, loading, sendRequest, reset, setResponse } = useRequest()
    const request_key = `${workspace_id || ""}:${channel_id || ""}`
    const [loaded_key, setLoadedKey] = useState(request_key)

    const reloadChannel = useCallback(() => {
        if (!workspace_id || !channel_id) {
            reset()
            return Promise.resolve(null)
        }
        return sendRequest((signal) => getChannelById(workspace_id, channel_id, signal))
    }, [workspace_id, channel_id, sendRequest, reset])

    useEffect(() => {
        if (!workspace_id || !channel_id) {
            reset()
            setLoadedKey(null)
            return
        }
        setLoadedKey(request_key)
        sendRequest(
            (signal) => getChannelById(workspace_id, channel_id, signal),
            { resetResponse: true }
        )
    }, [workspace_id, channel_id, request_key, sendRequest, reset])

    const is_stale = loaded_key !== request_key

    return {
        channel_response: is_stale ? null : response,
        channel: is_stale ? null : response?.data?.channel || null,
        channel_error: is_stale ? null : error,
        channel_loading: loading || is_stale,
        reloadChannel,
        setChannelResponse: setResponse
    }
}

export default useChannel
