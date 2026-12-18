import {
  success200,
  success201,
  success200Html,
  err400,
  err401,
  err403,
  err404,
  err500,
  paramWorkspaceId,
  paramMemberId,
  paramAuthHeader
} from '../components/responses.js';
import { schemas } from '../components/schemas.js';

export const memberPaths = {
  /*
  GET /api/workspaces/:workspace_id/members
  Entrada: path workspace_id, header Authorization
  Salidas: 200, 400, 401, 403, 404
  */
  '/api/workspaces/{workspace_id}/members': {
    get: {
      tags: ['Miembros'],
      summary: 'Listar miembros de un workspace',
      description: 'Devuelve todos los miembros activos del workspace. Requiere ser miembro.',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramAuthHeader],
      responses: {
        200: {
          description: 'Miembros del workspace obtenidos correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Miembros del workspace obtenidos correctamente',
                data: {
                  members: [
                    {
                      _id: '64a1b2c3d4e5f6a7b8c9d0e3',
                      fk_id_usuario: {
                        _id: '64a1b2c3d4e5f6a7b8c9d0e1',
                        nombre: 'Ana Pérez',
                        email: 'ana@example.com',
                        fecha_creacion: '2026-01-15T10:30:00.000Z'
                      },
                      fk_id_espacio_trabajo: '64a1b2c3d4e5f6a7b8c9d0e2',
                      rol: 'owner',
                      activo: true,
                      invitacion_aceptada: true,
                      fecha_creacion: '2026-01-15T10:30:00.000Z'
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
  POST /api/workspaces/:workspace_id/members/invite
  Entrada: path workspace_id, header Authorization, body { email, role }, rol owner/admin
  Salidas: 201 invitado, 400, 401, 403, 404, 500
  */
  '/api/workspaces/{workspace_id}/members/invite': {
    post: {
      tags: ['Miembros'],
      summary: 'Invitar a un miembro al workspace',
      description:
        'Envía una invitación por email al usuario. Requiere rol owner o admin. ' +
        'El usuario invitado debe existir, estar activo y tener email verificado.',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramAuthHeader],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email'],
              properties: {
                email: { type: 'string', format: 'email', example: 'invitado@example.com' },
                role: { type: 'string', enum: ['admin', 'user'], default: 'user', example: 'user' }
              }
            },
            example: { email: 'invitado@example.com', role: 'user' }
          }
        }
      },
      responses: {
        201: {
          description: 'Invitación enviada correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 201,
                message: 'Invitación enviada correctamente',
                data: {
                  membership: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e5',
                    rol: 'user',
                    activo: true,
                    invitacion_aceptada: false
                  },
                  invitation_sent: true
                }
              }
            }
          }
        },
        ...err400(
          'El correo electrónico es requerido',
          [
            ['email_invalido', 'El correo electrónico no es válido'],
            ['rol_invalido', 'El rol debe ser \'admin\' o \'user\''],
            ['no_encontrado', 'Usuario no encontrado'],
            ['no_verificado', 'El usuario aún no verificó su correo electrónico'],
            ['ya_miembro', 'El usuario ya tiene una membresía o invitación pendiente en este workspace']
          ]
        ),
        ...err401(),
        ...err403('No tienes permisos suficientes para hacer esta operación'),
        ...err404('Workspace no encontrado'),
        ...err500('No se pudo enviar la invitación, intenta nuevamente')
      }
    }
  },

  /*
  GET /api/workspaces/:workspace_id/members/accept-invite/:invitation_token
  Entrada: path workspace_id, invitation_token
  Salidas: 200 HTML (página de confirmación)
  */
  '/api/workspaces/{workspace_id}/members/accept-invite/{invitation_token}': {
    get: {
      tags: ['Miembros'],
      summary: 'Página de confirmación de invitación (GET del link de mail)',
      description:
        'Muestra un formulario HTML para aceptar la invitación. No muta nada. ' +
        'El POST a .../accept-invite consume el token.',
      security: [],
      parameters: [
        paramWorkspaceId,
        {
          in: 'path',
          name: 'invitation_token',
          required: true,
          schema: { type: 'string' },
          description: 'Token de invitación recibido por correo'
        }
      ],
      responses: {
        200: {
          description: 'Página HTML de confirmación de invitación',
          content: {
            'text/html': {
              example: '<html>¡Invitación aceptada!</html>'
            }
          }
        }
      }
    }
  },

  /*
  POST /api/workspaces/:workspace_id/members/accept-invite
  Entrada: path workspace_id, body { invitation_token } (JSON o form-urlencoded)
  Salidas: 200 JSON o HTML, 400, 403
  */
  '/api/workspaces/{workspace_id}/members/accept-invite': {
    post: {
      tags: ['Miembros'],
      summary: 'Aceptar invitación (consume el token)',
      description:
        'Valida el token de invitación y acepta la membresía. ' +
        'Acepta JSON o form-urlencoded. No requiere autenticación previa (el token es la credencial).',
      security: [],
      parameters: [paramWorkspaceId],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['invitation_token'],
              properties: {
                invitation_token: { type: 'string', example: 'tok_jwt_invite...' }
              }
            },
            example: { invitation_token: 'tok_jwt_invite...' }
          },
          'application/x-www-form-urlencoded': {
            schema: {
              type: 'object',
              required: ['invitation_token'],
              properties: {
                invitation_token: { type: 'string', example: 'tok_jwt_invite...' }
              }
            }
          }
        }
      },
      responses: {
        200: {
          description: 'Invitación aceptada correctamente (JSON) o página HTML',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Invitación aceptada correctamente',
                data: { membership: { _id: '64a1b2c3d4e5f6a7b8c9d0e5', rol: 'user', invitacion_aceptada: true } }
              }
            },
            'text/html': {
              example: '<html>¡Invitación aceptada!</html>'
            }
          }
        },
        ...err400(
          'Token de invitación requerido',
          [
            ['workspace_invalido', 'Id de workspace inválido'],
            ['expirado', 'La invitación expiró'],
            ['invalido', 'Token de invitación inválido'],
            ['ya_aceptada', 'La invitación ya fue aceptada']
          ]
        ),
        ...err403('Usuario no encontrado o desactivado')
      }
    }
  },

  /*
  PUT /api/workspaces/:workspace_id/members/:member_id/role
  Entrada: path workspace_id, member_id, header Authorization, body { role }, rol owner/admin
  Salidas: 200, 400, 401, 403, 404
  */
  '/api/workspaces/{workspace_id}/members/{member_id}/role': {
    put: {
      tags: ['Miembros'],
      summary: 'Actualizar el rol de un miembro',
      description:
        'Cambia el rol (admin/user) de un miembro. Requiere rol owner o admin. ' +
        'No se puede modificar el rol del owner ni el propio rol.',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramMemberId, paramAuthHeader],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['role'],
              properties: {
                role: { type: 'string', enum: ['admin', 'user'], example: 'admin' },
                rol: { type: 'string', enum: ['admin', 'user'], example: 'admin', description: 'Alias de role (compatibilidad)' }
              }
            },
            example: { role: 'admin' }
          }
        }
      },
      responses: {
        200: {
          description: 'Rol de miembro actualizado correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Rol de miembro actualizado correctamente',
                data: { member_updated: { _id: '64a1b2c3d4e5f6a7b8c9d0e3', rol: 'admin' } }
              }
            }
          }
        },
        ...err400(
          'El rol es requerido',
          [
            ['rol_invalido', 'El rol debe ser \'admin\' o \'user\''],
            ['miembro_invalido', 'Id de miembro inválido'],
            ['miembro_no_encontrado', 'Miembro no encontrado en este workspace']
          ]
        ),
        ...err401(),
        ...err403(
          'No tienes permisos suficientes para hacer esta operación',
          [
            ['propio_rol', 'No puedes modificar tu propio rol'],
            ['owner_rol', 'No se puede modificar el rol del propietario del workspace'],
            ['admin_rol', 'Solo el propietario puede modificar el rol de un administrador']
          ]
        ),
        ...err404('Miembro no encontrado en este workspace')
      }
    }
  },

  /*
  DELETE /api/workspaces/:workspace_id/members/:member_id
  Entrada: path workspace_id, member_id, header Authorization, rol owner/admin
  Salidas: 200, 400, 401, 403, 404
  */
  '/api/workspaces/{workspace_id}/members/{member_id}': {
    delete: {
      tags: ['Miembros'],
      summary: 'Eliminar un miembro del workspace',
      description:
        'Elimina (soft delete) la membresía de un usuario. Requiere rol owner o admin. ' +
        'No se puede eliminar al owner ni a uno mismo.',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramMemberId, paramAuthHeader],
      responses: {
        200: {
          description: 'Miembro eliminado correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Miembro eliminado correctamente',
                data: { member_deleted: { _id: '64a1b2c3d4e5f6a7b8c9d0e3', activo: false } }
              }
            }
          }
        },
        ...err400(
          'Id de miembro inválido',
          [
            ['miembro_no_encontrado', 'Miembro no encontrado en este workspace']
          ]
        ),
        ...err401(),
        ...err403(
          'No tienes permisos suficientes para hacer esta operación',
          [
            ['auto_eliminar', 'No puedes eliminarte a ti mismo del workspace'],
            ['owner_eliminar', 'No se puede eliminar al propietario del workspace'],
            ['admin_eliminar', 'Solo el propietario puede eliminar a un administrador']
          ]
        ),
        ...err404('Miembro no encontrado en este workspace')
      }
    }
  }
};
