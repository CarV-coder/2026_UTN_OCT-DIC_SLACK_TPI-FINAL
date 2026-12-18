/*
Helpers para armar los objetos "responses" de OpenAPI sin repetir ejemplos.
Cada función devuelve un objeto { statusCode: { description, content } }.
*/

const JSON = (schemaRef, example) => ({
  'application/json': {
    schema: schemaRef ? { $ref: schemaRef } : undefined,
    example
  }
});

const HTML = (description) => ({
  'text/html': {
    schema: { type: 'string', format: 'binary', description: 'Página HTML de confirmación (link de mail)' },
    example: '<html>...</html>'
  }
});

/* ---------- Respuestas de éxito ---------- */

export const success200 = (schemaRef, example, description = 'Operación exitosa') => ({
  200: { description, content: JSON(schemaRef, example) }
});

export const success201 = (schemaRef, example, description = 'Creado exitosamente') => ({
  201: { description, content: JSON(schemaRef, example) }
});

export const success200Html = (description = 'Página de confirmación (HTML)') => ({
  200: { description, content: HTML(description) }
});

export const success201File = (example, description = 'Archivos subidos correctamente') => ({
  201: { description, content: { 'application/json': { example } } }
});

export const success200Signature = (example, description = 'Firma de subida generada') => ({
  200: { description, content: { 'application/json': { example } } }
});

/* ---------- Respuestas de error comunes ---------- */

export const err400 = (message, extraExamples = []) => ({
  400: {
    description: 'Solicitud inválida (validación / cuerpo mal formado / reglas de negocio)',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/Error' },
        examples: {
          default: { value: { ok: false, status: 400, message } },
          ...Object.fromEntries(extraExamples.map(([key, msg]) => [key, { value: { ok: false, status: 400, message: msg } }]))
        }
      }
    }
  }
});

export const err401 = (message = 'El encabezado de autorización es requerido') => ({
  401: {
    description: 'No autenticado / token inválido o expirado',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/Error' },
        examples: {
          missing: { value: { ok: false, status: 401, message: 'El encabezado de autorización es requerido' } },
          malformed: { value: { ok: false, status: 401, message: 'El encabezado de autorización está malformado' } },
          invalid: { value: { ok: false, status: 401, message: 'El token de sesión es inválido' } },
          expired: { value: { ok: false, status: 401, message: 'Tu sesión expiró, iniciá sesión nuevamente' } },
          inactive: { value: { ok: false, status: 401, message: 'Usuario no encontrado o desactivado' } },
          custom: { value: { ok: false, status: 401, message } }
        }
      }
    }
  }
});

export const err403 = (message = 'No tienes permisos suficientes para hacer esta operación') => ({
  403: {
    description: 'Prohibido (rol insuficiente / no es el dueño / no aceptaste invitación)',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/Error' },
        examples: {
          default: { value: { ok: false, status: 403, message } },
          notMember: { value: { ok: false, status: 403, message: 'No eres miembro de este workspace' } },
          inactiveMembership: { value: { ok: false, status: 403, message: 'Tu membresía en este workspace ha sido desactivada' } },
          inviteNotAccepted: { value: { ok: false, status: 403, message: 'Debes aceptar la invitación para acceder a este workspace' } },
          notSelf: { value: { ok: false, status: 403, message: 'No tienes permisos para acceder a este usuario' } }
        }
      }
    }
  }
});

export const err404 = (message = 'Recurso no encontrado') => ({
  404: {
    description: 'Recurso no encontrado',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/Error' },
        examples: {
          default: { value: { ok: false, status: 404, message } },
          route: { value: { ok: false, status: 404, message: 'Ruta no encontrada' } }
        }
      }
    }
  }
});

export const err409 = (message = 'Ya existe un registro con esos datos') => ({
  409: {
    description: 'Conflicto (registro duplicado)',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/Error' },
        example: { ok: false, status: 409, message }
      }
    }
  }
});

export const err500 = (message = 'Error interno del servidor') => ({
  500: {
    description: 'Error inesperado del servidor',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/Error' },
        example: { ok: false, status: 500, message }
      }
    }
  }
});

/* ---------- Parámetros reutilizables ---------- */

export const paramWorkspaceId = {
  in: 'path',
  name: 'workspace_id',
  required: true,
  schema: { type: 'string', format: 'ObjectId' },
  description: 'Identificador del espacio de trabajo (Mongo ObjectId)'
};

export const paramMemberId = {
  in: 'path',
  name: 'member_id',
  required: true,
  schema: { type: 'string', format: 'ObjectId' },
  description: 'Identificador de la membresía (Mongo ObjectId)'
};

export const paramChannelId = {
  in: 'path',
  name: 'channel_id',
  required: true,
  schema: { type: 'string', format: 'ObjectId' },
  description: 'Identificador del canal (Mongo ObjectId)'
};

export const paramMessageId = {
  in: 'path',
  name: 'message_id',
  required: true,
  schema: { type: 'string', format: 'ObjectId' },
  description: 'Identificador del mensaje (Mongo ObjectId)'
};

export const paramUserId = {
  in: 'path',
  name: 'user_id',
  required: true,
  schema: { type: 'string', format: 'ObjectId' },
  description: 'Identificador del usuario (Mongo ObjectId)'
};

export const paramAuthHeader = {
  in: 'header',
  name: 'Authorization',
  required: true,
  schema: { type: 'string' },
  description: 'Bearer JWT. Ejemplo: Bearer eyJhbGciOiJIUzI1NiIs...'
};
