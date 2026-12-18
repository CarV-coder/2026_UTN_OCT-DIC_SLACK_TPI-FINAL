# Nexia API — Documentación del Backend

> Proyecto tipo Slack/Discord desarrollado como Trabajo Integrador Final de Programación Web (UTN).
> API REST en Node.js + Express + MongoDB, con autenticación JWT, verificación de correo, invitaciones a workspaces, canales, mensajes directos y adjuntos almacenados en Cloudinary.

---

## Índice

1. [Alcance del proyecto](#1-alcance-del-proyecto)
2. [Stack y arquitectura](#2-stack-y-arquitectura)
3. [Puesta en marcha](#3-puesta-en-marcha)
4. [Autenticación y autorización](#4-autenticación-y-autorización)
5. [Middlewares](#5-middlewares)
6. [Convenciones de la API](#6-convenciones-de-la-api)
7. [Resumen de rutas](#7-resumen-de-rutas)
8. [Detalle de endpoints](#8-detalle-de-endpoints)
9. [Modelo de datos](#9-modelo-de-datos)
10. [Observabilidad](#10-observabilidad)
11. [Decisiones de diseño y notas](#11-decisiones-de-diseño-y-notas)

---

## 1. Alcance del proyecto

### 1.1 Qué es

Nexia es el backend de una plataforma de comunicación colaborativa inspirada en Slack/Discord. Permite que un usuario se registre, verifique su correo, inicie sesión y participe en **espacios de trabajo** (workspaces) junto a otros usuarios, organizando la conversación en **canales** y **mensajes directos**, con posibilidad de adjuntar archivos.

La API está pensada para ser consumida por el frontend del repositorio (`Frontend/`) y expone documentación interactiva OpenAPI en `/api-docs`.

### 1.2 Funcionalidades incluidas

| Área | Incluye |
|---|---|
| Cuentas | Registro, verificación de email, login, reenvío de verificación, recuperación de contraseña, desactivación y reactivación de cuenta |
| Usuarios | Consulta, actualización del nombre y desactivación **solo del propio usuario** |
| Workspaces | Crear, listar los propios, obtener, actualizar y eliminar (con borrado en cascada) |
| Membresías | Invitación por email, aceptación con token, listado, cambio de rol y remoción |
| Roles | `owner`, `admin`, `user` con permisos diferenciados |
| Canales | Crear, listar, buscar por nombre, obtener, actualizar y eliminar |
| Mensajes de canal | Enviar (texto y/o adjuntos), listar, editar y eliminar |
| Mensajes directos | Conversación 1 a 1 entre miembros del workspace, con adjuntos |
| Archivos | Firma para subida directa a Cloudinary y subida pasando por el backend |
| Operación | Log de consultas en MongoDB, manejo centralizado de errores y documentación Swagger |

### 1.3 Fuera de alcance

- **Tiempo real**: no hay WebSockets ni SSE. Los mensajes se obtienen por polling con `GET`.
- **Listado global o búsqueda de usuarios**: se eliminó por privacidad. `GET /api/users` no existe y `GET /api/users/search` responde 404 de forma intencional.
- **Notificaciones push**: solo se envían correos transaccionales (verificación, reset, invitación, reactivación).
- **Frontend**: este documento describe únicamente el backend.
- **Paginación**: los listados devuelven el conjunto completo (la búsqueda de canales se limita a 5 resultados).

### 1.4 Actores y roles

| Rol | Descripción |
|---|---|
| `owner` | Propietario del workspace. Se asigna automáticamente a quien lo crea. Puede hacer todo dentro del workspace, incluido eliminarlo y administrar a otros administradores. No puede ser removido ni cambiado de rol. |
| `admin` | Administrador. Puede actualizar el workspace, invitar miembros, gestionar usuarios, administrar canales y moderar mensajes. No puede tocar al `owner` ni a otros `admin`. |
| `user` | Miembro estándar. Puede leer, enviar mensajes y editar/eliminar sus propios mensajes. |

---

## 2. Stack y arquitectura

### 2.1 Tecnologías

| Componente | Tecnología |
|---|---|
| Runtime | Node.js (ES Modules, `"type": "module"`) |
| Framework HTTP | Express 5 |
| Base de datos | MongoDB + Mongoose |
| Autenticación | JSON Web Tokens (`jsonwebtoken`) |
| Hash de contraseñas | `bcrypt` |
| Correo | `nodemailer` (Gmail) |
| Archivos | Cloudinary + `multer` + `file-type` |
| Documentación | `swagger-ui-express` (OpenAPI 3.0.3) |
| Despliegue | Vercel (`vercel.json`, `@vercel/functions`) |

### 2.2 Estructura de carpetas

```
Backend/
├── src/
│   ├── main.js                 # Punto de entrada: middlewares globales y montaje de routers
│   ├── config/                 # Entorno, Mongo, Cloudinary, mailer
│   ├── routes/                 # Definición de rutas y cadenas de middlewares
│   ├── middlewares/            # auth, workspace, role, upload, logger y errores
│   ├── controllers/            # Parseo de request/response y armado de respuestas
│   ├── services/               # Reglas de negocio y validaciones
│   ├── repositories/           # Acceso a MongoDB
│   ├── models/                 # Schemas de Mongoose
│   ├── files/                  # Validación, servicio y rutas de archivos
│   ├── docs/                   # OpenAPI: paths, schemas, Swagger UI y validador
│   └── utils/                  # Errores, bcrypt, plantillas de email, páginas HTML, logs
├── .env.example
├── package.json
└── vercel.json
```

### 2.3 Flujo de una request

```
Cliente
  → middlewares globales (logger, CORS, body parsers, conexión Mongo)
  → router (/api/...)
  → authMiddleware (JWT)
  → workspaceMiddleware (workspace + membresía + rol)
  → requireRole / upload
  → controller
  → service (reglas de negocio)
  → repository
  → MongoDB / Cloudinary
  → respuesta JSON
  → (si hay error) errorHandlerMiddleware
```

### 2.4 Despliegue

- En local se llama a `app.listen(PORT)`.
- En Vercel la plataforma importa `app` como handler y **no** se llama a `listen` (se detecta con `process.env.VERCEL`).
- `app.set('trust proxy', 1)` permite obtener la IP real del cliente detrás del proxy de Vercel.
- La conexión a MongoDB se asegura en **cada request** mediante una función idempotente, lo que funciona tanto en local como en serverless.

---

## 3. Puesta en marcha

### 3.1 Requisitos

- Node.js 18+ (recomendado 20+).
- Una base MongoDB (Atlas o local).
- Credenciales de Cloudinary y una cuenta de Gmail con contraseña de aplicación para los correos.

### 3.2 Variables de entorno

Crear un archivo `.env` en `Backend/` tomando como base `.env.example`.

**Obligatorias** (el servidor no arranca si faltan):

| Variable | Uso |
|---|---|
| `MONGO_DB_URI` | Cadena de conexión a MongoDB |
| `MONGO_DB_NAME` | Nombre de la base de datos |
| `JWT_SECRET_KEY` | Secreto para firmar y verificar todos los JWT |

**Recomendadas** (si faltan, se emite un warning y algunas funciones no operan):

| Variable | Uso |
|---|---|
| `PORT` | Puerto local (por defecto `4000`) |
| `GMAIL_USER` | Cuenta remitente de los correos |
| `GMAIL_PASSWORD` | Contraseña de aplicación de Gmail |
| `URL_BACKEND` | URL pública del backend, usada en links de invitación y reactivación |
| `URL_FRONTEND` | URL del frontend, usada en links de verificación, reset e invitación |
| `CLOUDINARY_CLOUD_NAME` | Cloud de Cloudinary |
| `CLOUDINARY_API_KEY` | API key de Cloudinary |
| `CLOUDINARY_API_SECRET` | API secret de Cloudinary (también firma las subidas) |

### 3.3 Scripts

| Comando | Descripción |
|---|---|
| `npm start` | Levanta el servidor con `node ./src/main.js` |
| `npm run dev` | Modo desarrollo con `node --watch` |
| `npm run docs:validate` | Valida la especificación OpenAPI |
| `npm test` | Placeholder (sin tests automatizados) |

### 3.4 Documentación interactiva

| Ruta | Descripción |
|---|---|
| `GET /api-docs` | Swagger UI |
| `GET /api-docs.json` | Especificación OpenAPI 3.0.3 cruda (importable en Postman/Insomnia) |

Swagger se monta **antes** del logger y de la conexión a MongoDB: la documentación sigue disponible aunque la base esté caída y las visitas a la doc no se registran en la colección de logs.

---

## 4. Autenticación y autorización

### 4.1 JWT de sesión

- Se obtiene en `POST /api/auth/login`.
- Se envía en el header: `Authorization: Bearer <token>`.
- Payload: `{ id, name, email, purpose: "auth", token_version }`.
- Expiración: **1 día**.
- `authMiddleware` verifica:
  1. Que el header exista y tenga exactamente el formato `Bearer <token>`.
  2. La firma con `JWT_SECRET_KEY`.
  3. Que `purpose === "auth"` (un token de verificación o reset no sirve como sesión).
  4. Que el usuario exista y esté activo.
  5. Que `token_version` del token coincida con el de la base.
- Al validar, deja `request.user = { id, name, email }`.

### 4.2 Tipos de token

Todos se firman con `JWT_SECRET_KEY` y se distinguen por el claim `purpose`.

| Token | `purpose` | Se emite en | Expira | Se usa en |
|---|---|---|---|---|
| Sesión | `auth` | `POST /api/auth/login` | 1 día | Header `Authorization` |
| Verificación de email | `email_verification` | Registro / reenvío | 7 días | `GET /api/auth/verify-email` |
| Reset de contraseña | `password_reset` | `POST /api/auth/forgot-password` | 1 hora | `POST /api/auth/reset-password` |
| Reactivación de cuenta | `account_reactivation` | `POST /api/auth/reactivate/request` | 1 hora | `GET/POST /api/auth/reactivate...` |
| Invitación a workspace | `workspace_invitation` | `POST .../members/invite` | 7 días | `GET/POST .../members/accept-invite` |

**Tokens de un solo uso:** al cambiar la contraseña, desactivar o reactivar una cuenta se incrementa `token_version`. Cualquier JWT o link emitido con la versión anterior deja de ser válido. Las invitaciones se invalidan al marcarse `invitacion_aceptada = true`.

### 4.3 Matriz de permisos

| Acción | `owner` | `admin` | `user` |
|---|:---:|:---:|:---:|
| Ver workspace, miembros, canales y mensajes | ✅ | ✅ | ✅ |
| Enviar mensajes y adjuntos | ✅ | ✅ | ✅ |
| Editar mensaje propio | ✅ | ✅ | ✅ |
| Eliminar mensaje propio | ✅ | ✅ | ✅ |
| Eliminar mensajes de otros (moderación) | ✅ | ✅ | ❌ |
| Actualizar workspace | ✅ | ✅ | ❌ |
| Eliminar workspace | ✅ | ❌ | ❌ |
| Invitar miembros | ✅ | ✅ | ❌ |
| Cambiar rol / remover miembros | ✅ | ✅ (solo `user`) | ❌ |
| Crear / editar / eliminar canales | ✅ | ✅ | ❌ |

Reglas adicionales:

- Nadie puede modificarse ni eliminarse a sí mismo como miembro.
- El `owner` no puede ser removido ni cambiado de rol.
- Un `admin` no puede gestionar a otro `admin` ni al `owner`; solo el `owner` puede.
- Solo el autor puede **editar** un mensaje (de canal o directo).
- En mensajes directos, solo el **emisor** puede editar o eliminar.

---

## 5. Middlewares

### 5.1 Middlewares globales

Se aplican a **todas** las rutas, en este orden:

| # | Middleware | Función |
|---|---|---|
| 1 | `trust proxy` | Confía en el proxy de Vercel para que `request.ip` sea la IP real |
| 2 | `setupSwagger` | Sirve `/api-docs` y `/api-docs.json` antes que cualquier otra cosa |
| 3 | `requestLoggerMiddleware` | Registra la consulta en MongoDB al finalizar (omite `OPTIONS`) |
| 4 | `cors()` | Habilita CORS para todos los orígenes |
| 5 | `express.json()` | Parsea bodies JSON |
| 6 | `express.urlencoded({ extended: false })` | Parsea formularios HTML de los mails |
| 7 | Conexión MongoDB | Asegura la conexión en cada request (idempotente) |
| 8 | Router correspondiente | `/api/auth`, `/api/users`, `/api/workspaces`, `/api/files` |
| 9 | Handler 404 | Responde `{ ok: false, status: 404, message: "Ruta no encontrada" }` |
| 10 | `errorHandlerMiddleware` | Centraliza y formatea todos los errores |

### 5.2 Middlewares específicos

| Middleware | Archivo | Qué hace |
|---|---|---|
| `authMiddleware` | `middlewares/auth.middleware.js` | Valida el JWT, el propósito, la vigencia de sesión y que el usuario esté activo. Carga `request.user`. |
| `workspaceMiddleware(roles)` | `middlewares/workspace.middleware.js` | Valida que `workspace_id` sea un ObjectId, que el workspace exista, que el usuario tenga membresía activa y con invitación aceptada, y opcionalmente que su rol esté en `roles`. Carga `request.workspace` y `request.membership`. |
| `requireRole(...roles)` | `middlewares/role.middleware.js` | Verifica `request.membership.rol` sin consultar la base (la membresía ya fue cargada). |
| `upload.array("files", n)` | `middlewares/upload.middleware.js` | Multer con almacenamiento temporal, máximo 5 archivos de 25 MB y filtro de MIME/extensión. El contenido real se valida después con `file-type`. |

### 5.3 Cadenas por grupo de rutas

| Grupo | Cadena de middlewares |
|---|---|
| `/api/auth/*` | Solo globales (público) |
| `/api/users/:user_id` | `authMiddleware` + validación de identidad en el controller (`requireSelf`) |
| `/api/workspaces` | `authMiddleware` en todas |
| `GET /api/workspaces/:workspace_id` | `authMiddleware` → `workspaceMiddleware([])` |
| `PUT /api/workspaces/:workspace_id` | `authMiddleware` → `workspaceMiddleware(["owner","admin"])` |
| `DELETE /api/workspaces/:workspace_id` | `authMiddleware` → `workspaceMiddleware(["owner"])` |
| `.../members` (GET) | `authMiddleware` → `workspaceMiddleware([])` |
| `.../members/invite` | `authMiddleware` → `workspaceMiddleware(["owner","admin"])` |
| `.../members/accept-invite` (GET y POST) | Solo globales (público, el token es la credencial) |
| `.../members/:member_id` y `/role` | `authMiddleware` → `workspaceMiddleware(["owner","admin"])` |
| `.../channels/*` | `authMiddleware` → `workspaceMiddleware([])` (se aplican una sola vez al montar el sub-router) |
| Canales: POST/PUT/DELETE | Cadena anterior + `requireRole("owner","admin")` |
| Mensajes de canal: POST | Cadena de canales + `upload.array("files", 5)` |
| `.../direct-messages/*` | `authMiddleware` → `workspaceMiddleware([])` |
| Mensajes directos: POST | Cadena anterior + `upload.array("files", 5)` |
| `/api/files/*` | `authMiddleware` (+ `upload.array("files", 5)` en `/upload`) |

> `workspaceMiddleware([])` significa “cualquier miembro activo que haya aceptado la invitación”, sin restricción de rol.

---

## 6. Convenciones de la API

### 6.1 Formato de respuesta

Todas las respuestas exitosas y de error (salvo las páginas HTML de los mails) usan JSON con esta forma:

```json
{
  "ok": true,
  "status": 200,
  "message": "Descripción legible",
  "data": { }
}
```

```json
{
  "ok": false,
  "status": 400,
  "message": "Descripción del error"
}
```

`data` puede omitirse en respuestas sin contenido (por ejemplo, verificación de email).

### 6.2 Códigos de estado

| Código | Cuándo |
|---|---|
| `200` | Operación exitosa (lectura, actualización, eliminación, login) |
| `201` | Recurso creado (registro, workspace, canal, mensaje, archivos) |
| `400` | Datos inválidos, IDs mal formados, token inválido/expirado, límites excedidos |
| `401` | Falta el header de autorización, token malformado, inválido o sesión expirada |
| `403` | Usuario desactivado, email no verificado, sin membresía, invitación no aceptada o rol insuficiente |
| `404` | Recurso o ruta inexistente |
| `409` | Violación de unicidad (por ejemplo, email duplicado a nivel Mongo) |
| `500` | Error interno (configuración faltante, fallo de servicios externos) |

### 6.3 Validaciones y límites

| Campo | Regla |
|---|---|
| Nombre de usuario | 2 a 50 caracteres, obligatorio |
| Email | Formato válido, máximo 50 caracteres, único |
| Contraseña | Mínimo 8 caracteres, máximo 72 bytes (límite de bcrypt) |
| Nombre de workspace | Obligatorio, máximo 30 caracteres |
| Descripción de workspace | Máximo 255 caracteres |
| Nombre de canal | Obligatorio, máximo 30 caracteres, único por workspace (sin distinguir mayúsculas) |
| Descripción de canal | Máximo 500 caracteres |
| Contenido de mensaje | Máximo 3000 caracteres; debe haber texto o al menos un adjunto |
| Adjuntos por mensaje | Máximo 5 en total (archivos subidos + adjuntos directos) |
| Tamaño por archivo | Máximo 25 MB |
| Roles invitables | `admin` o `user` (el `owner` no se invita) |

### 6.4 Tipos de archivo permitidos

| Categoría | MIME / extensiones |
|---|---|
| Imágenes | `image/jpeg` (.jpg, .jpeg), `image/png` (.png), `image/webp` (.webp), `image/gif` (.gif) |
| Documentos | `application/pdf` (.pdf), `.doc`, `.docx`, `.xls`, `.xlsx`, `text/plain` (.txt), `.zip` |
| Videos | `video/mp4` (.mp4), `video/webm` (.webm), `video/quicktime` (.mov) |

Además de validar MIME y extensión, se verifica el contenido real con `file-type` para evitar archivos disfrazados. Los archivos se guardan en Cloudinary bajo la carpeta `Charly-slack/`.

### 6.5 Manejo de errores

`errorHandlerMiddleware` traduce los errores a respuestas consistentes:

| Origen | Resultado |
|---|---|
| `ServerError` (errores de negocio) | Usa su `status` y `message` |
| `MulterError` | `400` con mensaje específico (tamaño, cantidad o campo inválido) |
| JSON malformado | `400` “El cuerpo de la petición no es un JSON válido” |
| `CastError` de Mongoose | `400` “El identificador enviado es inválido” |
| `ValidationError` de Mongoose | `400` con los mensajes de validación |
| Duplicado (`code 11000`) | `409` “Ya existe un registro con esos datos” |
| Error inesperado | `500` “Error interno del servidor” (se loguea en consola) |

Si el request viene como `application/x-www-form-urlencoded` (formularios de los mails de invitación o reactivación), en lugar de JSON se devuelve una **página HTML** con el error estilizado.

---

## 7. Resumen de rutas

Base: `/api`. Total: **39 endpoints funcionales** + 1 stub 404.

### Auth (`/api/auth`)

| Método | Ruta | Middlewares | Acceso | Finalidad |
|---|---|---|---|---|
| POST | `/register` | Globales | Público | Registrar usuario y enviar verificación |
| POST | `/login` | Globales | Público | Iniciar sesión y obtener JWT |
| GET | `/verify-email` | Globales | Público | Verificar el correo con token |
| POST | `/verify-email/resend` | Globales | Público | Reenviar correo de verificación |
| POST | `/forgot-password` | Globales | Público | Solicitar link de reset |
| POST | `/reset-password` | Globales | Público | Cambiar contraseña con token |
| POST | `/reactivate/request` | Globales | Público | Solicitar reactivación de cuenta |
| GET | `/reactivate/:reactivation_token` | Globales | Público | Mostrar página de confirmación |
| POST | `/reactivate` | Globales | Público | Reactivar la cuenta |

### Usuarios (`/api/users`)

| Método | Ruta | Middlewares | Acceso | Finalidad |
|---|---|---|---|---|
| GET | `/search` | Globales | Público | Stub intencional que responde 404 |
| GET | `/:user_id` | `authMiddleware` | Solo el propio usuario | Obtener perfil propio |
| PUT | `/:user_id` | `authMiddleware` | Solo el propio usuario | Actualizar nombre |
| DELETE | `/:user_id` | `authMiddleware` | Solo el propio usuario | Desactivar cuenta (soft delete) |

### Workspaces (`/api/workspaces`)

| Método | Ruta | Middlewares | Acceso | Finalidad |
|---|---|---|---|---|
| POST | `/` | `authMiddleware` | Autenticado | Crear workspace (owner + canales por defecto) |
| GET | `/` | `authMiddleware` | Autenticado | Listar los workspaces propios |
| GET | `/:workspace_id` | `authMiddleware` + `workspaceMiddleware([])` | Miembro | Obtener un workspace |
| PUT | `/:workspace_id` | `authMiddleware` + `workspaceMiddleware(["owner","admin"])` | owner/admin | Actualizar nombre o descripción |
| DELETE | `/:workspace_id` | `authMiddleware` + `workspaceMiddleware(["owner"])` | owner | Eliminar workspace y todo su contenido |

### Miembros (`/api/workspaces/:workspace_id/members`)

| Método | Ruta | Middlewares | Acceso | Finalidad |
|---|---|---|---|---|
| GET | `/` | `authMiddleware` + `workspaceMiddleware([])` | Miembro | Listar miembros activos |
| POST | `/invite` | `authMiddleware` + `workspaceMiddleware(["owner","admin"])` | owner/admin | Invitar por email |
| GET | `/accept-invite/:invitation_token` | Globales | Público | Mostrar página de confirmación |
| POST | `/accept-invite` | Globales | Público (token) | Aceptar invitación |
| PUT | `/:member_id/role` | `authMiddleware` + `workspaceMiddleware(["owner","admin"])` | owner/admin | Cambiar rol |
| DELETE | `/:member_id` | `authMiddleware` + `workspaceMiddleware(["owner","admin"])` | owner/admin | Remover miembro |

### Canales (`/api/workspaces/:workspace_id/channels`)

| Método | Ruta | Middlewares | Acceso | Finalidad |
|---|---|---|---|---|
| POST | `/` | auth + workspace + `requireRole("owner","admin")` | owner/admin | Crear canal |
| GET | `/` | auth + workspace | Miembro | Listar canales |
| GET | `/search` | auth + workspace | Miembro | Buscar canales por nombre |
| GET | `/:channel_id` | auth + workspace | Miembro | Obtener canal |
| PUT | `/:channel_id` | auth + workspace + `requireRole("owner","admin")` | owner/admin | Actualizar canal |
| DELETE | `/:channel_id` | auth + workspace + `requireRole("owner","admin")` | owner/admin | Eliminar canal y sus mensajes |

### Mensajes de canal (`.../channels/:channel_id/messages`)

| Método | Ruta | Middlewares | Acceso | Finalidad |
|---|---|---|---|---|
| POST | `/` | auth + workspace + `upload.array("files",5)` | Miembro | Enviar mensaje con texto y/o adjuntos |
| GET | `/` | auth + workspace | Miembro | Listar mensajes del canal |
| PUT | `/:message_id` | auth + workspace | Autor | Editar el contenido |
| DELETE | `/:message_id` | auth + workspace | Autor u owner/admin | Eliminar mensaje y adjuntos |

### Mensajes directos (`.../direct-messages`)

| Método | Ruta | Middlewares | Acceso | Finalidad |
|---|---|---|---|---|
| GET | `/:receiver_member_id` | auth + workspace | Miembro | Obtener conversación 1 a 1 |
| POST | `/:receiver_member_id` | auth + workspace + `upload.array("files",5)` | Miembro | Enviar mensaje directo |
| PUT | `/:message_id` | auth + workspace | Emisor | Editar mensaje directo |
| DELETE | `/:message_id` | auth + workspace | Emisor | Eliminar mensaje directo |

### Archivos (`/api/files`)

| Método | Ruta | Middlewares | Acceso | Finalidad |
|---|---|---|---|---|
| POST | `/signature` | `authMiddleware` | Autenticado | Obtener firma para subir directo a Cloudinary |
| POST | `/upload` | `authMiddleware` + `upload.array("files",5)` | Autenticado | Subir archivos pasando por el backend |

---

## 8. Detalle de endpoints

> Convención: `auth` = `authMiddleware`; `workspace([roles])` = `workspaceMiddleware([roles])`. Todos los endpoints incluyen además los middlewares globales descriptos en la sección 5.

### 8.1 Auth

#### `POST /api/auth/register`

- **Middlewares:** globales.
- **Acceso:** público.
- **Body (JSON):**

  | Campo | Tipo | Obligatorio | Regla |
  |---|---|---|---|
  | `username` | string | Sí | 2 a 50 caracteres |
  | `email` | string | Sí | Formato válido, máximo 50, único |
  | `password` | string | Sí | Mínimo 8 caracteres, máximo 72 bytes |

- **Finalidad:** crea el usuario con `email_verificado = false`, hashea la contraseña con bcrypt y envía un correo con un link de verificación al frontend.
- **Respuestas:**
  - `201` “Usuario registrado exitosamente”.
  - `400` datos faltantes o inválidos, email ya registrado.
  - `500` si falla el envío del correo (se elimina el usuario recién creado para no dejar cuentas inutilizables).
- **Nota:** no devuelve token; el usuario debe verificar el correo y luego hacer login.

#### `POST /api/auth/login`

- **Middlewares:** globales.
- **Acceso:** público.
- **Body (JSON):** `email`, `password`.
- **Finalidad:** valida credenciales y devuelve un JWT de sesión.
- **Respuestas:**
  - `200` con `data.auth_token`.
  - `400` datos inválidos o email con formato incorrecto.
  - `401` “Correo o contraseña incorrectos”.
  - `403` cuenta desactivada o email sin verificar.

**Ejemplo de respuesta:**

```json
{
  "ok": true,
  "status": 200,
  "message": "Inicio de sesión exitoso",
  "data": { "auth_token": "eyJhbGciOiJIUzI1NiIs..." }
}
```

#### `GET /api/auth/verify-email`

- **Middlewares:** globales.
- **Acceso:** público (el token es la credencial).
- **Query:** `verification_token` (también se acepta `verify_email_token`).
- **Finalidad:** verifica el JWT de propósito `email_verification` y marca `email_verificado = true`.
- **Respuestas:**
  - `200` “Usuario verificado exitosamente”.
  - `400` token faltante, inválido, expirado o ya verificado.
  - `403` cuenta desactivada.
  - `404` usuario no encontrado.

#### `POST /api/auth/verify-email/resend`

- **Middlewares:** globales.
- **Acceso:** público.
- **Body (JSON):** `email`.
- **Finalidad:** reenvía el correo de verificación a una cuenta existente, activa y no verificada.
- **Respuestas:** `200`; `400` email inválido o ya verificado; `403` cuenta desactivada; `404` usuario no encontrado.

#### `POST /api/auth/forgot-password`

- **Middlewares:** globales.
- **Acceso:** público.
- **Body (JSON):** `email`.
- **Finalidad:** si el correo pertenece a una cuenta activa, envía un link de reset al frontend con un token de 1 hora.
- **Respuestas:** `200` siempre con el mismo mensaje genérico, para no revelar si el email existe; `400` email inválido.
- **Seguridad:** no distingue entre cuenta inexistente, inactiva o válida.

#### `POST /api/auth/reset-password`

- **Middlewares:** globales.
- **Acceso:** público (el token es la credencial).
- **Body (JSON):** `reset_token`, `password`.
- **Finalidad:** valida el token `password_reset`, cambia la contraseña y **incrementa `token_version`** (invalida sesiones y reutilización del link).
- **Respuestas:** `200`; `400` token inválido/expirado/ya usado o contraseña inválida; `403` cuenta desactivada.

#### `POST /api/auth/reactivate/request`

- **Middlewares:** globales.
- **Acceso:** público.
- **Body (JSON):** `email`.
- **Finalidad:** si el correo pertenece a una cuenta **desactivada**, envía un link de reactivación (token de 1 hora) que apunta al backend.
- **Respuestas:** `200` siempre con mensaje genérico; `400` email inválido.

#### `GET /api/auth/reactivate/:reactivation_token`

- **Middlewares:** globales.
- **Acceso:** público.
- **Finalidad:** el link del correo abre esta ruta. **No muta nada**: devuelve una página HTML con un formulario que confirma la reactivación mediante el POST.
- **Respuestas:** `200` HTML.
- **Por qué:** evita que los escáneres de correo (Gmail, Outlook) activen cuentas al abrir links automáticamente.

#### `POST /api/auth/reactivate`

- **Middlewares:** globales.
- **Acceso:** público (el token es la credencial).
- **Body:** `reactivation_token` (también se acepta `token`), ya sea JSON o form-urlencoded.
- **Finalidad:** consume el token `account_reactivation`, activa la cuenta e incrementa `token_version` (link de un solo uso).
- **Respuestas:**
  - `200` JSON “Cuenta reactivada correctamente”.
  - `200` HTML si viene de un formulario (`application/x-www-form-urlencoded`).
  - `400` token inválido, expirado o ya usado.

---

### 8.2 Usuarios

> Todos los endpoints operan **solo sobre el propio usuario**. El controller compara `request.user.id` con `:user_id` y responde `403` si no coinciden.

#### `GET /api/users/search`

- **Middlewares:** globales.
- **Acceso:** público.
- **Finalidad:** stub deliberado. Devuelve `404` para evitar que la ruta caiga en `/:user_id`.
- **Respuesta:** `404` “Ruta no encontrada”.

#### `GET /api/users/:user_id`

- **Middlewares:** `authMiddleware` + validación de identidad en el controller.
- **Finalidad:** devuelve el perfil propio sin datos sensibles (`_id`, `nombre`, `email`, `activo`, `email_verificado`, `fecha_creacion`).
- **Respuestas:** `200`; `400` ID inválido; `403` otro usuario; `404` inexistente o inactivo.

#### `PUT /api/users/:user_id`

- **Middlewares:** `authMiddleware` + validación de identidad.
- **Body (JSON):** `nombre` (también se acepta `username`).
- **Finalidad:** actualiza el nombre del propio usuario.
- **Respuestas:** `200`; `400` nombre faltante o fuera de rango (2 a 50); `403` otro usuario; `404` inexistente.

#### `DELETE /api/users/:user_id`

- **Middlewares:** `authMiddleware` + validación de identidad.
- **Finalidad:** **desactiva** la cuenta (`activo = false`) e incrementa `token_version`, invalidando todas las sesiones y links pendientes. No borra documentos.
- **Respuestas:** `200` con el usuario desactivado; `403` otro usuario; `404` inexistente o ya inactivo.
- **Recuperación:** el usuario puede reactivarla desde `POST /api/auth/reactivate/request`.

---

### 8.3 Workspaces

#### `POST /api/workspaces`

- **Middlewares:** `authMiddleware`.
- **Acceso:** cualquier usuario autenticado.
- **Body (JSON):** `name` (obligatorio, máximo 30), `description` (opcional, máximo 255).
- **Finalidad:** crea el workspace, una membresía `owner` para el creador y dos canales por defecto: `Informal` y `Nuevo-canal`.
- **Respuestas:** `201` con `workspace_created` y `owner_membership`; `400` nombre faltante o demasiado largo.
- **Atomicidad:** si falla la creación de la membresía o de los canales, se revierte todo (canales, membresía y workspace).

#### `GET /api/workspaces`

- **Middlewares:** `authMiddleware`.
- **Finalidad:** lista los workspaces donde el usuario tiene membresía **activa y aceptada**, incluyendo `member_id`, `member_rol` y datos básicos del workspace.
- **Respuesta:** `200` con `data.workspaces`.

#### `GET /api/workspaces/:workspace_id`

- **Middlewares:** `authMiddleware` + `workspaceMiddleware([])`.
- **Acceso:** miembro activo con invitación aceptada.
- **Finalidad:** devuelve el workspace ya validado por el middleware (`request.workspace`).
- **Respuestas:** `200`; `400` ID inválido; `403` sin membresía, membresía inactiva o invitación pendiente; `404` workspace inexistente.

#### `PUT /api/workspaces/:workspace_id`

- **Middlewares:** `authMiddleware` + `workspaceMiddleware(["owner","admin"])`.
- **Body (JSON):** `name` y/o `description` (al menos uno).
- **Finalidad:** actualiza los datos del workspace.
- **Respuestas:** `200`; `400` sin campos o valores inválidos; `403` rol insuficiente.

#### `DELETE /api/workspaces/:workspace_id`

- **Middlewares:** `authMiddleware` + `workspaceMiddleware(["owner"])`.
- **Acceso:** solo `owner`.
- **Finalidad:** elimina el workspace y **en cascada**: mensajes de canal, mensajes directos, canales, membresías y los adjuntos correspondientes en Cloudinary.
- **Respuestas:** `200` con el workspace eliminado; `403` no es owner; `404` inexistente.

---

### 8.4 Miembros

#### `GET /api/workspaces/:workspace_id/members`

- **Middlewares:** `authMiddleware` + `workspaceMiddleware([])`.
- **Finalidad:** lista las membresías **activas** del workspace con datos públicos del usuario (`nombre`, `email`, `fecha_creacion`) y su rol.
- **Respuesta:** `200` con `data.members`.

#### `POST /api/workspaces/:workspace_id/members/invite`

- **Middlewares:** `authMiddleware` + `workspaceMiddleware(["owner","admin"])`.
- **Body (JSON):**

  | Campo | Tipo | Obligatorio | Regla |
  |---|---|---|---|
  | `email` | string | Sí | Formato válido |
  | `role` | string | No | `admin` o `user` (por defecto `user`) |

- **Finalidad:** invita a un usuario registrado, activo y verificado. Crea (o reactiva) una membresía con `invitacion_aceptada = false` y envía un correo con un token de invitación de 7 días.
- **Respuestas:** `201` con `membership` e `invitation_sent`; `400` email/rol inválido, usuario no verificado o membresía ya activa; `404` usuario no encontrado; `500` si falla el correo (se revierte la membresía).
- **Enlace del correo:** apunta a `GET /api/workspaces/:id/members/accept-invite/:token` si `URL_BACKEND` está configurada; si no, al frontend (`/accept-invite`).

#### `GET /api/workspaces/:workspace_id/members/accept-invite/:invitation_token`

- **Middlewares:** globales (público).
- **Finalidad:** el link del correo abre esta ruta. **No acepta la invitación**: devuelve una página HTML con un formulario que confirma mediante el POST.
- **Respuesta:** `200` HTML.

#### `POST /api/workspaces/:workspace_id/members/accept-invite`

- **Middlewares:** globales (público; el token es la credencial).
- **Body:** `invitation_token` (también se acepta `token`), JSON o form-urlencoded.
- **Finalidad:** valida el token `workspace_invitation`, que corresponda al workspace y al usuario, y marca la membresía como aceptada y activa.
- **Respuestas:**
  - `200` JSON “Invitación aceptada correctamente”.
  - `200` HTML si viene de un formulario.
  - `400` token inválido/expirado, workspace inválido o invitación ya aceptada.
  - `403` usuario desactivado.
  - `404` membresía inexistente o inactiva.

#### `PUT /api/workspaces/:workspace_id/members/:member_id/role`

- **Middlewares:** `authMiddleware` + `workspaceMiddleware(["owner","admin"])`.
- **Body (JSON):** `role` (también se acepta `rol`); debe ser `admin` o `user`.
- **Finalidad:** cambia el rol de un miembro.
- **Restricciones:** no se puede modificar el propio rol, ni el del `owner`; un `admin` no puede modificar a otro `admin`.
- **Respuestas:** `200`; `400` rol inválido o ID mal formado; `403` por las restricciones anteriores; `404` miembro ajeno o inactivo.

#### `DELETE /api/workspaces/:workspace_id/members/:member_id`

- **Middlewares:** `authMiddleware` + `workspaceMiddleware(["owner","admin"])`.
- **Finalidad:** remueve a un miembro mediante **soft delete** (`activo = false`).
- **Restricciones:** no se puede remover a uno mismo, al `owner`; un `admin` no puede remover a otro `admin`.
- **Respuestas:** `200`; `400` ID inválido; `403` por restricciones; `404` miembro ajeno o inactivo.

---

### 8.5 Canales

> Montados en `/api/workspaces/:workspace_id/channels`. `authMiddleware` y `workspaceMiddleware([])` se aplican **una sola vez** al montar el sub-router, por lo que toda la sección exige membresía activa y aceptada.

#### `POST /api/workspaces/:workspace_id/channels`

- **Middlewares:** auth + workspace + `requireRole("owner","admin")`.
- **Body (JSON):** `name` (obligatorio, máximo 30), `description` (opcional, máximo 500).
- **Finalidad:** crea un canal en el workspace.
- **Respuestas:** `201`; `400` nombre inválido o duplicado (comparación sin distinguir mayúsculas); `403` rol insuficiente.

#### `GET /api/workspaces/:workspace_id/channels`

- **Middlewares:** auth + workspace.
- **Finalidad:** lista todos los canales del workspace con `name`, `description`, `fecha_creacion` y `fk_id_espacio_trabajo`.
- **Respuesta:** `200` con `data.channels`.

#### `GET /api/workspaces/:workspace_id/channels/search`

- **Middlewares:** auth + workspace.
- **Query:** `term` (también se acepta `q`).
- **Finalidad:** busca canales por nombre dentro del workspace, sin distinguir mayúsculas, con un máximo de **5 resultados**.
- **Respuestas:** `200` con `data.channels`; `400` si falta el término.

#### `GET /api/workspaces/:workspace_id/channels/:channel_id`

- **Middlewares:** auth + workspace.
- **Finalidad:** obtiene un canal verificando que pertenezca al workspace.
- **Respuestas:** `200`; `400` ID inválido; `404` inexistente o de otro workspace.

#### `PUT /api/workspaces/:workspace_id/channels/:channel_id`

- **Middlewares:** auth + workspace + `requireRole("owner","admin")`.
- **Body (JSON):** `name` y/o `description` (al menos uno).
- **Finalidad:** actualiza el canal; si cambia el nombre, verifica que no exista otro igual en el workspace.
- **Respuestas:** `200`; `400` sin campos, valores inválidos o nombre duplicado; `403` rol insuficiente; `404` canal inexistente.

#### `DELETE /api/workspaces/:workspace_id/channels/:channel_id`

- **Middlewares:** auth + workspace + `requireRole("owner","admin")`.
- **Finalidad:** elimina el canal, todos sus mensajes y los adjuntos asociados en Cloudinary.
- **Respuestas:** `200`; `403` rol insuficiente; `404` canal inexistente.

---

### 8.6 Mensajes de canal

> Rutas: `/api/workspaces/:workspace_id/channels/:channel_id/messages`. Heredan auth + workspace del sub-router de canales.

#### `POST /api/workspaces/:workspace_id/channels/:channel_id/messages`

- **Middlewares:** auth + workspace + `upload.array("files", 5)`.
- **Acceso:** cualquier miembro.
- **Content-Type:** `multipart/form-data` si se envían archivos; `application/json` si solo hay texto o adjuntos ya subidos.
- **Campos:**

  | Campo | Tipo | Obligatorio | Descripción |
  |---|---|---|---|
  | `files` | archivo(s) | No | Hasta 5 archivos de 25 MB |
  | `contenido` / `content` | string | No* | Texto del mensaje (máximo 3000) |
  | `attachments` | array | No | Metadatos de archivos subidos directo a Cloudinary |

  \* Debe haber texto o al menos un adjunto.

- **Finalidad:** valida el canal, sube los archivos a Cloudinary (o valida los adjuntos directos), valida el contenido y crea el mensaje.
- **Respuestas:** `201` con `data.message`; `400` sin contenido ni archivos, texto demasiado largo, más de 5 adjuntos, tipo de archivo no permitido o adjunto inválido; `404` canal inexistente.
- **Rollback:** si falla cualquier paso, se borran los archivos ya subidos y los temporales.

#### `GET /api/workspaces/:workspace_id/channels/:channel_id/messages`

- **Middlewares:** auth + workspace.
- **Finalidad:** lista los mensajes del canal ordenados por fecha, con autor y adjuntos populados.
- **Respuestas:** `200` con `data.messages`; `404` canal inexistente.

#### `PUT /api/workspaces/:workspace_id/channels/:channel_id/messages/:message_id`

- **Middlewares:** auth + workspace.
- **Body (JSON):** `contenido` (también se acepta `content`).
- **Finalidad:** edita el texto de un mensaje.
- **Restricción:** **solo el autor** puede editarlo.
- **Respuestas:** `200`; `400` contenido vacío o demasiado largo; `403` no es autor; `404` mensaje o canal inexistente.

#### `DELETE /api/workspaces/:workspace_id/channels/:channel_id/messages/:message_id`

- **Middlewares:** auth + workspace.
- **Finalidad:** elimina el mensaje y sus adjuntos de Cloudinary.
- **Restricción:** puede hacerlo el **autor** o un miembro con rol `owner`/`admin` (moderación).
- **Respuestas:** `200`; `403` sin permisos; `404` mensaje o canal inexistente.

---

### 8.7 Mensajes directos

> Rutas: `/api/workspaces/:workspace_id/direct-messages`. Heredan auth + workspace. Los mensajes se identifican por el **member_id** de cada participante dentro del workspace, no por user_id.

#### `GET /api/workspaces/:workspace_id/direct-messages/:receiver_member_id`

- **Middlewares:** auth + workspace.
- **Finalidad:** devuelve la conversación completa (ambas direcciones) entre el miembro autenticado y el receptor, ordenada por fecha.
- **Validaciones:** el receptor debe pertenecer al workspace y haber aceptado la invitación; se permite leer aunque esté inactivo.
- **Respuestas:** `200` con `data.messages`; `400` ID inválido, receptor ajeno o con invitación pendiente; `404` receptor inexistente.

#### `POST /api/workspaces/:workspace_id/direct-messages/:receiver_member_id`

- **Middlewares:** auth + workspace + `upload.array("files", 5)`.
- **Content-Type:** `multipart/form-data` o `application/json`.
- **Campos:** iguales a los mensajes de canal (`files`, `contenido`/`content`, `attachments`).
- **Finalidad:** envía un mensaje directo al receptor.
- **Validaciones:** receptor en el workspace, **activo** y con invitación aceptada; contenido o adjuntos; máximo 5 archivos.
- **Respuestas:** `201`; `400` receptor inactivo/pendiente, contenido vacío, límites o adjuntos inválidos; `404` receptor inexistente.

#### `PUT /api/workspaces/:workspace_id/direct-messages/:message_id`

- **Middlewares:** auth + workspace.
- **Body (JSON):** `contenido` / `content`.
- **Finalidad:** edita el texto de un mensaje directo.
- **Restricción:** **solo el emisor**. El receptor no puede editarlo.
- **Respuestas:** `200`; `400` contenido inválido; `403` no es emisor; `404` mensaje inexistente o de otro workspace.

#### `DELETE /api/workspaces/:workspace_id/direct-messages/:message_id`

- **Middlewares:** auth + workspace.
- **Finalidad:** elimina el mensaje directo y sus adjuntos.
- **Restricción:** **solo el emisor**.
- **Respuestas:** `200`; `403` no es emisor; `404` mensaje inexistente o de otro workspace.

---

### 8.8 Archivos

#### `POST /api/files/signature`

- **Middlewares:** `authMiddleware`.
- **Body (JSON):** `file_type` (MIME, obligatorio), `file_name` (opcional, para validar extensión).
- **Finalidad:** genera una firma para que el navegador suba el archivo **directo a Cloudinary**, evitando el límite de payload de las funciones serverless de Vercel.
- **Respuesta:** `200` con:

  ```json
  {
    "ok": true,
    "status": 200,
    "message": "Firma de subida generada correctamente",
    "data": {
      "public_id": "Charly-slack/<user_id>/<uuid>",
      "timestamp": 1730000000,
      "signature": "...",
      "api_key": "...",
      "cloud_name": "...",
      "resource_type": "image | video | raw",
      "upload_url": "https://api.cloudinary.com/v1_1/<cloud>/<resource_type>/upload"
    }
  }
  ```

- **Seguridad:** el `public_id` se arma en el backend bajo la carpeta del usuario, de modo que luego se pueda verificar que el adjunto pertenece a quien lo envía. Los adjuntos directos se validan contra la API de Cloudinary (existencia, tamaño, URL, tipo real) al enviar el mensaje.
- **Respuestas:** `200`; `400` tipo faltante o no permitido; `500` Cloudinary sin configurar.

#### `POST /api/files/upload`

- **Middlewares:** `authMiddleware` + `upload.array("files", 5)`.
- **Content-Type:** `multipart/form-data`, campo `files`.
- **Finalidad:** sube archivos pasando por el backend (flujo de compatibilidad). Valida tipo y contenido real con `file-type` y los sube a Cloudinary.
- **Respuestas:** `201` con `data.files` (url, name, type, format, size, publicId, resourceType); `400` sin archivos, tipo no permitido, contenido que no coincide o límites excedidos; `500` Cloudinary sin configurar.
- **Rollback:** si un archivo falla, se eliminan de Cloudinary los que sí se habían subido.

---

### 8.9 Rutas no implementadas

| Ruta | Respuesta | Motivo |
|---|---|---|
| `GET /api/users` | `404` | Listado global eliminado por privacidad |
| `GET /api/users/search` | `404` | Búsqueda global eliminada; stub para que no la capture `/:user_id` |
| Cualquier otra ruta | `404` | Handler global de rutas no encontradas |

---

### 8.10 Flujos de ejemplo

#### Registro, verificación y login

```http
POST /api/auth/register
Content-Type: application/json

{ "username": "cary", "email": "cary@example.com", "password": "secreto123" }
```

1. El usuario recibe un correo con un link al frontend.
2. El frontend llama:

```http
GET /api/auth/verify-email?verification_token=<token>
```

3. Luego inicia sesión:

```http
POST /api/auth/login
Content-Type: application/json

{ "email": "cary@example.com", "password": "secreto123" }
```

4. Usa el token en las rutas protegidas:

```http
GET /api/workspaces
Authorization: Bearer <auth_token>
```

#### Invitación y aceptación

```http
POST /api/workspaces/<workspace_id>/members/invite
Authorization: Bearer <auth_token>
Content-Type: application/json

{ "email": "otro@example.com", "role": "user" }
```

El invitado recibe un correo. El link abre `GET .../accept-invite/:token` (página HTML) y el formulario ejecuta:

```http
POST /api/workspaces/<workspace_id>/members/accept-invite
Content-Type: application/x-www-form-urlencoded

invitation_token=<token>
```

#### Mensaje con adjunto (subida directa)

1. Pedir la firma:

```http
POST /api/files/signature
Authorization: Bearer <auth_token>
Content-Type: application/json

{ "file_type": "image/png", "file_name": "captura.png" }
```

2. El navegador sube el archivo a `upload_url` con `public_id`, `timestamp`, `api_key` y `signature`.
3. Enviar el mensaje con los metadatos del adjunto:

```http
POST /api/workspaces/<workspace_id>/channels/<channel_id>/messages
Authorization: Bearer <auth_token>
Content-Type: application/json

{
  "contenido": "Miren esta captura",
  "attachments": [
    {
      "url": "https://res.cloudinary.com/<cloud>/image/upload/...",
      "name": "captura.png",
      "type": "image/png",
      "publicId": "Charly-slack/<user_id>/<uuid>",
      "resourceType": "image"
    }
  ]
}
```

#### Recuperación de contraseña

1. `POST /api/auth/forgot-password` con `{ "email": "..." }`.
2. El correo lleva al frontend con `reset_token`.
3. `POST /api/auth/reset-password` con `{ "reset_token": "...", "password": "nuevaClave123" }`.
4. Todas las sesiones anteriores quedan invalidadas por el cambio de `token_version`.

#### Reactivación de cuenta

1. `POST /api/auth/reactivate/request` con `{ "email": "..." }`.
2. El correo abre `GET /api/auth/reactivate/:token` (página HTML).
3. El formulario ejecuta `POST /api/auth/reactivate` con `reactivation_token`.
4. La cuenta vuelve a estar activa y el link queda inutilizado.

---

## 9. Modelo de datos

### Colecciones

| Colección | Modelo | Campos principales |
|---|---|---|
| `Usuario` | `user.model.js` | `nombre` (2-50), `email` (único, 50), `password` (hash, `select: false`), `fecha_creacion`, `activo`, `email_verificado`, `token_version`, `password_changed_at` |
| `EspaciosTrabajo` | `workspace.model.js` | `nombre` (máx. 30), `description` (máx. 255), `fecha_creacion` |
| `Miembro` | `member.model.js` | `fk_id_usuario`, `fk_id_espacio_trabajo`, `rol` (`user`/`admin`/`owner`), `fecha_creacion`, `activo`, `invitacion_aceptada` |
| `Canal` | `channel.model.js` | `name` (máx. 30), `description` (máx. 500), `fecha_creacion`, `fk_id_espacio_trabajo` |
| `MensajeCanal` | `messageChannel.model.js` | `contenido` (máx. 3000), `fecha_creacion`, `fk_id_canal`, `fk_id_miembro`, `attachments[]` |
| `MensajeDirecto` | `directMessage.model.js` | `fk_id_emisor`, `fk_id_receptor`, `contenido` (máx. 3000), `fecha_creacion`, `attachments[]` |
| `RegistroConsulta` | `requestLog.model.js` | `ip`, `url`, `endpoint`, `metodo`, `status`, `tiempo_ejecucion_ms`, `timestamp`, `user_id` |

### Relaciones

```
Usuario 1 ─── N Miembro N ─── 1 EspacioTrabajo
EspacioTrabajo 1 ─── N Canal 1 ─── N MensajeCanal N ─── 1 Miembro
Miembro 1 ─── N MensajeDirecto (emisor / receptor)
MensajeCanal / MensajeDirecto 1 ─── N Attachment (embebido)
```

### Adjuntos

`attachmentSchema` es un subdocumento embebido (no una colección independiente):

| Campo | Descripción |
|---|---|
| `url` | URL segura de Cloudinary |
| `name` | Nombre original del archivo |
| `type` | MIME |
| `format` | Formato detectado |
| `size` | Tamaño en bytes |
| `publicId` | Identificador en Cloudinary (para borrar) |
| `resourceType` | `image`, `video` o `raw` |

### Índices relevantes

- `Usuario.email` único; índice por `activo`.
- `Miembro`: único por (`fk_id_usuario`, `fk_id_espacio_trabajo`); índice por (`fk_id_espacio_trabajo`, `activo`).
- `Canal`: único por (`fk_id_espacio_trabajo`, `name`) con collation case-insensitive.
- `MensajeCanal`: índice por (`fk_id_canal`, `fecha_creacion`).
- `MensajeDirecto`: índices por emisor/receptor y fecha en ambos sentidos.
- `RegistroConsulta`: TTL de 30 días sobre `timestamp`; índice por (`user_id`, `timestamp`).

---

## 10. Observabilidad

`requestLoggerMiddleware` registra cada consulta (excepto `OPTIONS`) en la colección `RegistroConsulta` al finalizar la respuesta:

| Campo | Detalle |
|---|---|
| `ip` | IP del cliente (real gracias a `trust proxy`) |
| `url` | Ruta + query con credenciales enmascaradas |
| `endpoint` | Ruta sin query, con IDs reales |
| `metodo` | Método HTTP |
| `status` | Código de respuesta |
| `tiempo_ejecucion_ms` | Duración |
| `timestamp` | Momento de recepción |
| `user_id` | ID del usuario si `authMiddleware` validó la sesión; si no, `null` |

**Privacidad:** no se guardan bodies, headers ni cookies. Se enmascaran tokens, emails, contraseñas y API keys tanto en el path como en el query string (`[REDACTADO]`). En Vercel se usa `waitUntil` para completar el insert sin demorar la respuesta. Los registros expiran a los 30 días.

---

## 11. Decisiones de diseño y notas

1. **Páginas HTML para links de correo.** Los endpoints `GET` de invitación y reactivación no mutan estado: muestran un formulario que confirma con `POST`. Esto evita que los escáneres de correo acepten invitaciones o reactiven cuentas automáticamente.
2. **Tokens con propósito.** Un JWT de verificación o reset no puede usarse como sesión, porque `authMiddleware` exige `purpose === "auth"`.
3. **`token_version` como revocación.** Cambiar contraseña, desactivar o reactivar invalida sesiones y links previos sin necesidad de una lista negra de tokens.
4. **Respuestas genéricas en recuperación.** `forgot-password` y `reactivate/request` responden siempre igual para no filtrar qué correos están registrados.
5. **Soft delete.** Usuarios y membresías se desactivan (`activo = false`) en lugar de borrarse, preservando integridad referencial e historial.
6. **Borrado en cascada controlado.** Eliminar un workspace borra canales, mensajes, membresías y adjuntos de Cloudinary; eliminar un canal borra sus mensajes y adjuntos.
7. **Subida directa a Cloudinary.** La firma permite sortear el límite de tamaño de las funciones serverless. El backend valida luego el recurso real (existencia, tamaño, URL y tipo con `file-type`) antes de aceptarlo en un mensaje.
8. **Validación de contenido de archivos.** No alcanza con el MIME y la extensión: se verifica la firma binaria real para bloquear archivos disfrazados.
9. **Conexión idempotente a Mongo.** Permite el mismo código en local y en Vercel, donde cada invocación puede ser un proceso distinto.
10. **CORS abierto.** `cors()` sin restricciones facilita el desarrollo y el despliegue del frontend; en producción convendría limitarlo a orígenes conocidos.
11. **Sin tests automatizados.** `npm test` es un placeholder; la validación se apoya en `npm run docs:validate` y pruebas manuales/Swagger.
12. **Documentación viva.** La especificación OpenAPI (`src/docs/`) se mantiene junto al código y se puede importar en Postman o Insomnia desde `/api-docs.json`.
