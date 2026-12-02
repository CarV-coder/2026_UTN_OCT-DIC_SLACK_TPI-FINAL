import mongoose from "mongoose";

import ENVIRONMENT from "./environment.config.js";

let connectionPromise = null;

async function connectMongoDB() {

    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    if (!connectionPromise) {
        connectionPromise = mongoose.connect(
            ENVIRONMENT.MONGO_DB_URI,
            {
                // dbName por separado: concatenar el nombre al URI rompe
                // si el URI ya trae query params (?retryWrites=true, etc.)
                dbName: ENVIRONMENT.MONGO_DB_NAME,
                serverSelectionTimeoutMS: 10000
            }

        ).catch(error => {
            connectionPromise = null;
            throw error;
        });
    }
    await connectionPromise;

    return mongoose.connection;
}

export default connectMongoDB;
