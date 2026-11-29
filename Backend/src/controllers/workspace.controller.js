import {
    createWorkspace as createWorkspace_service,
    deleteWorkspace as deleteWorkspace_service,
    getWorkspacesByUserId,
    updateWorkspace as updateWorkspace_service
} from "../services/workspace.service.js"

export async function createWorkspace(request, response) {
    const { name, description } = request.body || {}

    const { workspace_created, owner_membership } = await createWorkspace_service(
        request.user.id,
        { name, description }
    )

    return response.status(201).send({
        ok: true,
        status: 201,
        message: "Workspace creado correctamente",
        data: {
            workspace_created,
            owner_membership
        }
    })
}

export async function getWorkspaces(request, response) {
    const workspaces = await getWorkspacesByUserId(request.user.id)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Workspaces obtenidos",
        data: {
            workspaces
        }
    })
}

export async function getWorkspaceById(request, response) {
    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Workspace obtenido correctamente",
        data: {
            workspace_selected: request.workspace
        }
    })
}

export async function updateWorkspace(request, response) {
    const { workspace_id } = request.params
    const { name, description } = request.body || {}

    const workspace_updated = await updateWorkspace_service(
        workspace_id,
        { name, description }
    )

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Workspace actualizado correctamente",
        data: {
            workspace_updated
        }
    })
}

export async function deleteWorkspace(request, response) {
    const { workspace_id } = request.params

    const workspace_deleted = await deleteWorkspace_service(workspace_id)

    return response.status(200).send({
        ok: true,
        status: 200,
        message: "Workspace eliminado correctamente",
        data: {
            workspace_deleted
        }
    })
}
