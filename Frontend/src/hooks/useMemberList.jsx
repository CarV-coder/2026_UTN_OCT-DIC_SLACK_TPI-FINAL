import { useCallback, useEffect } from "react"
import useRequest from "./useRequest"
import { getWorkspaceMembers } from "../services/memberService"

function useMemberList(workspace_id) {
    const { response, error, loading, sendRequest, reset, setResponse } = useRequest()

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
            return
        }
        sendRequest((signal) => getWorkspaceMembers(workspace_id, signal), { resetResponse: true })
    }, [workspace_id, sendRequest, reset])

    return {
        members_response: response,
        members: response?.data?.members || [],
        members_error: error,
        members_loading: loading,
        reloadMembers,
        setMembersResponse: setResponse
    }
}

export default useMemberList
