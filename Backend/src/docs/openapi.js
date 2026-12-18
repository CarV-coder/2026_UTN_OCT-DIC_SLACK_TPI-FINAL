import { authPaths } from './paths/auth.js';
import { userPaths } from './paths/users.js';
import { workspacePaths } from './paths/workspaces.js';
import { memberPaths } from './paths/members.js';
import { channelPaths } from './paths/channels.js';
import { messagePaths } from './paths/messages.js';
import { directMessagePaths } from './paths/directMessages.js';
import { filePaths } from './paths/files.js';
import { schemas } from './components/schemas.js';

/*
Especificación OpenAPI 3.0.3 de la API Charly Slack.
Todos los paths se fusionan acá. Los schemas y responses viven en componentes/.
*/

export default {
  openapi: '3.0.3',
  info: {
    title: 'Charly Slack API',
    version: '1.0.0',
    description:
      'Documentación robusta de los endpoints del backend tipo Slack/Discord.\n' +
      'Para cada endpoint se documentan: parámetros de entrada (path, query, header, body),\n' +
      'content-types aceptados, y TODAS las respuestas posibles (éxitos y errores).\n' +
      'Autenticación: header Authorization con Bearer JWT (se obtiene en POST /api/auth/login).',
    contact: {
      name: 'CaryPepe',
      url: 'https://github.com/CaryPepe'
    },
    license: {
      name: 'ISC',
      url: 'https://opensource.org/licenses/ISC'
    }
  },
  servers: [
    { url: '/', description: 'Servidor actual (local o Vercel)' },
    { url: 'http://localhost:4000', description: 'Desarrollo local' }
  ],
  tags: [
    { name: 'Auth', description: 'Autenticación, verificación de email, reset y reactivación de cuenta' },
    { name: 'Usuarios', description: 'Consulta, actualización y desactivación de usuario propio' },
    { name: 'Workspaces', description: 'Espacios de trabajo: crear, listar, obtener, actualizar, eliminar' },
    { name: 'Miembros', description: 'Invitación, listado, cambio de rol y remoción de miembros' },
    { name: 'Canales', description: 'Canales de un workspace: crear, listar, buscar, obtener, actualizar, eliminar' },
    { name: 'Mensajes de canal', description: 'Mensajes dentro de un canal (con adjuntos)' },
    { name: 'Mensajes directos', description: 'Mensajes directos entre miembros (con adjuntos)' },
    { name: 'Archivos', description: 'Firma de subida directa a Cloudinary y subida por backend' }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Ingresá el JWT obtenido en /api/auth/login. Formato: Bearer <token>'
      }
    },
    schemas,
    responses: {
      Error: {
        description: 'Error genérico',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' },
            example: { ok: false, status: 500, message: 'Error interno del servidor' }
          }
        }
      },
      NotFound: {
        description: 'Ruta no encontrada',
        content: {
          'application/json': {
            example: { ok: false, status: 404, message: 'Ruta no encontrada' }
          }
        }
      }
    },
    parameters: {}
  },
  security: [{ bearerAuth: [] }],
  paths: {
    ...authPaths,
    ...userPaths,
    ...workspacePaths,
    ...memberPaths,
    ...channelPaths,
    ...messagePaths,
    ...directMessagePaths,
    ...filePaths
  }
};
