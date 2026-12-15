import dotenv from 'dotenv'

/* 
Carga en process.env las variables de entorno definidas en el archivo .env
*/
dotenv.config()

const ENVIRONMENT = {
    MONGO_DB_URI: process.env.MONGO_DB_URI,
    MONGO_DB_NAME: process.env.MONGO_DB_NAME,
    JWT_SECRET_KEY: process.env.JWT_SECRET_KEY,
    GMAIL_USER: process.env.GMAIL_USER,
    GMAIL_PASSWORD: process.env.GMAIL_PASSWORD,
    URL_BACKEND: process.env.URL_BACKEND,
    PORT: process.env.PORT || 4000,
    URL_FRONTEND: process.env.URL_FRONTEND,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET
}

/*
Falla rapido al arrancar si falta una variable imprescindible.
Sin esto, la API arranca "bien" y despues devuelve 500 en runtime
(por ejemplo jwt.sign con un secreto undefined).
*/
const REQUIRED_VARIABLES = ['MONGO_DB_URI', 'MONGO_DB_NAME', 'JWT_SECRET_KEY']
const missing_variables = REQUIRED_VARIABLES.filter(
    (variable_name) => !ENVIRONMENT[variable_name]
)

if (missing_variables.length > 0) {
    throw new Error(
        `Faltan variables de entorno obligatorias: ${missing_variables.join(', ')}. Revisa tu archivo .env`
    )
}

/*
Estas no impiden arrancar, pero si faltan algunas funciones (mail, links) no van a andar.
*/
const RECOMMENDED_VARIABLES = [
    'GMAIL_USER',
    'GMAIL_PASSWORD',
    'URL_BACKEND',
    'URL_FRONTEND',
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET'
]
const missing_recommended = RECOMMENDED_VARIABLES.filter(
    (variable_name) => !ENVIRONMENT[variable_name]
)

if (missing_recommended.length > 0) {
    console.warn(
        `[Config] Variables de entorno recomendadas no definidas: ${missing_recommended.join(', ')}`
    )
}

export default ENVIRONMENT
