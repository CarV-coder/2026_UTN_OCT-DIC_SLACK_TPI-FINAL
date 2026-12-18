import {
  success200,
  success201,
  err400,
  err401,
  err403,
  err404,
  paramWorkspaceId,
  paramChannelId,
  paramAuthHeader
} from '../components/responses.js';
import { schemas } from '../components/schemas.js';

export const channelPaths = {
  /*
  POST /api/workspaces/:workspace_id/channels
  Entrada: path workspace_id, header Authorization, body { name, description }, rol owner/admin
  Salidas: 201, 400, 401, 403, 404
  */
  '/api/workspaces/{workspace_id}/channels': {
    post: {
      tags: ['Canales'],
      summary: 'Crear un canal',
      description:
        'Crea un canal en el workspace. Requiere rol owner o admin. ' +
        'El nombre debe ser único dentro del workspace (case-insensitive).',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramAuthHeader],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['name'],
              properties: {
                name: { type: 'string', maxLength: 30, example: 'general' },
                description: { type: 'string', maxLength: 500, example: 'Canal de anuncios' }
              }
            },
            example: { name: 'general', description: 'Canal de anuncios' }
          }
        }
      },
      responses: {
        201: {
          description: 'Canal creado correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 201,
                message: 'Canal creado correctamente',
                data: {
                  channel: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e4',
                    name: 'general',
                    description: 'Canal de anuncios',
                    fecha_creacion: '2026-01-15T10:30:00.000Z',
                    fk_id_espacio_trabajo: '64a1b2c3d4e5f6a7b8c9d0e2'
                  }
                }
              }
            }
          }
        },
        ...err400(
          'El nombre del canal es requerido',
          [
            ['nombre_largo', 'El nombre del canal no puede superar los 30 caracteres'],
            ['desc_invalida', 'La descripción debe ser un texto'],
            ['duplicado', 'Ya existe un canal con ese nombre en el workspace']
          ]
        ),
        ...err401(),
        ...err403('No tienes permisos suficientes para hacer esta operación'),
        ...err404('Workspace no encontrado')
      }
    },

    /*
    GET /api/workspaces/:workspace_id/channels
    Entrada: path workspace_id, header Authorization
    Salidas: 200, 400, 401, 403, 404
    */
    get: {
      tags: ['Canales'],
      summary: 'Listar canales de un workspace',
      description: 'Devuelve todos los canales del workspace. Requiere ser miembro.',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramAuthHeader],
      responses: {
        200: {
          description: 'Canales obtenidos correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Canales obtenidos correctamente',
                data: {
                  channels: [
                    {
                      _id: '64a1b2c3d4e5f6a7b8c9d0e4',
                      name: 'general',
                      description: 'Canal de anuncios',
                      fecha_creacion: '2026-01-15T10:30:00.000Z',
                      fk_id_espacio_trabajo: '64a1b2c3d4e5f6a7b8c9d0e2'
                    }
                  ]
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
    }
  },

  /*
  GET /api/workspaces/:workspace_id/channels/search
  Entrada: path workspace_id, header Authorization, query term/q
  Salidas: 200, 400, 401, 403, 404
  */
  '/api/workspaces/{workspace_id}/channels/search': {
    get: {
      tags: ['Canales'],
      summary: 'Buscar canales por nombre',
      description: 'Búsqueda case-insensitive por término. Máximo 5 resultados.',
      security: [{ bearerAuth: [] }],
      parameters: [
        paramWorkspaceId,
        paramAuthHeader,
        {
          in: 'query',
          name: 'term',
          required: false,
          schema: { type: 'string', example: 'general' },
          description: 'Término de búsqueda (alias 1)'
        },
        {
          in: 'query',
          name: 'q',
          required: false,
          schema: { type: 'string', example: 'general' },
          description: 'Término de búsqueda (alias 2)'
        }
      ],
      responses: {
        200: {
          description: 'Búsqueda de canales completada',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Búsqueda de canales completada',
                data: {
                  channels: [
                    {
                      _id: '64a1b2c3d4e5f6a7b8c9d0e4',
                      name: 'general',
                      description: 'Canal de anuncios',
                      fecha_creacion: '2026-01-15T10:30:00.000Z',
                      fk_id_espacio_trabajo: '64a1b2c3d4e5f6a7b8c9d0e2'
                    }
                  ]
                }
              }
            }
          }
        },
        ...err400('El término de búsqueda es requerido'),
        ...err401(),
        ...err403(),
        ...err404('Workspace no encontrado')
      }
    }
  },

  /*
  GET /api/workspaces/:workspace_id/channels/:channel_id
  Entrada: path workspace_id, channel_id, header Authorization
  Salidas: 200, 400, 401, 403, 404
  */
  '/api/workspaces/{workspace_id}/channels/{channel_id}': {
    get: {
      tags: ['Canales'],
      summary: 'Obtener un canal por ID',
      description: 'Devuelve el canal si pertenece al workspace. Requiere ser miembro.',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramChannelId, paramAuthHeader],
      responses: {
        200: {
          description: 'Canal obtenido correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Canal obtenido correctamente',
                data: {
                  channel: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e4',
                    name: 'general',
                    description: 'Canal de anuncios',
                    fecha_creacion: '2026-01-15T10:30:00.000Z',
                    fk_id_espacio_trabajo: '64a1b2c3d4e5f6a7b8c9d0e2'
                  }
                }
              }
            }
          }
        },
        ...err400('Id de canal inválido'),
        ...err401(),
        ...err403(),
        ...err404('Canal no encontrado')
      }
    },

    /*
    PUT /api/workspaces/:workspace_id/channels/:channel_id
    Entrada: path, header, body { name, description }, rol owner/admin
    Salidas: 200, 400, 401, 403, 404
    */
    put: {
      tags: ['Canales'],
      summary: 'Actualizar un canal',
      description: 'Actualiza nombre y/o descripción. Requiere rol owner o admin.',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramChannelId, paramAuthHeader],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                name: { type: 'string', maxLength: 30, example: 'general-v2' },
                description: { type: 'string', maxLength: 500, example: 'Canal actualizado' }
              }
            },
            example: { name: 'general-v2', description: 'Canal actualizado' }
          }
        }
      },
      responses: {
        200: {
          description: 'Canal actualizado correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Canal actualizado correctamente',
                data: {
                  channel: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e4',
                    name: 'general-v2',
                    description: 'Canal actualizado',
                    fecha_creacion: '2026-01-15T10:30:00.000Z',
                    fk_id_espacio_trabajo: '64a1b2c3d4e5f6a7b8c9d0e2'
                  }
                }
              }
            }
          }
        },
        ...err400(
          'Debes enviar al menos el nombre o la descripción para actualizar',
          [
            ['nombre_largo', 'El nombre del canal no puede superar los 30 caracteres'],
            ['desc_invalida', 'La descripción debe ser un texto'],
            ['duplicado', 'Ya existe un canal con ese nombre en el workspace']
          ]
        ),
        ...err401(),
        ...err403('No tienes permisos suficientes para hacer esta operación'),
        ...err404('Canal no encontrado')
      }
    },

    /*
    DELETE /api/workspaces/:workspace_id/channels/:channel_id
    Entrada: path, header, rol owner/admin
    Salidas: 200, 400, 401, 403, 404
    */
    delete: {
      tags: ['Canales'],
      summary: 'Eliminar un canal',
      description: 'Elimina el canal y todos sus mensajes y adjuntos. Requiere rol owner o admin.',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramChannelId, paramAuthHeader],
      responses: {
        200: {
          description: 'Canal eliminado correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Canal eliminado correctamente',
                data: {
                  channel: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e4',
                    name: 'general',
                    description: 'Canal de anuncios',
                    fecha_creacion: '2026-01-15T10:30:00.000Z',
                    fk_id_espacio_trabajo: '64a1b2c3d4e5f6a7b8c9d0e2'
                  }
                }
              }
            }
          }
        },
        ...err400('Id de canal inválido'),
        ...err401(),
        ...err403('No tienes permisos suficientes para hacer esta operación'),
        ...err404('Canal no encontrado')
      }
    }
  }
};
