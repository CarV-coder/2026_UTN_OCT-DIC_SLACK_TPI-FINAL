import connectMongoDB from "./config/mongo.config.js"
import express from "express"
import errorHandlerMiddleware from "./middlewares/error.middleware.js"
import auth_router from "./routes/auth.router.js"
import user_router from "./routes/user.router.js"
import workspace_router from "./routes/workspace.router.js"
import cors from "cors"
import ENVIRONMENT from "./config/environment.config.js"

const PORT = ENVIRONMENT.PORT
const app = express()

app.use(cors())
app.use(express.json())

app.use('/api/auth', auth_router)
app.use('/api/users', user_router)
app.use('/api/workspaces', workspace_router)
app.use(errorHandlerMiddleware)

// Conectar a MongoDB una sola vez antes de levantar el servidor
await connectMongoDB()
app.listen(
    PORT,
    () => {
        console.log(
            `El servidor se esta escuchando correctamente en http://localhost:${PORT}`
        )
    }
)

export default app
