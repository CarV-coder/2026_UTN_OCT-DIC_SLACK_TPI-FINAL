import {
  success200,
  success201,
  err400,
  err401,
  err403,
  err404,
  paramWorkspaceId,
  paramChannelId,
  paramMessageId,
  paramAuthHeader
} from '../components/responses.js';
import { schemas } from '../components/schemas.js';

export const messagePaths = {
  /*
  POST /api/workspaces/:workspace_id/channels/:channel_id/messages
  Entrada: multipart/form-data { contenido?, files[]?, attachments? }, path, header, rol miembro
  Salidas: 201, 400, 401, 403, 404
  */
  '/api/workspaces/{workspace_id}/channels/{channel_id}/messages': {
    post: {
      tags: ['Mensajes de canal'],
      summary: 'Enviar un mensaje a un canal',
      description:
        'Envía un mensaje con texto opcional y hasta 5 archivos adjuntos (25 MB c/u). ' +
        'content-type: multipart/form-data. El campo `contenido` es texto; `files` son archivos binarios; ' +
        '`attachments` es un string JSON con metadata de adjuntos ya subidos a Cloudinary (flujo de firma).',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramChannelId, paramAuthHeader],
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              properties: {
                contenido: {
                  type: 'string',
                  maxLength: 3000,
                  example: 'Hola equipo, revisen este archivo',
                  description: 'Texto del mensaje. Requerido si no hay archivos adjuntos.'
                },
                files: {
                  type: 'array',
                  items: { type: 'string', format: 'binary' },
                  maxItems: 5,
                  description: 'Hasta 5 archivos. MIME permitidos: jpg, jpeg, png, webp, gif, pdf, doc, docx, xls, xlsx, txt, zip, mp4, webm, mov. Máx 25 MB c/u.'
                },
                attachments: {
                  type: 'string',
                  example: '[{"url":"https://...","name":"foto.jpg","type":"image/jpeg","publicId":"...","resourceType":"image"}]',
                  description: 'String JSON con metadata de adjuntos ya subidos directamente a Cloudinary (máx 5 total entre files y attachments)'
                }
              }
            },
            encoding: {
              files: { style: 'form' }
            }
          }
        }
      },
      responses: {
        201: {
          description: 'Mensaje enviado correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 201,
                message: 'Mensaje enviado correctamente',
                data: {
                  message: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e5',
                    contenido: 'Hola equipo, revisen este archivo',
                    fecha_creacion: '2026-01-15T10:30:00.000Z',
                    fk_id_canal: '64a1b2c3d4e5f6a7b8c9d0e4',
                    fk_id_miembro: {
                      _id: '64a1b2c3d4e5f6a7b8c9d0e3',
                      rol: 'user',
                      fk_id_usuario: { _id: '64a1b2c3d4e5f6a7b8c9d0e1', nombre: 'Ana Pérez', email: 'ana@example.com' }
                    },
                    attachments: [
                      {
                        url: 'https://res.cloudinary.com/demo/image/upload/v123/Charly-slack/userId/uuid.jpg',
                        name: 'foto.jpg',
                        type: 'image/jpeg',
                        format: 'jpg',
                        size: 245760,
                        publicId: 'Charly-slack/userId/uuid',
                        resourceType: 'image'
                      }
                    ]
                  }
                }
              }
            }
          }
        },
        ...err400(
          'El mensaje debe contener texto o archivos',
          [
            ['mensaje_largo', 'El mensaje no puede superar los 3000 caracteres'],
            ['demasiados_archivos', 'No puedes adjuntar más de 5 archivos por mensaje'],
            ['archivo_tamano', 'El archivo adjunto supera el tamaño máximo permitido (25 MB)'],
            ['archivo_tipo', 'Tipo de archivo no permitido'],
            ['canal_invalido', 'Id de canal inválido'],
            ['canal_no_encontrado', 'Canal no encontrado']
          ]
        ),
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
    GET /api/workspaces/:workspace_id/channels/:channel_id/messages
    Entrada: path, header, rol miembro
    Salidas: 200, 400, 401, 403, 404
    */
    get: {
      tags: ['Mensajes de canal'],
      summary: 'Listar mensajes de un canal',
      description: 'Devuelve todos los mensajes del canal ordenados por fecha de creación (ascendente).',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramChannelId, paramAuthHeader],
      responses: {
        200: {
          description: 'Mensajes del canal obtenidos correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Mensajes del canal obtenidos correctamente',
                data: {
                  messages: [
                    {
                      _id: '64a1b2c3d4e5f6a7b8c9d0e5',
                      contenido: 'Hola equipo',
                      fecha_creacion: '2026-01-15T10:30:00.000Z',
                      fk_id_canal: '64a1b2c3d4e5f6a7b8c9d0e4',
                      fk_id_miembro: {
                        _id: '64a1b2c3d4e5f6a7b8c9d0e3',
                        rol: 'user',
                        fk_id_usuario: { _id: '64a1b2c3d4e5f6a7b8c9d0e1', nombre: 'Ana Pérez', email: 'ana@example.com' }
                      },
                      attachments: []
                    }
                  ]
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
    PUT /api/workspaces/:workspace_id/channels/:channel_id/messages/:message_id
    Entrada: path, header, body JSON { contenido }, rol autor
    Salidas: 200, 400, 401, 403, 404
    */
    put: {
      tags: ['Mensajes de canal'],
      summary: 'Actualizar un mensaje de canal',
      description: 'Actualiza el texto de un mensaje. Solo el autor puede editarlo.',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramChannelId, paramMessageId, paramAuthHeader],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['contenido'],
              properties: {
                contenido: { type: 'string', maxLength: 3000, example: 'Mensaje editado' }
              }
            },
            example: { contenido: 'Mensaje editado' }
          }
        }
      },
      responses: {
        200: {
          description: 'Mensaje actualizado correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Mensaje actualizado correctamente',
                data: {
                  message: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e5',
                    contenido: 'Mensaje editado',
                    fecha_creacion: '2026-01-15T10:30:00.000Z',
                    fk_id_canal: '64a1b2c3d4e5f6a7b8c9d0e4',
                    fk_id_miembro: {
                      _id: '64a1b2c3d4e5f6a7b8c9d0e3',
                      rol: 'user',
                      fk_id_usuario: { _id: '64a1b2c3d4e5f6a7b8c9d0e1', nombre: 'Ana Pérez', email: 'ana@example.com' }
                    },
                    attachments: []
                  }
                }
              }
            }
          }
        },
        ...err400(
          'El mensaje debe contener texto o archivos',
          [
            ['mensaje_largo', 'El mensaje no puede superar los 3000 caracteres'],
            ['canal_invalido', 'Id de canal inválido'],
            ['mensaje_invalido', 'Id de mensaje inválido']
          ]
        ),
        ...err401(),
        ...err403(
          'Solo el autor puede editar este mensaje',
          [
            ['no_miembro', 'No eres miembro de este workspace'],
            ['inactiva', 'Tu membresía en este workspace ha sido desactivada'],
            ['pendiente', 'Debes aceptar la invitación para acceder a este workspace']
          ]
        ),
        ...err404('Mensaje no encontrado')
      }
    },

    /*
    DELETE /api/workspaces/:workspace_id/channels/:channel_id/messages/:message_id
    Entrada: path, header, rol autor o moderador (owner/admin)
    Salidas: 200, 400, 401, 403, 404
    */
    delete: {
      tags: ['Mensajes de canal'],
      summary: 'Eliminar un mensaje de canal',
      description: 'Elimina un mensaje. Puede hacerlo el autor o un moderador (owner/admin).',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramChannelId, paramMessageId, paramAuthHeader],
      responses: {
        200: {
          description: 'Mensaje eliminado correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Mensaje eliminado correctamente',
                data: {
                  message: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e5',
                    contenido: 'Hola equipo',
                    fecha_creacion: '2026-01-15T10:30:00.000Z',
                    fk_id_canal: '64a1b2c3d4e5f6a7b8c9d0e4',
                    fk_id_miembro: '64a1b2c3d4e5f6a7b8c9d0e3',
                    attachments: []
                  }
                }
              }
            }
          }
        },
        ...err400('Id de mensaje inválido'),
        ...err401(),
        ...err403(
          'No tienes permisos para eliminar este mensaje',
          [
            ['no_miembro', 'No eres miembro de este workspace'],
            ['inactiva', 'Tu membresía en este workspace ha sido desactivada'],
            ['pendiente', 'Debes aceptar la invitación para acceder a este workspace']
          ]
        ),
        ...err404('Mensaje no encontrado')
      }
    }
  }
};
