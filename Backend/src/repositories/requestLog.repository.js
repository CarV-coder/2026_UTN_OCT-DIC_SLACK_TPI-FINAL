import connectMongoDB from '../config/mongo.config.js'
import RequestLog from '../models/requestLog.model.js'

class RequestLogRepository {

    async create(log_data) {
        /*
        El logger puede ejecutarse aunque la consulta haya fallado antes del
        middleware general de conexion (por ejemplo, con un JSON malformado).
        connectMongoDB es idempotente, asi que reutiliza la conexion abierta.
        */
        await connectMongoDB()
        return await RequestLog.create(log_data)
    }

}

//El RequestLogRepository es un singleton, solo tiene una instancia
const requestLog_repository = new RequestLogRepository()

export default requestLog_repository
