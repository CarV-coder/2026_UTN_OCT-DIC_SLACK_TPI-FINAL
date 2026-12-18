import connectMongoDB from "./config/mongo.config.js"
import express from "express"
import errorHandlerMiddleware from "./middlewares/error.middleware.js"
import requestLoggerMiddleware from "./middlewares/requestLogger.middleware.js"
import auth_router from "./routes/auth.router.js"
import user_router from "./routes/user.router.js"
import workspace_router from "./routes/workspace.router.js"
import cors from "cors"
import ENVIRONMENT from "./config/environment.config.js"
import file_router from "./files/file.routes.js"
import { setupSwagger } from "./docs/swagger.js"

const PORT = ENVIRONMENT.PORT
const app = express()

//Vercel esta detras de un proxy: asi request.ip devuelve la IP del cliente.
app.set('trust proxy', 1)

/*
Swagger UI y especificación OpenAPI.
Se monta ANTES del logger y de la conexión a Mongo para que la documentación
siga disponible aunque la base de datos esté caída, y para no ensuciar la
colección de request logs con visitas a la doc.
*/
setupSwagger(app)

/*
El logger va primero para registrar tambien las consultas que fallan en
cors o al parsear el body.
*/
app.use(requestLoggerMiddleware)

app.use(cors())
app.use(express.json())
// Los formularios HTML de los mails (invitaciones, reactivacion) envian urlencoded.
app.use(express.urlencoded({ extended: false }))

/*
Aseguramos la conexion a MongoDB en cada request.
connectMongoDB() es idempotente (reutiliza la conexion ya abierta),
asi funciona tanto en local como en serverless (Vercel).
*/
app.use(async (request, response, next) => {
    try {
        await connectMongoDB()
        next()
    } catch (error) {
        next(error)
    }
})

app.use('/api/auth', auth_router)
app.use('/api/users', user_router)
app.use('/api/workspaces', workspace_router)
app.use("/api/files", file_router)

// 404 en JSON para rutas que no existen
app.use((request, response) => {
    return response.status(404).send({
        ok: false,
        status: 404,
        message: 'Ruta no encontrada'
    })
})

app.use(errorHandlerMiddleware)

/*
En Vercel no hay que llamar a listen(): la plataforma importa la app
y la ejecuta como handler. En local si levantamos el servidor.
*/
if (!process.env.VERCEL) {
    app.listen(
        PORT,
        () => {
            console.log(
                `El servidor se esta escuchando correctamente en http://localhost:${PORT}`
            )
        }
    )
}

export default app
