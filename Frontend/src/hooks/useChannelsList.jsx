import { useCallback, useEffect, useState } from "react"
import useRequest from "./useRequest"
import { getChannels } from "../services/channelService"

function useChannelsList(workspace_id) {
    const { response, error, loading, sendRequest, reset, setResponse } = useRequest()
    const [loaded_workspace_id, setLoadedWorkspaceId] = useState(workspace_id)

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
            setLoadedWorkspaceId(null)
            return
        }
        setLoadedWorkspaceId(workspace_id)
        sendRequest((signal) => getChannels(workspace_id, signal), { resetResponse: true })
    }, [workspace_id, sendRequest, reset])

    const is_stale = loaded_workspace_id !== workspace_id

    return {
        channels_response: is_stale ? null : response,
        channels: is_stale ? [] : response?.data?.channels || [],
        channels_error: is_stale ? null : error,
        channels_loading: loading || is_stale,
        reloadChannels,
        setChannelsResponse: setResponse
    }
}

export default useChannelsList
