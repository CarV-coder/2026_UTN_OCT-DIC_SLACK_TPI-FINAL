import { useCallback, useEffect } from "react"
import useRequest from "./useRequest"
import { getWorkspaceById } from "../services/workspaceService"

function useWorkspace(workspace_id) {
    const { response, error, loading, sendRequest, reset } = useRequest()

    const reloadWorkspace = useCallback(() => {
        if (!workspace_id) {
            reset()
            return Promise.resolve(null)
        }
        return sendRequest((signal) => getWorkspaceById(workspace_id, signal))
    }, [workspace_id, sendRequest, reset])

    useEffect(() => {
        if (!workspace_id) {
            reset()
            return
        }
        sendRequest((signal) => getWorkspaceById(workspace_id, signal), { resetResponse: true })
    }, [workspace_id, sendRequest, reset])

    return {
        workspace_response: response,
        workspace: response?.data?.workspace_selected || null,
        workspace_error: error,
        workspace_loading: loading,
        reloadWorkspace
    }
}

export default useWorkspace
