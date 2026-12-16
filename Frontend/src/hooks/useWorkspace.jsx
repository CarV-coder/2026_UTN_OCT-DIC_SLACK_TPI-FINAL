import { useCallback, useEffect, useState } from "react"
import useRequest from "./useRequest"
import { getWorkspaceById } from "../services/workspaceService"

function useWorkspace(workspace_id) {
    const { response, error, loading, sendRequest, reset, setResponse } = useRequest()
    const [loaded_workspace_id, setLoadedWorkspaceId] = useState(workspace_id)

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
            setLoadedWorkspaceId(null)
            return
        }
        setLoadedWorkspaceId(workspace_id)
        sendRequest((signal) => getWorkspaceById(workspace_id, signal), { resetResponse: true })
    }, [workspace_id, sendRequest, reset])

    /*
    Al cambiar de workspace sin remontar el provider, ocultamos la respuesta
    del workspace anterior hasta que el efecto reinicie la carga del actual.
    */
    const is_stale = loaded_workspace_id !== workspace_id

    return {
        workspace_response: is_stale ? null : response,
        workspace: is_stale ? null : response?.data?.workspace_selected || null,
        workspace_error: is_stale ? null : error,
        workspace_loading: loading || is_stale,
        reloadWorkspace,
        setWorkspaceResponse: setResponse
    }
}

export default useWorkspace
