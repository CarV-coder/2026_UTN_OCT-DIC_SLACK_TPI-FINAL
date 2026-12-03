import { useCallback, useEffect } from "react"
import useRequest from "./useRequest"
import { getChannels } from "../services/channelService"

function useChannelsList(workspace_id) {
    const { response, error, loading, sendRequest, reset, setResponse } = useRequest()

    const reloadChannels = useCallback(() => {
        if (!workspace_id) {
            reset()
            return Promise.resolve(null)
        }
        return sendRequest((signal) => getChannels(workspace_id, signal))
    }, [workspace_id, sendRequest, reset])

    useEffect(() => {
        if (!workspace_id) {
            reset()
            return
        }
        sendRequest((signal) => getChannels(workspace_id, signal), { resetResponse: true })
    }, [workspace_id, sendRequest, reset])

    return {
        channels_response: response,
        channels: response?.data?.channels || [],
        channels_error: error,
        channels_loading: loading,
        reloadChannels,
        setChannelsResponse: setResponse
    }
}

export default useChannelsList
