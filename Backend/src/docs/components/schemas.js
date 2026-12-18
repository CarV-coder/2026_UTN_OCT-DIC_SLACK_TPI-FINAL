export const schemas = {
  /* ==================== ERROR ==================== */
  Error: {
    type: 'object',
    required: ['ok', 'status', 'message'],
    properties: {
      ok: { type: 'boolean', example: false },
      status: { type: 'integer', example: 400 },
      message: { type: 'string', example: 'El correo electrónico ya está registrado' }
    },
    example: { ok: false, status: 400, message: 'El correo electrónico ya está registrado' }
  },

  /* ==================== USUARIO ==================== */
  UserPublic: {
    type: 'object',
    required: ['_id', 'nombre', 'email', 'activo', 'email_verificado', 'fecha_creacion'],
    properties: {
      _id: { type: 'string', format: 'ObjectId', example: '64a1b2c3d4e5f6a7b8c9d0e1' },
      nombre: { type: 'string', minLength: 2, maxLength: 50, example: 'Ana Pérez' },
      email: { type: 'string', format: 'email', maxLength: 50, example: 'ana@example.com' },
      activo: { type: 'boolean', example: true },
      email_verificado: { type: 'boolean', example: true },
      fecha_creacion: { type: 'string', format: 'date-time', example: '2026-01-15T10:30:00.000Z' }
    }
  },

  AuthToken: {
    type: 'object',
    required: ['auth_token'],
    properties: {
      auth_token: {
        type: 'string',
        example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        description: 'JWT de sesión. Enviarlo en el header Authorization como: Bearer <token>'
      }
    }
  },

  /* ==================== WORKSPACE ==================== */
  Workspace: {
    type: 'object',
    required: ['_id', 'nombre', 'fecha_creacion'],
    properties: {
      _id: { type: 'string', format: 'ObjectId', example: '64a1b2c3d4e5f6a7b8c9d0e2' },
      nombre: { type: 'string', maxLength: 30, example: 'Mi equipo' },
      description: { type: 'string', nullable: true, maxLength: 255, example: 'Workspace de desarrollo' },
      fecha_creacion: { type: 'string', format: 'date-time', example: '2026-01-15T10:30:00.000Z' }
    }
  },

  WorkspaceSummary: {
    type: 'object',
    required: ['member_id', 'member_rol', 'workspace_id', 'workspace_nombre', 'workspace_description', 'workspace_fecha_creacion'],
    properties: {
      member_id: { type: 'string', format: 'ObjectId', example: '64a1b2c3d4e5f6a7b8c9d0e3' },
      member_rol: { type: 'string', enum: ['user', 'admin', 'owner'], example: 'owner' },
      workspace_id: { type: 'string', format: 'ObjectId', example: '64a1b2c3d4e5f6a7b8c9d0e2' },
      workspace_nombre: { type: 'string', example: 'Mi equipo' },
      workspace_description: { type: 'string', nullable: true, example: 'Workspace de desarrollo' },
      workspace_fecha_creacion: { type: 'string', format: 'date-time', example: '2026-01-15T10:30:00.000Z' }
    }
  },

  /* ==================== MIEMBRO ==================== */
  MemberBase: {
    type: 'object',
    required: ['_id', 'fk_id_usuario', 'fk_id_espacio_trabajo', 'rol', 'activo', 'invitacion_aceptada', 'fecha_creacion'],
    properties: {
      _id: { type: 'string', format: 'ObjectId', example: '64a1b2c3d4e5f6a7b8c9d0e3' },
      fk_id_usuario: { type: 'string', format: 'ObjectId', example: '64a1b2c3d4e5f6a7b8c9d0e1' },
      fk_id_espacio_trabajo: { type: 'string', format: 'ObjectId', example: '64a1b2c3d4e5f6a7b8c9d0e2' },
      rol: { type: 'string', enum: ['user', 'admin', 'owner'], example: 'user' },
      activo: { type: 'boolean', example: true },
      invitacion_aceptada: { type: 'boolean', example: true },
      fecha_creacion: { type: 'string', format: 'date-time', example: '2026-01-15T10:30:00.000Z' }
    }
  },

  MemberWithUser: {
    allOf: [
      { $ref: '#/components/schemas/MemberBase' },
      {
        type: 'object',
        properties: {
          fk_id_usuario: {
            type: 'object',
            properties: {
              _id: { type: 'string', format: 'ObjectId' },
              nombre: { type: 'string' },
              email: { type: 'string' },
              fecha_creacion: { type: 'string', format: 'date-time' }
            }
          }
        }
      }
    ]
  },

  InvitationResult: {
    type: 'object',
    required: ['membership', 'invitation_sent'],
    properties: {
      membership: { $ref: '#/components/schemas/MemberBase' },
      invitation_sent: { type: 'boolean', example: true }
    }
  },

  /* ==================== CANAL ==================== */
  Channel: {
    type: 'object',
    required: ['_id', 'name', 'fk_id_espacio_trabajo', 'fecha_creacion'],
    properties: {
      _id: { type: 'string', format: 'ObjectId', example: '64a1b2c3d4e5f6a7b8c9d0e4' },
      name: { type: 'string', maxLength: 30, example: 'general' },
      description: { type: 'string', nullable: true, maxLength: 500, example: 'Canal de anuncios' },
      fecha_creacion: { type: 'string', format: 'date-time', example: '2026-01-15T10:30:00.000Z' },
      fk_id_espacio_trabajo: { type: 'string', format: 'ObjectId', example: '64a1b2c3d4e5f6a7b8c9d0e2' }
    }
  },

  /* ==================== ADJUNTO ==================== */
  Attachment: {
    type: 'object',
    required: ['url', 'name', 'type', 'publicId', 'resourceType'],
    properties: {
      url: { type: 'string', example: 'https://res.cloudinary.com/demo/image/upload/v123/Charly-slack/userId/uuid.jpg' },
      name: { type: 'string', example: 'documento.pdf' },
      type: { type: 'string', example: 'application/pdf' },
      format: { type: 'string', example: 'pdf' },
      size: { type: 'integer', example: 1024000 },
      publicId: { type: 'string', example: 'Charly-slack/userId/uuid' },
      resourceType: { type: 'string', enum: ['image', 'video', 'raw'], example: 'image' }
    }
  },

  /* ==================== MENSAJES ==================== */
  ChannelMessage: {
    type: 'object',
    required: ['_id', 'contenido', 'fk_id_canal', 'fk_id_miembro', 'fecha_creacion', 'attachments'],
    properties: {
      _id: { type: 'string', format: 'ObjectId', example: '64a1b2c3d4e5f6a7b8c9d0e5' },
      contenido: { type: 'string', maxLength: 3000, example: 'Hola equipo' },
      fecha_creacion: { type: 'string', format: 'date-time', example: '2026-01-15T10:30:00.000Z' },
      fk_id_canal: { type: 'string', format: 'ObjectId', example: '64a1b2c3d4e5f6a7b8c9d0e4' },
      fk_id_miembro: {
        type: 'object',
        properties: {
          _id: { type: 'string', format: 'ObjectId' },
          rol: { type: 'string', enum: ['user', 'admin', 'owner'] },
          fk_id_usuario: {
            type: 'object',
            properties: {
              _id: { type: 'string', format: 'ObjectId' },
              nombre: { type: 'string' },
              email: { type: 'string' },
              fecha_creacion: { type: 'string', format: 'date-time' }
            }
          }
        }
      },
      attachments: { type: 'array', items: { $ref: '#/components/schemas/Attachment' } }
    }
  },

  DirectMessage: {
    type: 'object',
    required: ['_id', 'contenido', 'fk_id_emisor', 'fk_id_receptor', 'fecha_creacion', 'attachments'],
    properties: {
      _id: { type: 'string', format: 'ObjectId', example: '64a1b2c3d4e5f6a7b8c9d0e6' },
      contenido: { type: 'string', maxLength: 3000, example: 'Hola, ¿cómo estás?' },
      fecha_creacion: { type: 'string', format: 'date-time', example: '2026-01-15T10:30:00.000Z' },
      fk_id_emisor: {
        type: 'object',
        properties: {
          _id: { type: 'string', format: 'ObjectId' },
          rol: { type: 'string', enum: ['user', 'admin', 'owner'] },
          fk_id_usuario: {
            type: 'object',
            properties: {
              _id: { type: 'string', format: 'ObjectId' },
              nombre: { type: 'string' },
              email: { type: 'string' },
              fecha_creacion: { type: 'string', format: 'date-time' }
            }
          }
        }
      },
      fk_id_receptor: {
        type: 'object',
        properties: {
          _id: { type: 'string', format: 'ObjectId' },
          rol: { type: 'string', enum: ['user', 'admin', 'owner'] },
          fk_id_usuario: {
            type: 'object',
            properties: {
              _id: { type: 'string', format: 'ObjectId' },
              nombre: { type: 'string' },
              email: { type: 'string' },
              fecha_creacion: { type: 'string', format: 'date-time' }
            }
          }
        }
      },
      attachments: { type: 'array', items: { $ref: '#/components/schemas/Attachment' } }
    }
  },

  /* ==================== ARCHIVOS ==================== */
  UploadSignature: {
    type: 'object',
    required: ['public_id', 'timestamp', 'signature', 'api_key', 'cloud_name', 'resource_type', 'upload_url'],
    properties: {
      public_id: { type: 'string', example: 'Charly-slack/userId/uuid' },
      timestamp: { type: 'integer', example: 1700000000 },
      signature: { type: 'string', example: 'firma_hmac_sha1...' },
      api_key: { type: 'string', example: '1234567890' },
      cloud_name: { type: 'string', example: 'mi-cloud' },
      resource_type: { type: 'string', enum: ['image', 'video', 'raw'], example: 'image' },
      upload_url: { type: 'string', example: 'https://api.cloudinary.com/v1_1/mi-cloud/image/upload' }
    }
  },

  UploadedFile: {
    type: 'object',
    required: ['url', 'name', 'type', 'format', 'size', 'publicId', 'resourceType'],
    properties: {
      url: { type: 'string', example: 'https://res.cloudinary.com/demo/image/upload/v123/Charly-slack/userId/uuid.jpg' },
      name: { type: 'string', example: 'foto.jpg' },
      type: { type: 'string', example: 'image/jpeg' },
      format: { type: 'string', example: 'jpg' },
      size: { type: 'integer', example: 245760 },
      publicId: { type: 'string', example: 'Charly-slack/userId/uuid' },
      resourceType: { type: 'string', enum: ['image', 'video', 'raw'], example: 'image' }
    }
  }
};
