import { useEffect } from "react"
import useRequest from "./useRequest"
import { getAllWorkspaces } from "../services/workspaceService"

function useWorkspaceList (){
    const { response, error, loading, sendRequest } = useRequest()

    //Con este efecto me aseguro que sendrequest se ejecute una sola vez, cuando el componente que use este hook se monte
    useEffect(
        () => {
            sendRequest(
                () => getAllWorkspaces()
            )
        },
        []
    )
    
    function reloadWorkspaces() {
        sendRequest(
            () => getAllWorkspaces()
        )
    }


    return {
        workspaces_response: response,
        workspaces_error: error,
        workspaces_loading: loading,
        reloadWorkspaces
    }
}

export default useWorkspaceList