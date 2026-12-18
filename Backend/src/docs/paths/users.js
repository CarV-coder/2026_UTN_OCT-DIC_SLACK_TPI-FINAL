import {
  success200,
  err400,
  err401,
  err403,
  err404,
  paramUserId,
  paramAuthHeader
} from '../components/responses.js';
import { schemas } from '../components/schemas.js';

export const userPaths = {
  /*
  GET /api/users/search
  Siempre devuelve 404 intencionalmente (eliminado por privacidad).
  */
  '/api/users/search': {
    get: {
      tags: ['Usuarios'],
      summary: 'Búsqueda global de usuarios (deshabilitada)',
      description:
        'Esta ruta fue eliminada por privacidad. Siempre responde 404 para que no sea capturada por /:user_id.',
      security: [{ bearerAuth: [] }],
      responses: {
        404: {
          description: 'Ruta no encontrada (deshabilitada intencionalmente)',
          content: {
            'application/json': {
              example: { ok: false, status: 404, message: 'Ruta no encontrada' }
            }
          }
        }
      }
    }
  },

  /*
  GET /api/users/:user_id
  Entrada: path user_id, header Authorization
  Salidas: 200 usuario, 400 id inválido, 401, 403 no es el mismo, 404 no encontrado
  */
  '/api/users/{user_id}': {
    get: {
      tags: ['Usuarios'],
      summary: 'Obtener datos de un usuario (solo propio)',
      description:
        'Devuelve los datos públicos del usuario. Solo se puede consultar el propio usuario (requireSelf).',
      security: [{ bearerAuth: [] }],
      parameters: [paramUserId, paramAuthHeader],
      responses: {
        200: {
          description: 'Detalles del usuario obtenidos exitosamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Detalles del usuario obtenidos exitosamente',
                data: {
                  user: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e1',
                    nombre: 'Ana Pérez',
                    email: 'ana@example.com',
                    activo: true,
                    email_verificado: true,
                    fecha_creacion: '2026-01-15T10:30:00.000Z'
                  }
                }
              }
            }
          }
        },
        ...err400('Id de usuario inválido'),
        ...err401(),
        ...err403('No tienes permisos para acceder a este usuario'),
        ...err404('Usuario no encontrado')
      }
    },

    /*
    PUT /api/users/:user_id
    Entrada: path user_id, header Authorization, body JSON { nombre }
    Salidas: 200 actualizado, 400, 401, 403, 404
    */
    put: {
      tags: ['Usuarios'],
      summary: 'Actualizar nombre de usuario (solo propio)',
      description: 'Actualiza el nombre del usuario. Solo el propio usuario puede hacerlo.',
      security: [{ bearerAuth: [] }],
      parameters: [paramUserId, paramAuthHeader],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['nombre'],
              properties: {
                nombre: { type: 'string', minLength: 2, maxLength: 50, example: 'Ana García' }
              }
            },
            example: { nombre: 'Ana García' }
          }
        }
      },
      responses: {
        200: {
          description: 'Usuario actualizado exitosamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Usuario actualizado exitosamente',
                data: {
                  user: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e1',
                    nombre: 'Ana García',
                    email: 'ana@example.com',
                    activo: true,
                    email_verificado: true,
                    fecha_creacion: '2026-01-15T10:30:00.000Z'
                  }
                }
              }
            }
          }
        },
        ...err400(
          'El nombre es requerido',
          [
            ['id_invalido', 'Id de usuario inválido'],
            ['nombre_corto', 'El nombre debe tener al menos 2 caracteres'],
            ['nombre_largo', 'El nombre no puede superar los 50 caracteres']
          ]
        ),
        ...err401(),
        ...err403('No tienes permisos para acceder a este usuario'),
        ...err404('Usuario no encontrado')
      }
    },

    /*
    DELETE /api/users/:user_id
    Entrada: path user_id, header Authorization
    Salidas: 200 desactivado, 400, 401, 403, 404
    */
    delete: {
      tags: ['Usuarios'],
      summary: 'Desactivar usuario (solo propio)',
      description: 'Desactiva (soft delete) la cuenta del usuario autenticado. Solo el propio usuario.',
      security: [{ bearerAuth: [] }],
      parameters: [paramUserId, paramAuthHeader],
      responses: {
        200: {
          description: 'Usuario desactivado exitosamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Usuario desactivado exitosamente',
                data: {
                  user: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e1',
                    nombre: 'Ana Pérez',
                    email: 'ana@example.com',
                    activo: false,
                    email_verificado: true,
                    fecha_creacion: '2026-01-15T10:30:00.000Z'
                  }
                }
              }
            }
          }
        },
        ...err400('Id de usuario inválido'),
        ...err401(),
        ...err403('No tienes permisos para acceder a este usuario'),
        ...err404('Usuario no encontrado')
      }
    }
  }
};
