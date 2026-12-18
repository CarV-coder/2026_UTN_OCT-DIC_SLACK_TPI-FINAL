import {
  success200,
  success201,
  success200Html,
  err400,
  err401,
  err403,
  err404,
  err500,
  paramAuthHeader
} from '../components/responses.js';

/*
POST /api/auth/register
Entrada: application/json { username, email, password }
Salidas: 201 creado, 400 validación/duplicado, 500 error de email/servidor
*/
export const authPaths = {
  '/api/auth/register': {
    post: {
      tags: ['Auth'],
      summary: 'Registrar un nuevo usuario',
      description:
        'Crea un usuario con nombre de usuario, email y contraseña. ' +
        'Envía un correo de verificación. El usuario queda creado pero sin verificar.',
      security: [],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['username', 'email', 'password'],
              properties: {
                username: { type: 'string', minLength: 2, maxLength: 50, example: 'ana_perez' },
                email: { type: 'string', format: 'email', maxLength: 50, example: 'ana@example.com' },
                password: { type: 'string', format: 'password', minLength: 8, maxLength: 100, example: 'Contraseña123' }
              }
            },
            example: { username: 'ana_perez', email: 'ana@example.com', password: 'Contraseña123' }
          }
        }
      },
      responses: {
        201: {
          description: 'Usuario registrado exitosamente',
          content: {
            'application/json': {
              example: { ok: true, status: 201, message: 'Usuario registrado exitosamente' }
            }
          }
        },
        ...err400(
          'El correo, la contraseña y el nombre de usuario son requeridos',
          [
            ['nombre_corto', 'El nombre de usuario debe tener al menos 2 caracteres'],
            ['nombre_largo', 'El nombre de usuario no puede superar los 50 caracteres'],
            ['email_invalido', 'El correo electrónico no es válido'],
            ['email_largo', 'El correo electrónico no puede superar los 50 caracteres'],
            ['password_corto', 'La contraseña debe tener al menos 8 caracteres'],
            ['password_largo', 'La contraseña no puede superar los 72 bytes'],
            ['email_duplicado', 'El correo electrónico ya está registrado']
          ]
        ),
        ...err500('No se pudo enviar el correo de verificación, intenta nuevamente')
      }
    }
  },

  /*
  POST /api/auth/login
  Entrada: application/json { email, password }
  Salidas: 200 token, 400/401/403 credenciales, 500
  */
  '/api/auth/login': {
    post: {
      tags: ['Auth'],
      summary: 'Iniciar sesión',
      description:
        'Autentica con email y contraseña. Devuelve un JWT válido por 1 día. ' +
        'Requiere email verificado y cuenta activa.',
      security: [],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email', 'password'],
              properties: {
                email: { type: 'string', format: 'email', example: 'ana@example.com' },
                password: { type: 'string', format: 'password', example: 'Contraseña123' }
              }
            },
            example: { email: 'ana@example.com', password: 'Contraseña123' }
          }
        }
      },
      responses: {
        200: {
          description: 'Inicio de sesión exitoso',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Inicio de sesión exitoso',
                data: { auth_token: 'eyJhbGciOiJIUzI1NiIs...' }
              }
            }
          }
        },
        ...err400('El correo y la contraseña son requeridos', [
          ['email_invalido', 'El correo electrónico no es válido']
        ]),
        ...err401('Correo o contraseña incorrectos'),
        ...err403(
          'Tenés que verificar tu correo electrónico antes de iniciar sesión',
          [
            ['desactivado', 'Usuario desactivado de la plataforma. Si querés volver, solicitá la reactivación desde el inicio de sesión']
          ]
        ),
        ...err500()
      }
    }
  },

  /*
  GET /api/auth/verify-email
  Entrada: query verify_email_token o verification_token
  Salidas: 200 verificado, 400 token inválido/expirado, 404 usuario no encontrado, 500
  */
  '/api/auth/verify-email': {
    get: {
      tags: ['Auth'],
      summary: 'Verificar email del usuario',
      description: 'Valida el token de verificación recibido por correo y marca el email como verificado.',
      security: [],
      parameters: [
        {
          in: 'query',
          name: 'verify_email_token',
          required: false,
          schema: { type: 'string' },
          description: 'Token de verificación (alias 1)'
        },
        {
          in: 'query',
          name: 'verification_token',
          required: false,
          schema: { type: 'string' },
          description: 'Token de verificación (alias 2)'
        }
      ],
      responses: {
        200: {
          description: 'Usuario verificado exitosamente',
          content: {
            'application/json': {
              example: { ok: true, status: 200, message: 'Usuario verificado exitosamente' }
            }
          }
        },
        ...err400(
          'Token de verificación requerido',
          [
            ['expirado', 'El token de verificación expiró'],
            ['invalido', 'Token de verificación inválido']
          ]
        ),
        ...err404('Usuario no encontrado'),
        ...err500()
      }
    }
  },

  /*
  POST /api/auth/verify-email/resend
  Entrada: application/json { email }
  Salidas: 200 reenviado, 400/404, 500
  */
  '/api/auth/verify-email/resend': {
    post: {
      tags: ['Auth'],
      summary: 'Reenviar correo de verificación',
      description: 'Reenvía el enlace de verificación al email indicado.',
      security: [],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email'],
              properties: {
                email: { type: 'string', format: 'email', example: 'ana@example.com' }
              }
            },
            example: { email: 'ana@example.com' }
          }
        }
      },
      responses: {
        200: {
          description: 'Correo de verificación reenviado exitosamente',
          content: {
            'application/json': {
              example: { ok: true, status: 200, message: 'Correo de verificación reenviado exitosamente' }
            }
          }
        },
        ...err400(
          'El correo electrónico es requerido',
          [
            ['invalido', 'El correo electrónico no es válido'],
            ['no_encontrado', 'Usuario no encontrado'],
            ['ya_verificado', 'Tu correo electrónico ya está verificado']
          ]
        ),
        ...err500('No se pudo enviar el correo de verificación, intenta nuevamente')
      }
    }
  },

  /*
  POST /api/auth/forgot-password
  Entrada: application/json { email }
  Salidas: 200 (siempre, para no revelar si el email existe), 400, 500
  */
  '/api/auth/forgot-password': {
    post: {
      tags: ['Auth'],
      summary: 'Solicitar restablecimiento de contraseña',
      description:
        'Envía un enlace de restablecimiento al email si está registrado. ' +
        'Siempre responde 200 para no revelar si el email existe.',
      security: [],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email'],
              properties: {
                email: { type: 'string', format: 'email', example: 'ana@example.com' }
              }
            },
            example: { email: 'ana@example.com' }
          }
        }
      },
      responses: {
        200: {
          description: 'Si el correo está registrado, se envía el enlace',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Si el correo está registrado, te enviamos un enlace para restablecer tu contraseña'
              }
            }
          }
        },
        ...err400('El correo electrónico es requerido', [
          ['invalido', 'El correo electrónico no es válido']
        ]),
        ...err500()
      }
    }
  },

  /*
  POST /api/auth/reset-password
  Entrada: application/json { reset_token, password }
  Salidas: 200 restablecido, 400/404 token inválido/expirado/usado, 500
  */
  '/api/auth/reset-password': {
    post: {
      tags: ['Auth'],
      summary: 'Restablecer contraseña',
      description: 'Valida el token de restablecimiento y establece la nueva contraseña.',
      security: [],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['reset_token', 'password'],
              properties: {
                reset_token: { type: 'string', example: 'tok_jwt_reset...' },
                password: { type: 'string', format: 'password', example: 'NuevaContraseña456' }
              }
            },
            example: { reset_token: 'tok_jwt_reset...', password: 'NuevaContraseña456' }
          }
        }
      },
      responses: {
        200: {
          description: 'Contraseña restablecida correctamente',
          content: {
            'application/json': {
              example: { ok: true, status: 200, message: 'Contraseña restablecida correctamente' }
            }
          }
        },
        ...err400(
          'El token de restablecimiento es requerido',
          [
            ['password_req', 'La contraseña es requerida'],
            ['expirado', 'El enlace de restablecimiento expiró'],
            ['invalido', 'Token de restablecimiento inválido'],
            ['ya_usado', 'El enlace de restablecimiento ya fue utilizado']
          ]
        ),
        ...err404('Token de restablecimiento inválido'),
        ...err500()
      }
    }
  },

  /*
  POST /api/auth/reactivate/request
  Entrada: application/json { email }
  Salidas: 200 (siempre, para no revelar), 400, 500
  */
  '/api/auth/reactivate/request': {
    post: {
      tags: ['Auth'],
      summary: 'Solicitar reactivación de cuenta',
      description:
        'Envía un enlace de reactivación si el email pertenece a una cuenta desactivada. ' +
        'Siempre responde 200 para no revelar si el email existe ni si está activo.',
      security: [],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email'],
              properties: {
                email: { type: 'string', format: 'email', example: 'ana@example.com' }
              }
            },
            example: { email: 'ana@example.com' }
          }
        }
      },
      responses: {
        200: {
          description: 'Si el correo pertenece a una cuenta desactivada, se envía el enlace',
          content: {
            'application/json': {
              example: {
                ok: true,
                status: 200,
                message: 'Si el correo pertenece a una cuenta desactivada, te enviamos un enlace para reactivarla'
              }
            }
          }
        },
        ...err400('El correo electrónico es requerido', [
          ['invalido', 'El correo electrónico no es válido']
        ]),
        ...err500()
      }
    }
  },

  /*
  GET /api/auth/reactivate/:reactivation_token
  Entrada: path param token
  Salidas: 200 HTML (página de confirmación)
  */
  '/api/auth/reactivate/{reactivation_token}': {
    get: {
      tags: ['Auth'],
      summary: 'Página de confirmación de reactivación (GET del link de mail)',
      description:
        'Muestra un formulario HTML para confirmar la reactivación. No muta nada. ' +
        'El POST a /api/auth/reactivate consume el token.',
      security: [],
      parameters: [
        {
          in: 'path',
          name: 'reactivation_token',
          required: true,
          schema: { type: 'string' },
          description: 'Token de reactivación recibido por correo'
        }
      ],
      responses: {
        ...success200Html('Página HTML de confirmación de reactivación')
      }
    }
  },

  /*
  POST /api/auth/reactivate
  Entrada: application/json o application/x-www-form-urlencoded { reactivation_token }
  Salidas: 200 JSON o HTML, 400 token inválido/expirado/usado, 403 usuario inactivo
  */
  '/api/auth/reactivate': {
    post: {
      tags: ['Auth'],
      summary: 'Reactivar cuenta (consume el token)',
      description:
        'Consume el token de reactivación y activa la cuenta. ' +
        'Acepta JSON o form-urlencoded (desde el HTML del link de mail).',
      security: [],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['reactivation_token'],
              properties: {
                reactivation_token: { type: 'string', example: 'tok_jwt_reactivate...' }
              }
            },
            example: { reactivation_token: 'tok_jwt_reactivate...' }
          },
          'application/x-www-form-urlencoded': {
            schema: {
              type: 'object',
              required: ['reactivation_token'],
              properties: {
                reactivation_token: { type: 'string', example: 'tok_jwt_reactivate...' }
              }
            }
          }
        }
      },
      responses: {
        200: {
          description: 'Cuenta reactivada correctamente (JSON) o página HTML (form-urlencoded)',
          content: {
            'application/json': {
              example: { ok: true, status: 200, message: 'Cuenta reactivada correctamente' }
            },
            'text/html': {
              example: '<html>¡Cuenta reactivada!</html>'
            }
          }
        },
        ...err400(
          'Token de reactivación requerido',
          [
            ['expirado', 'El enlace de reactivación expiró'],
            ['invalido', 'Token de invitación inválido'],
            ['ya_activa', 'La cuenta ya está activa']
          ]
        ),
        ...err403('Usuario no encontrado o desactivado')
      }
    }
  }
};
