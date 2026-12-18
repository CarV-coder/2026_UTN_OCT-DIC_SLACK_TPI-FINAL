import swaggerParser from '@apidevtools/swagger-parser';
import swaggerDocument from './openapi.js';

const { validate } = swaggerParser;

/*
Valida la especificación OpenAPI contra el estándar 3.0.3.
Uso: node src/docs/validate.js   o   npm run docs:validate
*/

(async () => {
  try {
    const api = await validate(swaggerDocument);
    console.log('✅ Especificación OpenAPI válida');
    console.log(`   Operaciones: ${Object.values(api.paths || {}).flatMap(Object.values).length}`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Especificación OpenAPI inválida:');
    console.error(error.message);
    process.exit(1);
  }
})();
