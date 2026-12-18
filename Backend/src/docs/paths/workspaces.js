import {
  success200,
  success201,
  err400,
  err401,
  err403,
  err404,
  err500,
  paramWorkspaceId,
  paramAuthHeader
} from '../components/responses.js';
import { schemas } from '../components/schemas.js';

export const workspacePaths = {
  /*
  POST /api/workspaces/
  Entrada: header Authorization, body JSON { name, description }
  Salidas: 201 creado, 400, 401, 500
  */
  '/api/workspaces/': {
    post: {
      tags: ['Workspaces'],
      summary: 'Crear un espacio de trabajo',
      description:
        'Crea un workspace y asigna al usuario autenticado como owner. ' +
        'Crea automáticamente los canales por defecto ("Informal" y "Nuevo-canal").',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['name'],
              properties: {
                name: { type: 'string', maxLength: 30, example: 'Mi equipo' },
                description: { type: 'string', maxLength: 255, example: 'Workspace de desarrollo' }
              }
            },
            example: { name: 'Mi equipo', description: 'Workspace de desarrollo' }
          }
        }
      },
      responses: {
        201: {
          description: 'Workspace creado correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 201,
                message: 'Workspace creado correctamente',
                data: {
                  workspace_created: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e2',
                    nombre: 'Mi equipo',
                    description: 'Workspace de desarrollo',
                    fecha_creacion: '2026-01-15T10:30:00.000Z'
                  },
                  owner_membership: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e3',
                    rol: 'owner',
                    activo: true,
                    invitacion_aceptada: true
                  }
                }
              }
            }
          }
        },
        ...err400(
          'El nombre del workspace es requerido',
          [
            ['nombre_largo', 'El nombre del workspace no puede superar los 30 caracteres'],
            ['desc_larga', 'La descripción no puede superar los 255 caracteres']
          ]
        ),
        ...err401(),
        ...err500()
      }
    },

    /*
    GET /api/workspaces/
    Entrada: header Authorization
    Salidas: 200 lista, 401
    */
    get: {
      tags: ['Workspaces'],
      summary: 'Listar espacios de trabajo del usuario',
      description: 'Devuelve los workspaces donde el usuario es miembro activo y aceptó la invitación.',
      security: [{ bearerAuth: [] }],
      parameters: [paramAuthHeader],
      responses: {
        200: {
          description: 'Workspaces obtenidos',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Workspaces obtenidos',
                data: {
                  workspaces: [
                    {
                      member_id: '64a1b2c3d4e5f6a7b8c9d0e3',
                      member_rol: 'owner',
                      workspace_id: '64a1b2c3d4e5f6a7b8c9d0e2',
                      workspace_nombre: 'Mi equipo',
                      workspace_description: 'Workspace de desarrollo',
                      workspace_fecha_creacion: '2026-01-15T10:30:00.000Z'
                    }
                  ]
                }
              }
            }
          }
        },
        ...err401()
      }
    }
  },

  /*
  GET /api/workspaces/:workspace_id
  Entrada: path workspace_id, header Authorization, workspaceMiddleware([])
  Salidas: 200, 400, 401, 403, 404
  */
  '/api/workspaces/{workspace_id}': {
    get: {
      tags: ['Workspaces'],
      summary: 'Obtener un espacio de trabajo por ID',
      description: 'Requiere ser miembro del workspace (cualquier rol).',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramAuthHeader],
      responses: {
        200: {
          description: 'Workspace obtenido correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Workspace obtenido correctamente',
                data: {
                  workspace_selected: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e2',
                    nombre: 'Mi equipo',
                    description: 'Workspace de desarrollo',
                    fecha_creacion: '2026-01-15T10:30:00.000Z'
                  }
                }
              }
            }
          }
        },
        ...err400('Workspace id inválido'),
        ...err401(),
        ...err403(
          'No eres miembro de este workspace',
          [
            ['inactiva', 'Tu membresía en este workspace ha sido desactivada'],
            ['pendiente', 'Debes aceptar la invitación para acceder a este workspace']
          ]
        ),
        ...err404('Workspace no encontrado')
      }
    },

    /*
    PUT /api/workspaces/:workspace_id
    Entrada: path workspace_id, header Authorization, body { name, description }, rol owner/admin
    Salidas: 200, 400, 401, 403, 404
    */
    put: {
      tags: ['Workspaces'],
      summary: 'Actualizar un espacio de trabajo',
      description:
        'Actualiza nombre y/o descripción. Requiere rol owner o admin en el workspace.',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramAuthHeader],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                name: { type: 'string', maxLength: 30, example: 'Mi equipo actualizado' },
                description: { type: 'string', maxLength: 255, example: 'Nueva descripción' }
              }
            },
            example: { name: 'Mi equipo actualizado', description: 'Nueva descripción' }
          }
        }
      },
      responses: {
        200: {
          description: 'Workspace actualizado correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Workspace actualizado correctamente',
                data: {
                  workspace_updated: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e2',
                    nombre: 'Mi equipo actualizado',
                    description: 'Nueva descripción',
                    fecha_creacion: '2026-01-15T10:30:00.000Z'
                  }
                }
              }
            }
          }
        },
        ...err400(
          'Debes enviar al menos el nombre o la descripción para actualizar',
          [
            ['nombre_largo', 'El nombre del workspace no puede superar los 30 caracteres'],
            ['desc_larga', 'La descripción no puede superar los 255 caracteres']
          ]
        ),
        ...err401(),
        ...err403('No tienes permisos suficientes para hacer esta operación'),
        ...err404('Workspace no encontrado')
      }
    },

    /*
    DELETE /api/workspaces/:workspace_id
    Entrada: path workspace_id, header Authorization, rol owner
    Salidas: 200, 400, 401, 403, 404
    */
    delete: {
      tags: ['Workspaces'],
      summary: 'Eliminar un espacio de trabajo',
      description: 'Elimina el workspace y todos sus canales, miembros y mensajes. Requiere rol owner.',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramAuthHeader],
      responses: {
        200: {
          description: 'Workspace eliminado correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Workspace eliminado correctamente',
                data: {
                  workspace_deleted: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e2',
                    nombre: 'Mi equipo',
                    description: 'Workspace de desarrollo',
                    fecha_creacion: '2026-01-15T10:30:00.000Z'
                  }
                }
              }
            }
          }
        },
        ...err400('Workspace id inválido'),
        ...err401(),
        ...err403('No tienes permisos suficientes para hacer esta operación'),
        ...err404('Workspace no encontrado')
      }
    }
  }
};
