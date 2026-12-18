import {
  success200,
  success201,
  err400,
  err401,
  err403,
  err404,
  paramWorkspaceId,
  paramMessageId,
  paramAuthHeader
} from '../components/responses.js';
import { schemas } from '../components/schemas.js';

export const directMessagePaths = {
  /*
  GET /api/workspaces/:workspace_id/direct-messages/:receiver_member_id
  Entrada: path workspace_id, receiver_member_id, header Authorization
  Salidas: 200, 400, 401, 403, 404
  */
  '/api/workspaces/{workspace_id}/direct-messages/{receiver_member_id}': {
    get: {
      tags: ['Mensajes directos'],
      summary: 'Listar mensajes directos con un miembro',
      description:
        'Devuelve los mensajes intercambiados entre el usuario autenticado y el miembro receptor, ordenados por fecha.',
      security: [{ bearerAuth: [] }],
      parameters: [
        paramWorkspaceId,
        {
          in: 'path',
          name: 'receiver_member_id',
          required: true,
          schema: { type: 'string', format: 'ObjectId' },
          description: 'Identificador del miembro receptor (Mongo ObjectId)'
        },
        paramAuthHeader
      ],
      responses: {
        200: {
          description: 'Mensajes directos obtenidos correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Mensajes directos obtenidos correctamente',
                data: {
                  messages: [
                    {
                      _id: '64a1b2c3d4e5f6a7b8c9d0e6',
                      contenido: 'Hola, ¿cómo estás?',
                      fecha_creacion: '2026-01-15T10:30:00.000Z',
                      fk_id_emisor: {
                        _id: '64a1b2c3d4e5f6a7b8c9d0e3',
                        rol: 'user',
                        fk_id_usuario: { _id: '64a1b2c3d4e5f6a7b8c9d0e1', nombre: 'Ana Pérez', email: 'ana@example.com' }
                      },
                      fk_id_receptor: {
                        _id: '64a1b2c3d4e5f6a7b8c9d0e7',
                        rol: 'user',
                        fk_id_usuario: { _id: '64a1b2c3d4e5f6a7b8c9d0e8', nombre: 'Luis Gómez', email: 'luis@example.com' }
                      },
                      attachments: []
                    }
                  ]
                }
              }
            }
          }
        },
        ...err400(
          'Id de miembro receptor inválido',
          [
            ['no_encontrado', 'Miembro receptor no encontrado en este workspace'],
            ['inactivo', 'El miembro receptor ya no pertenece a este workspace'],
            ['sin_aceptar', 'El miembro receptor aún no aceptó la invitación']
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
    POST /api/workspaces/:workspace_id/direct-messages/:receiver_member_id
    Entrada: multipart/form-data { contenido?, files[]?, attachments? }, path, header
    Salidas: 201, 400, 401, 403, 404
    */
    post: {
      tags: ['Mensajes directos'],
      summary: 'Enviar un mensaje directo',
      description:
        'Envía un mensaje directo con texto opcional y hasta 5 archivos adjuntos (25 MB c/u). ' +
        'content-type: multipart/form-data.',
      security: [{ bearerAuth: [] }],
      parameters: [
        paramWorkspaceId,
        {
          in: 'path',
          name: 'receiver_member_id',
          required: true,
          schema: { type: 'string', format: 'ObjectId' },
          description: 'Identificador del miembro receptor (Mongo ObjectId)'
        },
        paramAuthHeader
      ],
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
                  example: 'Hola Luis, te pasé el archivo',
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
          description: 'Mensaje directo enviado correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 201,
                message: 'Mensaje directo enviado correctamente',
                data: {
                  message: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e6',
                    contenido: 'Hola Luis, te pasé el archivo',
                    fecha_creacion: '2026-01-15T10:30:00.000Z',
                    fk_id_emisor: {
                      _id: '64a1b2c3d4e5f6a7b8c9d0e3',
                      rol: 'user',
                      fk_id_usuario: { _id: '64a1b2c3d4e5f6a7b8c9d0e1', nombre: 'Ana Pérez', email: 'ana@example.com' }
                    },
                    fk_id_receptor: {
                      _id: '64a1b2c3d4e5f6a7b8c9d0e7',
                      rol: 'user',
                      fk_id_usuario: { _id: '64a1b2c3d4e5f6a7b8c9d0e8', nombre: 'Luis Gómez', email: 'luis@example.com' }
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
            ['receptor_invalido', 'Id de miembro receptor inválido'],
            ['receptor_no_encontrado', 'Miembro receptor no encontrado en este workspace']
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
    PUT /api/workspaces/:workspace_id/direct-messages/:message_id
    Entrada: path, header, body JSON { contenido }, rol autor
    Salidas: 200, 400, 401, 403, 404
    */
    put: {
      tags: ['Mensajes directos'],
      summary: 'Actualizar un mensaje directo',
      description: 'Actualiza el texto de un mensaje directo. Solo el autor puede editarlo.',
      security: [{ bearerAuth: [] }],
      parameters: [
        paramWorkspaceId,
        paramMessageId,
        paramAuthHeader
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['contenido'],
              properties: {
                contenido: { type: 'string', maxLength: 3000, example: 'Mensaje directo editado' }
              }
            },
            example: { contenido: 'Mensaje directo editado' }
          }
        }
      },
      responses: {
        200: {
          description: 'Mensaje directo actualizado correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Mensaje directo actualizado correctamente',
                data: {
                  message: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e6',
                    contenido: 'Mensaje directo editado',
                    fecha_creacion: '2026-01-15T10:30:00.000Z',
                    fk_id_emisor: '64a1b2c3d4e5f6a7b8c9d0e3',
                    fk_id_receptor: '64a1b2c3d4e5f6a7b8c9d0e7',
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
            ['mensaje_invalido', 'Id de mensaje inválido']
          ]
        ),
        ...err401(),
        ...err403(
          'No tienes permisos sobre este mensaje directo',
          [
            ['no_miembro', 'No eres miembro de este workspace'],
            ['inactiva', 'Tu membresía en este workspace ha sido desactivada'],
            ['pendiente', 'Debes aceptar la invitación para acceder a este workspace']
          ]
        ),
        ...err404(
          'Mensaje directo no encontrado',
          [
            ['no_pertenece', 'Mensaje directo no pertenece a este workspace']
          ]
        )
      }
    },

    /*
    DELETE /api/workspaces/:workspace_id/direct-messages/:message_id
    Entrada: path, header, rol autor
    Salidas: 200, 400, 401, 403, 404
    */
    delete: {
      tags: ['Mensajes directos'],
      summary: 'Eliminar un mensaje directo',
      description: 'Elimina un mensaje directo. Solo el autor puede eliminarlo.',
      security: [{ bearerAuth: [] }],
      parameters: [paramWorkspaceId, paramMessageId, paramAuthHeader],
      responses: {
        200: {
          description: 'Mensaje directo eliminado correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Mensaje directo eliminado correctamente',
                data: {
                  message: {
                    _id: '64a1b2c3d4e5f6a7b8c9d0e6',
                    contenido: 'Hola Luis, te pasé el archivo',
                    fecha_creacion: '2026-01-15T10:30:00.000Z',
                    fk_id_emisor: '64a1b2c3d4e5f6a7b8c9d0e3',
                    fk_id_receptor: '64a1b2c3d4e5f6a7b8c9d0e7',
                    attachments: []
                  }
                }
              }
            }
          }
        },
        ...err400('Id de mensaje inválido'),
        ...err401(),
        ...err403('No tienes permisos sobre este mensaje directo'),
        ...err404(
          'Mensaje directo no encontrado',
          [
            ['no_pertenece', 'Mensaje directo no pertenece a este workspace']
          ]
        )
      }
    }
  }
};
