import path from 'node:path';
import { fileURLToPath } from 'node:url';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/*
Configuración de Swagger:
- Las anotaciones @openapi viven arriba de cada ruta en src/routes y src/files.
- Acá solo se definen metadatos generales, seguridad y schemas/responses reutilizables.
- /api-docs      -> interfaz visual
- /api-docs.json -> especificación OpenAPI cruda
*/

const swaggerOptions = {
    definition: {
        openapi: '3.0.3',
        info: {
            title: 'Nexia API',
            version: '1.0.0',
            description:
                'Documentación de los endpoints del backend tipo Slack/Discord. ' +
                'Cada operación documenta parámetros de entrada, content-types aceptados y todas las respuestas posibles. ' +
                'Autenticación: header Authorization con Bearer JWT obtenido en POST /api/auth/login.',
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
            { name: 'Usuarios', description: 'Consulta, actualización y desactivación del usuario propio' },
            { name: 'Workspaces', description: 'Espacios de trabajo: crear, listar, obtener, actualizar y eliminar' },
            { name: 'Miembros', description: 'Invitación, listado, cambio de rol y remoción de miembros' },
            { name: 'Canales', description: 'Canales de un workspace: crear, listar, buscar, obtener, actualizar y eliminar' },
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
                    description: 'JWT obtenido en POST /api/auth/login. Formato: Bearer <token>'
                }
            },
            schemas: {
                SuccessResponse: {
                    type: 'object',
                    required: ['ok', 'status', 'message'],
                    properties: {
                        ok: { type: 'boolean', example: true },
                        status: { type: 'integer', example: 200 },
                        message: { type: 'string', example: 'Operación exitosa' }
                    }
                },
                ErrorResponse: {
                    type: 'object',
                    required: ['ok', 'status', 'message'],
                    properties: {
                        ok: { type: 'boolean', example: false },
                        status: { type: 'integer', example: 400 },
                        message: { type: 'string', example: 'Solicitud inválida' }
                    }
                },
                UserPublic: {
                    type: 'object',
                    required: ['_id', 'nombre', 'email', 'activo', 'email_verificado', 'fecha_creacion'],
                    properties: {
                        _id: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e1' },
                        nombre: { type: 'string', example: 'Ana Pérez' },
                        email: { type: 'string', format: 'email', example: 'ana@example.com' },
                        activo: { type: 'boolean', example: true },
                        email_verificado: { type: 'boolean', example: true },
                        fecha_creacion: { type: 'string', format: 'date-time', example: '2026-01-15T10:30:00.000Z' }
                    }
                },
                Workspace: {
                    type: 'object',
                    required: ['_id', 'nombre', 'fecha_creacion'],
                    properties: {
                        _id: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e2' },
                        nombre: { type: 'string', maxLength: 30, example: 'Mi equipo' },
                        description: { type: 'string', nullable: true, maxLength: 255, example: 'Workspace de desarrollo' },
                        fecha_creacion: { type: 'string', format: 'date-time', example: '2026-01-15T10:30:00.000Z' }
                    }
                },
                WorkspaceSummary: {
                    type: 'object',
                    required: [
                        'member_id',
                        'member_rol',
                        'workspace_id',
                        'workspace_nombre',
                        'workspace_description',
                        'workspace_fecha_creacion'
                    ],
                    properties: {
                        member_id: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e3' },
                        member_rol: { type: 'string', enum: ['user', 'admin', 'owner'], example: 'owner' },
                        workspace_id: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e2' },
                        workspace_nombre: { type: 'string', example: 'Mi equipo' },
                        workspace_description: { type: 'string', nullable: true, example: 'Workspace de desarrollo' },
                        workspace_fecha_creacion: {
                            type: 'string',
                            format: 'date-time',
                            example: '2026-01-15T10:30:00.000Z'
                        }
                    }
                },
                MemberPopulated: {
                    type: 'object',
                    required: [
                        '_id',
                        'fk_id_usuario',
                        'fk_id_espacio_trabajo',
                        'rol',
                        'activo',
                        'invitacion_aceptada',
                        'fecha_creacion'
                    ],
                    properties: {
                        _id: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e3' },
                        fk_id_usuario: {
                            type: 'object',
                            properties: {
                                _id: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e1' },
                                nombre: { type: 'string', example: 'Ana Pérez' },
                                email: { type: 'string', format: 'email', example: 'ana@example.com' },
                                fecha_creacion: {
                                    type: 'string',
                                    format: 'date-time',
                                    example: '2026-01-15T10:30:00.000Z'
                                }
                            }
                        },
                        fk_id_espacio_trabajo: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e2' },
                        rol: { type: 'string', enum: ['user', 'admin', 'owner'], example: 'user' },
                        activo: { type: 'boolean', example: true },
                        invitacion_aceptada: { type: 'boolean', example: true },
                        fecha_creacion: { type: 'string', format: 'date-time', example: '2026-01-15T10:30:00.000Z' }
                    }
                },
                MemberRaw: {
                    type: 'object',
                    required: [
                        '_id',
                        'fk_id_usuario',
                        'fk_id_espacio_trabajo',
                        'rol',
                        'activo',
                        'invitacion_aceptada',
                        'fecha_creacion'
                    ],
                    properties: {
                        _id: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e3' },
                        fk_id_usuario: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e1' },
                        fk_id_espacio_trabajo: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e2' },
                        rol: { type: 'string', enum: ['user', 'admin', 'owner'], example: 'user' },
                        activo: { type: 'boolean', example: false },
                        invitacion_aceptada: { type: 'boolean', example: true },
                        fecha_creacion: { type: 'string', format: 'date-time', example: '2026-01-15T10:30:00.000Z' }
                    }
                },
                Channel: {
                    type: 'object',
                    required: ['_id', 'name', 'fk_id_espacio_trabajo', 'fecha_creacion'],
                    properties: {
                        _id: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e4' },
                        name: { type: 'string', maxLength: 30, example: 'general' },
                        description: { type: 'string', nullable: true, maxLength: 500, example: 'Canal de anuncios' },
                        fecha_creacion: { type: 'string', format: 'date-time', example: '2026-01-15T10:30:00.000Z' },
                        fk_id_espacio_trabajo: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e2' }
                    }
                },
                Attachment: {
                    type: 'object',
                    required: ['url', 'name', 'type', 'publicId', 'resourceType'],
                    properties: {
                        url: {
                            type: 'string',
                            example: 'https://res.cloudinary.com/demo/image/upload/v123/Charly-slack/userId/uuid.jpg'
                        },
                        name: { type: 'string', example: 'documento.pdf' },
                        type: { type: 'string', example: 'application/pdf' },
                        format: { type: 'string', example: 'pdf' },
                        size: { type: 'integer', example: 1024000 },
                        publicId: { type: 'string', example: 'Charly-slack/userId/uuid' },
                        resourceType: { type: 'string', enum: ['image', 'video', 'raw'], example: 'image' }
                    }
                },
                AttachmentInput: {
                    type: 'object',
                    description:
                        'Metadatos de un archivo ya subido directamente a Cloudinary con la firma de /api/files/signature.',
                    required: ['url', 'name', 'type', 'publicId', 'resourceType'],
                    properties: {
                        url: {
                            type: 'string',
                            example: 'https://res.cloudinary.com/demo/image/upload/v123/Charly-slack/userId/uuid.jpg'
                        },
                        name: { type: 'string', maxLength: 255, example: 'documento.pdf' },
                        type: { type: 'string', example: 'application/pdf' },
                        publicId: { type: 'string', example: 'Charly-slack/userId/uuid' },
                        resourceType: { type: 'string', enum: ['image', 'video', 'raw'], example: 'raw' }
                    }
                },
                MessageAuthor: {
                    type: 'object',
                    properties: {
                        _id: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e3' },
                        rol: { type: 'string', enum: ['user', 'admin', 'owner'], example: 'user' },
                        fk_id_usuario: {
                            type: 'object',
                            properties: {
                                _id: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e1' },
                                nombre: { type: 'string', example: 'Ana Pérez' },
                                email: { type: 'string', format: 'email', example: 'ana@example.com' }
                            }
                        }
                    }
                },
                ChannelMessage: {
                    type: 'object',
                    required: ['_id', 'contenido', 'fk_id_canal', 'fk_id_miembro', 'fecha_creacion', 'attachments'],
                    properties: {
                        _id: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e5' },
                        contenido: { type: 'string', maxLength: 3000, example: 'Hola equipo' },
                        fecha_creacion: { type: 'string', format: 'date-time', example: '2026-01-15T10:30:00.000Z' },
                        fk_id_canal: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e4' },
                        fk_id_miembro: {
                            description:
                                'Objeto poblado en listar/crear/actualizar; ObjectId string en el mensaje eliminado.',
                            oneOf: [
                                { $ref: '#/components/schemas/MessageAuthor' },
                                { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e3' }
                            ]
                        },
                        attachments: {
                            type: 'array',
                            items: { $ref: '#/components/schemas/Attachment' }
                        }
                    }
                },
                DirectMessage: {
                    type: 'object',
                    required: [
                        '_id',
                        'contenido',
                        'fk_id_emisor',
                        'fk_id_receptor',
                        'fecha_creacion',
                        'attachments'
                    ],
                    properties: {
                        _id: { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e6' },
                        contenido: { type: 'string', maxLength: 3000, example: 'Hola, ¿cómo estás?' },
                        fecha_creacion: { type: 'string', format: 'date-time', example: '2026-01-15T10:30:00.000Z' },
                        fk_id_emisor: {
                            description:
                                'Objeto poblado en listar/crear/actualizar; ObjectId string en el mensaje eliminado.',
                            oneOf: [
                                { $ref: '#/components/schemas/MessageAuthor' },
                                { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e3' }
                            ]
                        },
                        fk_id_receptor: {
                            description:
                                'Objeto poblado en listar/crear/actualizar; ObjectId string en el mensaje eliminado.',
                            oneOf: [
                                { $ref: '#/components/schemas/MessageAuthor' },
                                { type: 'string', example: '64a1b2c3d4e5f6a7b8c9d0e7' }
                            ]
                        },
                        attachments: {
                            type: 'array',
                            items: { $ref: '#/components/schemas/Attachment' }
                        }
                    }
                },
                UploadSignature: {
                    type: 'object',
                    required: [
                        'public_id',
                        'timestamp',
                        'signature',
                        'api_key',
                        'cloud_name',
                        'resource_type',
                        'upload_url'
                    ],
                    properties: {
                        public_id: { type: 'string', example: 'Charly-slack/userId/uuid' },
                        timestamp: { type: 'integer', example: 1700000000 },
                        signature: { type: 'string', example: 'firma_hmac_sha1...' },
                        api_key: { type: 'string', example: '1234567890' },
                        cloud_name: { type: 'string', example: 'mi-cloud' },
                        resource_type: { type: 'string', enum: ['image', 'video', 'raw'], example: 'image' },
                        upload_url: {
                            type: 'string',
                            example: 'https://api.cloudinary.com/v1_1/mi-cloud/image/upload'
                        }
                    }
                },
                UploadedFile: {
                    type: 'object',
                    required: ['url', 'name', 'type', 'format', 'size', 'publicId', 'resourceType'],
                    properties: {
                        url: {
                            type: 'string',
                            example: 'https://res.cloudinary.com/demo/image/upload/v123/Charly-slack/userId/uuid.jpg'
                        },
                        name: { type: 'string', example: 'foto.jpg' },
                        type: { type: 'string', example: 'image/jpeg' },
                        format: { type: 'string', example: 'jpg' },
                        size: { type: 'integer', example: 245760 },
                        publicId: { type: 'string', example: 'Charly-slack/userId/uuid' },
                        resourceType: { type: 'string', enum: ['image', 'video', 'raw'], example: 'image' }
                    }
                }
            },
            responses: {
                Unauthorized: {
                    description: 'No autenticado: header ausente/malformado o token inválido/expirado',
                    content: {
                        'application/json': {
                            schema: { $ref: '#/components/schemas/ErrorResponse' },
                            examples: {
                                missing: {
                                    value: {
                                        ok: false,
                                        status: 401,
                                        message: 'El encabezado de autorización es requerido'
                                    }
                                },
                                malformed: {
                                    value: {
                                        ok: false,
                                        status: 401,
                                        message: 'El encabezado de autorización está malformado'
                                    }
                                },
                                invalid: {
                                    value: {
                                        ok: false,
                                        status: 401,
                                        message: 'El token de sesión es inválido'
                                    }
                                },
                                expired: {
                                    value: {
                                        ok: false,
                                        status: 401,
                                        message: 'Tu sesión expiró, iniciá sesión nuevamente'
                                    }
                                },
                                inactive: {
                                    value: {
                                        ok: false,
                                        status: 401,
                                        message: 'Usuario no encontrado o desactivado'
                                    }
                                }
                            }
                        }
                    }
                },
                ForbiddenWorkspace: {
                    description: 'Sin acceso al workspace: no es miembro, membresía desactivada o invitación pendiente',
                    content: {
                        'application/json': {
                            schema: { $ref: '#/components/schemas/ErrorResponse' },
                            examples: {
                                notMember: {
                                    value: { ok: false, status: 403, message: 'No eres miembro de este workspace' }
                                },
                                inactiveMembership: {
                                    value: {
                                        ok: false,
                                        status: 403,
                                        message: 'Tu membresía en este workspace ha sido desactivada'
                                    }
                                },
                                pendingInvitation: {
                                    value: {
                                        ok: false,
                                        status: 403,
                                        message: 'Debes aceptar la invitación para acceder a este workspace'
                                    }
                                }
                            }
                        }
                    }
                },
                ForbiddenRole: {
                    description: 'Sin permisos suficientes: acceso al workspace o rol requerido (owner/admin)',
                    content: {
                        'application/json': {
                            schema: { $ref: '#/components/schemas/ErrorResponse' },
                            examples: {
                                notMember: {
                                    value: { ok: false, status: 403, message: 'No eres miembro de este workspace' }
                                },
                                inactiveMembership: {
                                    value: {
                                        ok: false,
                                        status: 403,
                                        message: 'Tu membresía en este workspace ha sido desactivada'
                                    }
                                },
                                pendingInvitation: {
                                    value: {
                                        ok: false,
                                        status: 403,
                                        message: 'Debes aceptar la invitación para acceder a este workspace'
                                    }
                                },
                                forbiddenRole: {
                                    value: {
                                        ok: false,
                                        status: 403,
                                        message: 'No tienes permisos suficientes para hacer esta operación'
                                    }
                                }
                            }
                        }
                    }
                },
                WorkspaceNotFound: {
                    description: 'Workspace no encontrado',
                    content: {
                        'application/json': {
                            schema: { $ref: '#/components/schemas/ErrorResponse' },
                            example: { ok: false, status: 404, message: 'Workspace no encontrado' }
                        }
                    }
                },
                Conflict: {
                    description: 'Conflicto por registro duplicado (índice único de MongoDB)',
                    content: {
                        'application/json': {
                            schema: { $ref: '#/components/schemas/ErrorResponse' },
                            example: {
                                ok: false,
                                status: 409,
                                message: 'Ya existe un registro con esos datos'
                            }
                        }
                    }
                },
                InternalError: {
                    description: 'Error inesperado del servidor',
                    content: {
                        'application/json': {
                            schema: { $ref: '#/components/schemas/ErrorResponse' },
                            example: {
                                ok: false,
                                status: 500,
                                message: 'Error interno del servidor'
                            }
                        }
                    }
                }
            }
        },
        security: [{ bearerAuth: [] }]
    },
    apis: [
        // swagger-jsdoc usa globs con separadores POSIX tambien en Windows.
        path.join(__dirname, '../routes/*.js').replaceAll('\\', '/'),
        path.join(__dirname, '../files/*.routes.js').replaceAll('\\', '/')
    ]
};

export const swaggerSpec = swaggerJsdoc(swaggerOptions);

const swaggerUiOptions = {
    explorer: true,
    filter: true,
    docExpansion: 'none',
    persistAuthorization: true,
    displayRequestDuration: true,
    defaultModelsExpandDepth: 2,
    defaultModelExpandDepth: 2,
    displayOperationId: true,
    tryItOutEnabled: true,
    requestSnippets: { enabled: true },
    layout: 'StandaloneLayout',
    syntaxHighlight: { activated: true, theme: 'monokai' }
};

export function setupSwagger(app) {
    app.get('/api-docs.json', (_, response) => {
        response.setHeader('Content-Type', 'application/json');
        response.send(swaggerSpec);
    });

    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, swaggerUiOptions));
}
