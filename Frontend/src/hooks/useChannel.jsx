import { useCallback, useEffect } from "react"
import useRequest from "./useRequest"
import { getChannelById } from "../services/channelService"

function useChannel(workspace_id, channel_id) {
    const { response, error, loading, sendRequest, reset } = useRequest()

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
            return
        }
        sendRequest(
            (signal) => getChannelById(workspace_id, channel_id, signal),
            { resetResponse: true }
        )
    }, [workspace_id, channel_id, sendRequest, reset])

    return {
        channel_response: response,
        channel: response?.data?.channel || null,
        channel_error: error,
        channel_loading: loading,
        reloadChannel
    }
}

export default useChannel
