import swaggerUi from 'swagger-ui-express';
import swaggerDocument from './openapi.js';

/*
Configuración de Swagger UI.
- /api-docs      -> interfaz visual
- /api-docs.json -> especificación OpenAPI cruda (importable en Postman / Insomnia)
*/

const swaggerOptions = {
  explorer: true,
  filter: true,
  docExpansion: 'none',
  persistAuthorization: true,
  displayRequestDuration: true,
  defaultModelsExpandDepth: 2,
  defaultModelExpandDepth: 2,
  displayOperationId: true,
  tryItOutEnabled: true,
  requestSnippets: {
    enabled: true
  },
  layout: 'StandaloneLayout',
  theme: {
    fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
  },
  syntaxHighlight: {
    activated: true,
    theme: 'monokai'
  },
  urls: [
    { url: '/api-docs.json', name: 'OpenAPI 3.0.3 (especificación actual)' }
  ]
};

export function setupSwagger(app) {
  // Especificación cruda (JSON)
  app.get('/api-docs.json', (_, response) => {
    response.setHeader('Content-Type', 'application/json');
    response.send(swaggerDocument);
  });

  // Swagger UI
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, swaggerOptions));
}
