import { useCallback, useEffect, useState } from "react"
import useRequest from "./useRequest"
import { getWorkspaceMembers } from "../services/memberService"

function useMemberList(workspace_id) {
    const { response, error, loading, sendRequest, reset, setResponse } = useRequest()
    const [loaded_workspace_id, setLoadedWorkspaceId] = useState(workspace_id)

    const reloadMembers = useCallback(() => {
        if (!workspace_id) {
            reset()
            return Promise.resolve(null)
        }
        return sendRequest((signal) => getWorkspaceMembers(workspace_id, signal))
    }, [workspace_id, sendRequest, reset])

    useEffect(() => {
        if (!workspace_id) {
            reset()
            setLoadedWorkspaceId(null)
            return
        }
        setLoadedWorkspaceId(workspace_id)
        sendRequest((signal) => getWorkspaceMembers(workspace_id, signal), { resetResponse: true })
    }, [workspace_id, sendRequest, reset])

    const is_stale = loaded_workspace_id !== workspace_id

    return {
        members_response: is_stale ? null : response,
        members: is_stale ? [] : response?.data?.members || [],
        members_error: is_stale ? null : error,
        members_loading: loading || is_stale,
        reloadMembers,
        setMembersResponse: setResponse
    }
}

export default useMemberList
