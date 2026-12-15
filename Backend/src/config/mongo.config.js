import mongoose from "mongoose";

import ENVIRONMENT from "./environment.config.js";

const globalCache = globalThis.__mongooseCache || (
    globalThis.__mongooseCache = { conn: null, promise: null }
);

async function connectMongoDB() {
    if (mongoose.connection.readyState === 1) {
        globalCache.conn = mongoose.connection;
        return globalCache.conn;
    }

    if (!globalCache.promise) {
        globalCache.promise = mongoose.connect(
            ENVIRONMENT.MONGO_DB_URI,
            {
                // dbName por separado: concatenar el nombre al URI rompe
                // si el URI ya trae query params (?retryWrites=true, etc.)
                dbName: ENVIRONMENT.MONGO_DB_NAME,
                serverSelectionTimeoutMS: 10000,
                maxPoolSize: 10,
                bufferCommands: false
            }
        ).then((instance) => {
            globalCache.conn = instance.connection;
            return globalCache.conn;
        }).catch((error) => {
            globalCache.promise = null;
            throw error;
        });
    }

    return await globalCache.promise;
}

export default connectMongoDB;
