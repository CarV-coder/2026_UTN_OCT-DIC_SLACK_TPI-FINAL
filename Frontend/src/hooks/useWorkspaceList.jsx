import { useCallback, useEffect } from "react"
import useRequest from "./useRequest"
import { getAllWorkspaces } from "../services/workspaceService"

function useWorkspaceList() {
    const { response, error, loading, sendRequest } = useRequest()

    const reloadWorkspaces = useCallback(() => {
        return sendRequest((signal) => getAllWorkspaces(signal))
    }, [sendRequest])

    useEffect(() => {
        reloadWorkspaces()
    }, [reloadWorkspaces])

    return {
        workspaces_response: response,
        workspaces_error: error,
        workspaces_loading: loading,
        reloadWorkspaces
    }
}

export default useWorkspaceList
