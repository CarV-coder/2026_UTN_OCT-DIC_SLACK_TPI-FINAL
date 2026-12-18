# Nexia

**Plataforma de comunicación colaborativa inspirada en Slack/Discord.**
Trabajo Integrador Final — Programación Web (UTN).

Nexia permite que un equipo se organice en **espacios de trabajo**, converse en **canales por tema**, intercambie **mensajes directos** y comparta **archivos**, con autenticación por correo, roles y administración de miembros.

---

## Índice

1. [Descripción](#1-descripción)
2. [Demo](#2-demo)
3. [Funcionalidades](#3-funcionalidades)
4. [Tecnologías](#4-tecnologías)
5. [Arquitectura](#5-arquitectura)
6. [Estructura del repositorio](#6-estructura-del-repositorio)
7. [Requisitos previos](#7-requisitos-previos)
8. [Variables de entorno](#8-variables-de-entorno)
9. [Cómo correr el proyecto](#9-cómo-correr-el-proyecto)
10. [Rutas del frontend](#10-rutas-del-frontend)
11. [Endpoints de la API](#11-endpoints-de-la-api)
12. [Comandos para probar la aplicación](#12-comandos-para-probar-la-aplicación)
13. [Flujo de prueba recomendado](#13-flujo-de-prueba-recomendado)
14. [Despliegue](#14-despliegue)
15. [Solución de problemas](#15-solución-de-problemas)
16. [Decisiones de diseño](#16-decisiones-de-diseño)
17. [Autor y licencia](#17-autor-y-licencia)

---

## 1. Descripción

Nexia es una aplicación web full stack compuesta por dos proyectos independientes dentro del mismo repositorio:

| Proyecto | Rol |
|---|---|
| `Frontend/` | SPA en React que consume la API REST. |
| `Backend/` | API REST en Node.js + Express + MongoDB. |

El usuario se registra, verifica su correo, inicia sesión y accede a sus espacios de trabajo. Dentro de cada espacio puede:

- Crear **canales** temáticos y conversar en ellos.
- Enviar **mensajes directos** a otros miembros.
- Adjuntar **imágenes, documentos y videos** (máx. 5 archivos de 25 MB por mensaje).
- Invitar personas por email y administrar sus **roles** (`owner`, `admin`, `user`).
- Editar y eliminar sus mensajes; los administradores pueden moderar los del canal.

El frontend está pensado como una interfaz responsive: en escritorio muestra un rail de espacios, la barra lateral de canales, la conversación y el panel de miembros; en móvil esos paneles se convierten en cajones laterales.

> Este documento describe **la solución completa**. El detalle profundo del backend está en [`Backend/README.md`](../Backend/README.md).

---

## 2. Demo

| Servicio | URL |
|---|---|
| Frontend (Vercel) | https://2026-utn-oct-dic-slack-tpi-final.vercel.app |
| Backend (Vercel) | https://2026utnoct-dicslacktpi-final.vercel.app |
| Swagger UI | https://2026utnoct-dicslacktpi-final.vercel.app/api-docs |
| OpenAPI JSON | https://2026utnoct-dicslacktpi-final.vercel.app/api-docs.json |

Repositorio: https://github.com/CarV-coder/2026_UTN_OCT-DIC_SLACK_TPI-FINAL

---

## 3. Funcionalidades

### Cuentas y sesión

- Registro con nombre, email y contraseña.
- Verificación de email mediante link con token.
- Reenvío del correo de verificación.
- Login con JWT (expira en 1 día).
- Recuperación de contraseña por email.
- Desactivación y reactivación de cuenta (soft delete).
- Cierre de sesión y detección automática de sesión expirada.

### Espacios de trabajo

- Crear, listar, editar y eliminar workspaces.
- Al crear un workspace se genera automáticamente la membresía `owner` y dos canales por defecto (`Informal` y `Nuevo-canal`).
- Eliminación en cascada de canales, mensajes, membresías y adjuntos.

### Miembros y roles

- Invitación por email con token de 7 días.
- Aceptación de invitación desde el backend (página HTML) o desde el frontend (`/accept-invite`).
- Listado de miembros activos.
- Cambio de rol y remoción de miembros.
- Permisos diferenciados: `owner`, `admin`, `user`.

### Canales y mensajes

- Crear, listar, buscar, editar y eliminar canales.
- Enviar mensajes de texto y/o con adjuntos.
- Editar y eliminar mensajes propios.
- Moderación: `owner`/`admin` pueden eliminar mensajes ajenos.

### Mensajes directos

- Conversación 1 a 1 entre miembros del mismo workspace.
- Adjuntos con las mismas reglas que los canales.
- Solo el emisor puede editar o eliminar su mensaje directo.

### Archivos

- Subida directa a Cloudinary con firma generada por el backend.
- Validación de MIME, extensión y contenido real del archivo.
- Alternativa de subida pasando por el backend (`POST /api/files/upload`).

### Experiencia de uso

- Interfaz responsive con tema espacial/neón.
- Loader de marca, modales de confirmación y alertas.
- `ErrorBoundary` global y por workspace.
- Actualización manual de listados (no hay WebSockets: los mensajes se refrescan con `GET`).

---

## 4. Tecnologías

### Frontend

| Tecnología | Uso |
|---|---|
| **React 19** | Biblioteca de UI basada en componentes. |
| **React Router 8** | Ruteo SPA y rutas anidadas con providers. |
| **Vite 8** | Servidor de desarrollo, bundler y build de producción. |
| **React Icons** | Iconografía (Font Awesome 6). |
| **CSS puro** | Estilos por componente y variables globales. |
| **Vitest 5** | Tests unitarios y de componentes. |
| **Testing Library** | Render y consultas accesibles en tests. |
| **jsdom** | Entorno DOM para los tests. |
| **ESLint 10** | Lint de JavaScript/JSX y reglas de hooks. |

### Backend

| Tecnología | Uso |
|---|---|
| **Node.js (ES Modules)** | Runtime del servidor. |
| **Express 5** | Framework HTTP y ruteo. |
| **MongoDB + Mongoose 9** | Base de datos y modelado. |
| **JWT (`jsonwebtoken`)** | Autenticación stateless. |
| **bcrypt** | Hash de contraseñas. |
| **Nodemailer** | Correos transaccionales (Gmail). |
| **Cloudinary** | Almacenamiento de archivos. |
| **Multer + file-type** | Carga y validación real de archivos. |
| **Swagger (OpenAPI 3.0.3)** | Documentación interactiva de la API. |
| **Vercel** | Despliegue serverless. |

---

## 5. Arquitectura

```
┌─────────────────────────────┐
│  Navegador (React SPA)      │
│  React Router + Contexts    │
│  localStorage: auth_token   │
└──────────────┬──────────────┘
               │ HTTPS / JSON / multipart
               ▼
┌─────────────────────────────┐
│  API REST (Express 5)       │
│  CORS · Logger · JWT        │
│  Routers → Controllers      │
│  → Services → Repositories  │
└───────┬─────────────┬───────┘
        │             │
        ▼             ▼
┌──────────────┐  ┌───────────────┐
│  MongoDB     │  │  Cloudinary   │
│  (Mongoose)  │  │  (adjuntos)   │
└──────────────┘  └───────────────┘
        │
        ▼
┌──────────────┐
│  Gmail SMTP  │  (verificación, reset, invitaciones)
└──────────────┘
```

**Flujo de una request autenticada:**

```
Componente → hook → service → apiClient
  → fetch(`${VITE_APP_URL_BACKEND}/api/...`)
  → authMiddleware (JWT)
  → workspaceMiddleware (membresía + rol)
  → controller → service → repository
  → MongoDB / Cloudinary
  → respuesta JSON { ok, status, message, data }
```

**Manejo de sesión en el frontend:**

- El JWT se guarda en `localStorage` bajo `auth_token`.
- `apiClient` agrega `Authorization: Bearer <token>` a cada request autenticada.
- Si el token venció o la API responde `401`, se dispara el evento `auth:unauthorized`, se limpia la sesión y se redirige a `/login`.
- `AuthMiddleware` protege las rutas privadas y valida el token de forma síncrona antes de montar la pantalla.

---

## 6. Estructura del repositorio

```
Nexia/
├── Backend/
│   ├── src/
│   │   ├── main.js              # Punto de entrada de Express
│   │   ├── config/              # Entorno, Mongo, Cloudinary, mailer
│   │   ├── routes/              # Rutas + anotaciones OpenAPI
│   │   ├── middlewares/         # auth, workspace, role, upload, logger, errores
│   │   ├── controllers/         # Parseo request/response
│   │   ├── services/            # Reglas de negocio
│   │   ├── repositories/        # Acceso a MongoDB
│   │   ├── models/              # Schemas Mongoose
│   │   ├── files/               # Validación, servicio y rutas de archivos
│   │   ├── docs/                # Swagger + colección Postman
│   │   └── utils/               # Errores, bcrypt, emails, logs
│   ├── .env.example
│   ├── package.json
│   └── vercel.json
│
├── Frontend/
│   ├── src/
│   │   ├── main.jsx             # Bootstrap de React + BrowserRouter
│   │   ├── App.jsx              # Definición de rutas
│   │   ├── screens/             # Landing, Login, Register, Home, Workspace…
│   │   ├── components/          # UI reutilizable (modales, sidebar, mensajes…)
│   │   ├── contexts/            # Workspace, Channel y modales
│   │   ├── hooks/               # useRequest, useWorkspace, useChannels…
│   │   ├── services/            # Clientes de la API (auth, workspace, mensajes…)
│   │   ├── middlewares/         # AuthMiddleware
│   │   ├── utils/               # Token JWT, avatares
│   │   └── test/                # Setup de Vitest
│   ├── public/
│   ├── .env                     # VITE_APP_URL_BACKEND
│   ├── vite.config.js
│   └── vercel.json              # Rewrite SPA
│
├── LICENSE
└── README.md
```

### Capas del frontend

| Capa | Responsabilidad |
|---|---|
| `screens/` | Pantallas completas asociadas a una ruta. |
| `components/` | Piezas de UI reutilizables y autocontenidas (JSX + CSS). |
| `contexts/` | Estado compartido del workspace (datos, canales, miembros, acciones). |
| `hooks/` | Lógica reutilizable: peticiones, formularios, menús, refresh. |
| `services/` | Funciones que llaman a la API y devuelven JSON. |
| `utils/` | Token JWT, perfil local, avatares. |
| `middlewares/` | Protección de rutas privadas. |

---

## 7. Requisitos previos

| Herramienta | Versión |
|---|---|
| **Node.js** | `^20.19.0` o `>=22.12.0` (requisito de Vite 8). Recomendado: última LTS. |
| **npm** | Incluido con Node. |
| **MongoDB** | Atlas o instancia local. |
| **Cuenta de Gmail** | Con contraseña de aplicación para enviar correos. |
| **Cloudinary** | Cloud name, API key y API secret. |
| **Git** | Para clonar el repositorio. |

> Para probar solo el frontend contra el backend desplegado **no necesitás** MongoDB, Gmail ni Cloudinary: alcanza con Node y el `.env` apuntando a la API de producción.

---

## 8. Variables de entorno

### 8.1 Frontend — `Frontend/.env`

```env
VITE_APP_URL_BACKEND='https://2026utnoct-dicslacktpi-final.vercel.app'
```

| Variable | Obligatoria | Descripción |
|---|---|---|
| `VITE_APP_URL_BACKEND` | Sí | URL base del backend, **sin** `/api` y sin barra final. |

Ejemplos:

```env
# Backend local
VITE_APP_URL_BACKEND='http://localhost:4000'

# Backend desplegado
VITE_APP_URL_BACKEND='https://2026utnoct-dicslacktpi-final.vercel.app'
```

> Vite solo expone variables con prefijo `VITE_`. Si cambiás el `.env`, **reiniciá** `npm run dev`.
>
> Si falta esta variable, el cliente lanza: `Falta configurar VITE_APP_URL_BACKEND en el frontend`.

### 8.2 Backend — `Backend/.env`

Copiar `Backend/.env.example` y completar:

```env
MONGO_DB_URI = 'mongodb+srv://...'
MONGO_DB_NAME = 'nexia'
PORT = '4000'

JWT_SECRET_KEY = 'una-clave-larga-y-secreta'

GMAIL_USER = 'tu-cuenta@gmail.com'
GMAIL_PASSWORD = 'abcd efgh ijkl mnop'

URL_BACKEND = 'http://localhost:4000'
URL_FRONTEND = 'http://localhost:5173'

CLOUDINARY_CLOUD_NAME = 'mi-cloud'
CLOUDINARY_API_KEY = '1234567890'
CLOUDINARY_API_SECRET = 'secreto'
```

**Obligatorias** (el servidor no arranca sin ellas): `MONGO_DB_URI`, `MONGO_DB_NAME`, `JWT_SECRET_KEY`.

**Recomendadas** (si faltan se emite un warning y algunas funciones no operan): `GMAIL_USER`, `GMAIL_PASSWORD`, `URL_BACKEND`, `URL_FRONTEND`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

---

## 9. Cómo correr el proyecto

### 9.1 Clonar el repositorio

```powershell
git clone https://github.com/CarV-coder/2026_UTN_OCT-DIC_SLACK_TPI-FINAL.git
cd 2026_UTN_OCT-DIC_SLACK_TPI-FINAL
```

### 9.2 Levantar el backend (opción local)

```powershell
cd Backend
npm install
# Crear .env a partir de .env.example y completar las variables
npm run dev
```

Salida esperada:

```
El servidor se esta escuchando correctamente en http://localhost:4000
```

| Comando | Descripción |
|---|---|
| `npm run dev` | Desarrollo con `node --watch` (reinicio automático). |
| `npm start` | Ejecución normal con `node ./src/main.js`. |
| `npm test` | Placeholder: el backend no tiene tests automatizados. |

Verificar que responde:

```powershell
curl.exe http://localhost:4000/api-docs.json
```

### 9.3 Levantar el frontend

En **otra terminal**:

```powershell
cd Frontend
npm install
# Crear/editar .env con VITE_APP_URL_BACKEND
npm run dev
```

Vite mostrará la URL local, por defecto:

```
http://localhost:5173
```

### 9.4 Usar el frontend contra el backend desplegado

No hace falta levantar el backend. Con `Frontend/.env` apuntando a la URL de producción:

```env
VITE_APP_URL_BACKEND='https://2026utnoct-dicslacktpi-final.vercel.app'
```

```powershell
cd Frontend
npm install
npm run dev
```

### 9.5 Build de producción

```powershell
cd Frontend
npm run build      # genera dist/
npm run preview    # sirve dist/ localmente (por defecto http://localhost:4173)
```

> `Frontend/vercel.json` reescribe todas las rutas a `/`, necesario para que React Router funcione al recargar una URL profunda.

---

## 10. Rutas del frontend

| Ruta | Pantalla | Acceso |
|---|---|---|
| `/` | Landing pública | Público |
| `/login` | Inicio de sesión | Público |
| `/register` | Registro | Público |
| `/verify-email?verification_token=...` | Verificación de email | Público |
| `/reset-password?reset_token=...` | Restablecer contraseña | Público |
| `/accept-invite?workspace_id=...&invitation_token=...` | Aceptar invitación | Público |
| `/home` | Mis espacios de trabajo | Autenticado |
| `/workspaces/new` | Crear workspace (asistente) | Autenticado |
| `/workspace/:workspace_id` | Workspace (bienvenida) | Miembro |
| `/workspace/:workspace_id/:channel_id` | Canal | Miembro |
| `/workspace/:workspace_id/dm/:member_id` | Mensaje directo | Miembro |
| `*` | Redirección a `/` | — |

Las rutas privadas están envueltas por `AuthMiddleware`; sin token válido redirigen a `/login` guardando la ruta de origen.

---

## 11. Endpoints de la API

**Base:** `${VITE_APP_URL_BACKEND}` (ej. `http://localhost:4000`).
**Prefijo:** `/api`.
**Autenticación:** header `Authorization: Bearer <auth_token>`.

La columna **FE** indica si el frontend consume ese endpoint (`✔`) o si es exclusivo del backend (`—`).

### 11.1 Formato de respuesta

Éxito:

```json
{
  "ok": true,
  "status": 200,
  "message": "Descripción legible",
  "data": {}
}
```

Error:

```json
{
  "ok": false,
  "status": 400,
  "message": "Descripción del error"
}
```

### 11.2 Autenticación — `/api/auth`

| Método | Endpoint | Acceso | Descripción | FE |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Público | Registra usuario y envía verificación. | ✔ |
| `POST` | `/api/auth/login` | Público | Devuelve `data.auth_token`. | ✔ |
| `GET` | `/api/auth/verify-email?verification_token=...` | Público | Verifica el email. | ✔ |
| `POST` | `/api/auth/verify-email/resend` | Público | Reenvía el correo de verificación. | ✔ |
| `POST` | `/api/auth/forgot-password` | Público | Envía link de reset (respuesta genérica). | ✔ |
| `POST` | `/api/auth/reset-password` | Público | Cambia la contraseña con `reset_token`. | ✔ |
| `POST` | `/api/auth/reactivate/request` | Público | Solicita reactivación de cuenta. | ✔ |
| `GET` | `/api/auth/reactivate/:reactivation_token` | Público | Página HTML de confirmación. | — |
| `POST` | `/api/auth/reactivate` | Público | Reactiva la cuenta (token de un uso). | — |

### 11.3 Usuarios — `/api/users`

| Método | Endpoint | Acceso | Descripción | FE |
|---|---|---|---|---|
| `GET` | `/api/users/search` | Público | Stub intencional: responde `404`. | — |
| `GET` | `/api/users/:user_id` | Autenticado (solo el propio) | Perfil propio. | ✔ |
| `PUT` | `/api/users/:user_id` | Autenticado (solo el propio) | Actualiza el nombre. | ✔ |
| `DELETE` | `/api/users/:user_id` | Autenticado (solo el propio) | Desactiva la cuenta (soft delete). | ✔ |

### 11.4 Workspaces — `/api/workspaces`

| Método | Endpoint | Acceso | Descripción | FE |
|---|---|---|---|---|
| `POST` | `/api/workspaces` | Autenticado | Crea workspace + owner + canales por defecto. | ✔ |
| `GET` | `/api/workspaces` | Autenticado | Lista los workspaces propios. | ✔ |
| `GET` | `/api/workspaces/:workspace_id` | Miembro | Obtiene un workspace. | ✔ |
| `PUT` | `/api/workspaces/:workspace_id` | `owner` / `admin` | Actualiza nombre o descripción. | ✔ |
| `DELETE` | `/api/workspaces/:workspace_id` | `owner` | Elimina en cascada. | ✔ |

### 11.5 Miembros — `/api/workspaces/:workspace_id/members`

| Método | Endpoint | Acceso | Descripción | FE |
|---|---|---|---|---|
| `GET` | `/members` | Miembro | Lista miembros activos. | ✔ |
| `POST` | `/members/invite` | `owner` / `admin` | Invita por email (`role`: `admin` o `user`). | ✔ |
| `GET` | `/members/accept-invite/:invitation_token` | Público | Página HTML de confirmación. | — |
| `POST` | `/members/accept-invite` | Público (token) | Acepta la invitación. | ✔ |
| `PUT` | `/members/:member_id/role` | `owner` / `admin` | Cambia el rol. | ✔ |
| `DELETE` | `/members/:member_id` | `owner` / `admin` | Remueve al miembro (soft delete). | ✔ |

### 11.6 Canales — `/api/workspaces/:workspace_id/channels`

| Método | Endpoint | Acceso | Descripción | FE |
|---|---|---|---|---|
| `POST` | `/channels` | `owner` / `admin` | Crea un canal. | ✔ |
| `GET` | `/channels` | Miembro | Lista canales. | ✔ |
| `GET` | `/channels/search?term=...` | Miembro | Busca por nombre (máx. 5). | ✔ |
| `GET` | `/channels/:channel_id` | Miembro | Obtiene un canal. | ✔ |
| `PUT` | `/channels/:channel_id` | `owner` / `admin` | Actualiza el canal. | ✔ |
| `DELETE` | `/channels/:channel_id` | `owner` / `admin` | Elimina el canal y sus mensajes. | ✔ |

### 11.7 Mensajes de canal — `/api/workspaces/:workspace_id/channels/:channel_id/messages`

| Método | Endpoint | Acceso | Descripción | FE |
|---|---|---|---|---|
| `POST` | `/messages` | Miembro | Envía texto y/o adjuntos. | ✔ |
| `GET` | `/messages` | Miembro | Lista los mensajes del canal. | ✔ |
| `PUT` | `/messages/:message_id` | Autor | Edita el contenido. | ✔ |
| `DELETE` | `/messages/:message_id` | Autor o `owner`/`admin` | Elimina mensaje y adjuntos. | ✔ |

### 11.8 Mensajes directos — `/api/workspaces/:workspace_id/direct-messages`

| Método | Endpoint | Acceso | Descripción | FE |
|---|---|---|---|---|
| `GET` | `/:receiver_member_id` | Miembro | Conversación 1 a 1. | ✔ |
| `POST` | `/:receiver_member_id` | Miembro | Envía mensaje directo. | ✔ |
| `PUT` | `/:message_id` | Emisor | Edita el mensaje. | ✔ |
| `DELETE` | `/:message_id` | Emisor | Elimina el mensaje. | ✔ |

### 11.9 Archivos — `/api/files`

| Método | Endpoint | Acceso | Descripción | FE |
|---|---|---|---|---|
| `POST` | `/api/files/signature` | Autenticado | Firma para subir directo a Cloudinary. | ✔ |
| `POST` | `/api/files/upload` | Autenticado | Sube archivos pasando por el backend. | — |

**Total:** 39 endpoints funcionales + 1 stub (`GET /api/users/search`).

### 11.10 Reglas y límites útiles

| Campo | Regla |
|---|---|
| Nombre de usuario | 2 a 50 caracteres |
| Email | Formato válido, máx. 50, único |
| Contraseña | Mín. 8 caracteres, máx. 72 bytes |
| Workspace | Nombre obligatorio (máx. 30), descripción máx. 255 |
| Canal | Nombre obligatorio (máx. 30), único por workspace |
| Mensaje | Máx. 3000 caracteres; debe tener texto o adjunto |
| Adjuntos | Máx. 5 por mensaje, 25 MB por archivo |
| Formatos | Imágenes (jpg, png, webp, gif), documentos (pdf, doc, docx, xls, xlsx, txt, zip), videos (mp4, webm, mov) |

### 11.11 Códigos de estado

| Código | Significado |
|---|---|
| `200` | Operación exitosa. |
| `201` | Recurso creado. |
| `400` | Datos inválidos, IDs mal formados, token inválido/expirado. |
| `401` | Sin autenticación, token inválido o sesión expirada. |
| `403` | Sin permisos, email no verificado o cuenta desactivada. |
| `404` | Recurso o ruta inexistente. |
| `409` | Conflicto de unicidad (email o nombre duplicado). |
| `500` | Error interno o servicio externo no configurado. |

---

## 12. Comandos para probar la aplicación

### 12.1 Tests automatizados del frontend

```powershell
cd Frontend

npm test             # ejecuta toda la suite una vez (vitest run)
npm run test:watch   # modo interactivo
```

Correr un archivo puntual:

```powershell
npx vitest run src/services/apiClient.test.js
npx vitest run src/utils/authToken.test.js
npx vitest run src/hooks/useRequest.test.jsx
```

La suite actual incluye 11 archivos:

```
src/components/Avatar/Avatar.test.jsx
src/components/ConfirmModal/ConfirmModal.test.jsx
src/components/ErrorBoundary/ErrorBoundary.test.jsx
src/components/Form/PasswordField.test.jsx
src/components/MessageThread/MessageThread.test.jsx
src/components/SpaceBackground/SpaceBackground.test.jsx
src/hooks/useRequest.test.jsx
src/screens/CreateWorkspaceScreen/parseEmails.test.js
src/services/apiClient.test.js
src/utils/authToken.test.js
src/utils/avatar.test.js
```

Configuración: `vite.config.js` → entorno `jsdom`, globals activos y setup en `src/test/setup.js`.

### 12.2 Lint y build

```powershell
cd Frontend

npm run lint     # ESLint sobre todo el proyecto
npm run build    # build de producción en dist/
npm run preview  # sirve el build
```

### 12.3 Swagger UI

Con el backend corriendo (o contra producción):

| Recurso | URL local |
|---|---|
| Swagger UI | http://localhost:4000/api-docs |
| OpenAPI JSON | http://localhost:4000/api-docs.json |

Desde Swagger se pueden ejecutar los endpoints con **Try it out**. Para las rutas protegidas:

1. Ejecutar `POST /api/auth/login`.
2. Copiar `data.auth_token`.
3. Usar el botón **Authorize** y pegar el token.
4. Probar cualquier endpoint protegido.

### 12.4 Postman

La colección está en:

```
Backend/src/docs/Nexia API.postman_collection.json
```

Importarla en Postman y configurar una variable de entorno con la URL base. También se puede importar directamente `GET /api-docs.json` como especificación OpenAPI.

### 12.5 Pruebas manuales con PowerShell

**Login y obtención del token:**

```powershell
$login = Invoke-RestMethod -Method Post `
  -Uri "http://localhost:4000/api/auth/login" `
  -ContentType "application/json" `
  -Body '{"email":"cary@example.com","password":"secreto123"}'

$token = $login.data.auth_token
$token
```

**Listar workspaces:**

```powershell
Invoke-RestMethod -Method Get `
  -Uri "http://localhost:4000/api/workspaces" `
  -Headers @{ Authorization = "Bearer $token" }
```

**Crear un workspace:**

```powershell
Invoke-RestMethod -Method Post `
  -Uri "http://localhost:4000/api/workspaces" `
  -Headers @{ Authorization = "Bearer $token" } `
  -ContentType "application/json" `
  -Body '{"name":"Equipo UTN","description":"Trabajo final"}'
```

**Enviar un mensaje a un canal:**

```powershell
$workspace_id = "<workspace_id>"
$channel_id   = "<channel_id>"

Invoke-RestMethod -Method Post `
  -Uri "http://localhost:4000/api/workspaces/$workspace_id/channels/$channel_id/messages" `
  -Headers @{ Authorization = "Bearer $token" } `
  -ContentType "application/json" `
  -Body '{"contenido":"Hola equipo"}'
```

**Con `curl.exe` (Windows):**

```powershell
curl.exe -X POST http://localhost:4000/api/auth/login `
  -H "Content-Type: application/json" `
  -d "{\"email\":\"cary@example.com\",\"password\":\"secreto123\"}"

curl.exe http://localhost:4000/api/workspaces `
  -H "Authorization: Bearer $token"
```

**Verificar email manualmente (sin abrir el correo):**

```powershell
Invoke-RestMethod -Method Get `
  -Uri "http://localhost:4000/api/auth/verify-email?verification_token=<token>"
```

> Si no querés configurar Gmail en local, podés registrar el usuario y luego marcar `email_verificado = true` directamente en MongoDB para poder iniciar sesión. En producción el flujo normal es por correo.

### 12.6 Checklist rápido de humo

| # | Acción | Resultado esperado |
|---|---|---|
| 1 | Abrir `/` | Se ve la landing con botones “Crear cuenta” e “Iniciar sesión”. |
| 2 | Registrarse | `201` y llega el correo de verificación (o se puede verificar manualmente). |
| 3 | Verificar email | Redirección a `/login`. |
| 4 | Iniciar sesión | Redirección a `/home` con el nombre del usuario. |
| 5 | Crear workspace | Aparece en “Mis espacios” con los canales por defecto. |
| 6 | Entrar al workspace | Se ven sidebar, canal y panel de miembros. |
| 7 | Crear canal | El canal aparece en la lista. |
| 8 | Enviar mensaje | El mensaje se muestra en el hilo. |
| 9 | Editar/eliminar mensaje | Solo el autor ve las acciones; se refleja en la UI. |
| 10 | Enviar mensaje directo | Se abre la conversación 1 a 1. |
| 11 | Adjuntar archivo | Se sube a Cloudinary y se muestra el adjunto. |
| 12 | Invitar miembro | El invitado recibe el correo y puede aceptar. |
| 13 | Cerrar sesión | Vuelve a `/` y las rutas privadas redirigen a `/login`. |

---

## 13. Flujo de prueba recomendado

### 13.1 Registro y verificación

1. Ir a `/register` y crear una cuenta.
2. Revisar el correo y abrir el link de verificación (o usar el token manualmente).
3. Iniciar sesión en `/login`.

### 13.2 Workspace y canales

1. En `/home`, crear un workspace.
2. Entrar al workspace y verificar los canales `Informal` y `Nuevo-canal`.
3. Crear un canal nuevo (requiere rol `owner` o `admin`).
4. Buscar canales desde el panel lateral.

### 13.3 Mensajería

1. Enviar un mensaje de texto.
2. Enviar un mensaje con adjunto (imagen, PDF o video).
3. Editar el mensaje propio.
4. Eliminar el mensaje propio.
5. Con otro usuario `admin`, eliminar un mensaje ajeno para probar moderación.

### 13.4 Invitaciones y roles

1. Invitar a otro usuario registrado y verificado desde el panel de miembros.
2. Aceptar la invitación desde el correo o desde `/accept-invite?workspace_id=...&invitation_token=...`.
3. Cambiar el rol de `user` a `admin` (solo `owner`).
4. Intentar cambiar el rol del `owner` o de otro `admin` y verificar el `403`.

### 13.5 Cuenta

1. Editar el nombre desde el menú de usuario.
2. Cerrar sesión y volver a entrar: el nombre actualizado se mantiene.
3. Desactivar la cuenta y probar la reactivación desde `/login` → “Reactivar cuenta”.

---

## 14. Despliegue

### 14.1 Frontend en Vercel

1. Importar el repositorio en Vercel.
2. **Root Directory:** `Frontend`.
3. **Framework Preset:** Vite.
4. **Build Command:** `npm run build`.
5. **Output Directory:** `dist`.
6. Variable de entorno: `VITE_APP_URL_BACKEND` con la URL del backend.
7. `vercel.json` ya incluye el rewrite SPA:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/" }]
}
```

### 14.2 Backend en Vercel

1. **Root Directory:** `Backend`.
2. `vercel.json` ya configura `src/main.js` como función serverless.
3. Cargar todas las variables de entorno del backend en el panel de Vercel.
4. `URL_FRONTEND` debe apuntar a la URL pública del frontend para que los links de los correos funcionen.

> En Vercel el backend no llama a `app.listen()`; la plataforma importa `app` como handler. En local sí se levanta el servidor en `PORT`.

---

## 15. Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| `Falta configurar VITE_APP_URL_BACKEND` | No existe `.env` o falta la variable. | Crear `Frontend/.env` y reiniciar `npm run dev`. |
| Error de CORS | Backend caído o URL incorrecta. | Verificar que el backend responda en la URL configurada. |
| `401 Tu sesión expiró` | JWT vencido o `token_version` cambió. | Volver a iniciar sesión. |
| `403` al iniciar sesión | Email no verificado o cuenta desactivada. | Verificar el correo o reactivar la cuenta. |
| `403` dentro del workspace | Invitación pendiente, membresía inactiva o rol insuficiente. | Aceptar la invitación o pedir un rol mayor. |
| No llegan los correos | Gmail mal configurado. | Usar contraseña de aplicación y revisar `GMAIL_USER` / `GMAIL_PASSWORD`. |
| No se pueden subir archivos | Cloudinary sin configurar o tipo/tamaño inválido. | Revisar credenciales y respetar límites (5 archivos, 25 MB). |
| `500` al arrancar el backend | Faltan variables obligatorias. | Completar `MONGO_DB_URI`, `MONGO_DB_NAME` y `JWT_SECRET_KEY`. |
| Recargar una ruta profunda da 404 en Vercel | Falta el rewrite SPA. | Verificar `Frontend/vercel.json`. |
| El nombre cambió pero se sigue viendo el anterior | El JWT conserva el nombre del login. | El Home refresca el perfil desde el backend; recargar o volver a entrar. |

---

## 16. Decisiones de diseño

1. **JWT con propósito.** Los tokens de verificación, reset, reactivación e invitación no sirven como sesión: `authMiddleware` exige `purpose === "auth"`.
2. **`token_version` como revocación.** Cambiar contraseña, desactivar o reactivar invalida sesiones y links previos sin listas negras.
3. **Soft delete.** Usuarios y membresías se desactivan (`activo = false`) para preservar integridad e historial.
4. **Subida directa a Cloudinary.** El backend firma la subida para evitar el límite de payload de las funciones serverless y luego valida el recurso real.
5. **Validación real de archivos.** Se verifica MIME, extensión y firma binaria con `file-type`.
6. **Páginas HTML para links de correo.** Los `GET` de invitación y reactivación no mutan estado; muestran un formulario que confirma con `POST`, evitando que los escáneres de correo actúen automáticamente.
7. **Respuestas genéricas.** `forgot-password` y `reactivate/request` no revelan si un email está registrado.
8. **Sin tiempo real.** No hay WebSockets ni SSE; los mensajes se actualizan con `GET` y acciones manuales de refresh.
9. **Estado del workspace por capas.** Los contextos separan datos, canales, miembros, sesión y acciones para evitar re-renders innecesarios.
10. **Errores aislados.** `ErrorBoundary` global y uno por workspace: si un espacio falla, los demás siguen funcionando.

---

## 17. Autor y licencia

- **Autor:** Carlos Vargas / [CarV-coder](https://github.com/CarV-coder)
- **Materia:** Programación Web — UTN
- **Licencia:** MIT (ver [`LICENSE`](../LICENSE))

---

<p align="center">
  Hecho para el Trabajo Integrador Final de Programación Web (UTN) · 2026
</p>
