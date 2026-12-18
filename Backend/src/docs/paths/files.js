import {
  success200,
  success201,
  err400,
  err401,
  err500,
  paramAuthHeader
} from '../components/responses.js';
import { schemas } from '../components/schemas.js';

export const filePaths = {
  /*
  POST /api/files/signature
  Entrada: header Authorization, body JSON { file_name, file_type }
  Salidas: 200 firma, 400, 401, 500
  */
  '/api/files/signature': {
    post: {
      tags: ['Archivos'],
      summary: 'Obtener firma para subida directa a Cloudinary',
      description:
        'Devuelve la firma y metadatos para que el frontend suba el archivo directamente a Cloudinary, ' +
        'evitando el límite de tamaño de serverless (4.5 MB). El flujo es: 1) pedir firma, 2) subir a Cloudinary, ' +
        '3) enviar el adjunto (metadata) al crear un mensaje.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['file_type'],
              properties: {
                file_name: { type: 'string', example: 'documento.pdf' },
                file_type: {
                  type: 'string',
                  example: 'application/pdf',
                  description: 'MIME type del archivo. Valores permitidos: image/jpeg, image/png, image/webp, image/gif, application/pdf, application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document, application/vnd.ms-excel, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, text/plain, application/zip, application/x-zip-compressed, video/mp4, video/webm, video/quicktime'
                }
              }
            },
            example: { file_name: 'documento.pdf', file_type: 'application/pdf' }
          }
        }
      },
      responses: {
        200: {
          description: 'Firma de subida generada correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Firma de subida generada correctamente',
                data: {
                  public_id: 'Charly-slack/userId/uuid',
                  timestamp: 1700000000,
                  signature: 'firma_hmac_sha1...',
                  api_key: '1234567890',
                  cloud_name: 'mi-cloud',
                  resource_type: 'raw',
                  upload_url: 'https://api.cloudinary.com/v1_1/mi-cloud/raw/upload'
                }
              }
            }
          }
        },
        ...err400(
          'El tipo de archivo es requerido',
          [
            ['tipo_no_permitido', 'Tipo de archivo no permitido']
          ]
        ),
        ...err401(),
        ...err500('El almacenamiento de archivos no está configurado en el servidor')
      }
    }
  },

  /*
  POST /api/files/upload
  Entrada: header Authorization, multipart/form-data files[] (hasta 5, 25 MB c/u)
  Salidas: 201, 400, 401, 500
  */
  '/api/files/upload': {
    post: {
      tags: ['Archivos'],
      summary: 'Subir archivos pasando por el backend (compatibilidad)',
      description:
        'Sube archivos al backend (multer) y luego a Cloudinary. Se mantiene por compatibilidad; ' +
        'el flujo recomendado es /api/files/signature + subida directa a Cloudinary.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              required: ['files'],
              properties: {
                files: {
                  type: 'array',
                  items: { type: 'string', format: 'binary' },
                  maxItems: 5,
                  description: 'Hasta 5 archivos. MIME permitidos: jpg, jpeg, png, webp, gif, pdf, doc, docx, xls, xlsx, txt, zip, mp4, webm, mov. Máx 25 MB c/u.'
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
          description: 'Archivos subidos correctamente',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 201,
                message: 'Archivos subidos correctamente',
                data: {
                  files: [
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
        },
        ...err400(
          'No se enviaron archivos',
          [
            ['demasiados', 'No puedes adjuntar más de 5 archivos por mensaje'],
            ['tamano', 'Uno de los archivos supera el tamaño máximo permitido (25 MB)'],
            ['tipo', 'Tipo de archivo no permitido'],
            ['campo_invalido', 'Campo de archivos inválido']
          ]
        ),
        ...err401(),
        ...err500('El almacenamiento de archivos no está configurado en el servidor')
      }
    }
  }
};
