import { INestApplication } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder, OpenAPIObject } from '@nestjs/swagger';
import { Request, Response } from 'express';

export interface SwaggerOptions {
  title: string;
  description: string;
  version?: string;
  tag?: string;
  docsPath?: string;
  jsonPath?: string;
}

export function setupSwagger(app: INestApplication, options: SwaggerOptions): OpenAPIObject {
  const docsPath = options.docsPath || 'docs';
  const jsonPath = options.jsonPath || 'openapi.json';

  const builder = new DocumentBuilder()
    .setTitle(options.title)
    .setDescription(options.description)
    .setVersion(options.version || '1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT Authorization',
        description: 'Enter your JWT access token',
        in: 'header',
      },
      'bearer'
    )
    .addApiKey(
      {
        type: 'apiKey',
        name: 'X-API-Key',
        in: 'header',
        description: 'Enter your APIGuard API Key (e.g. ag_live_...)',
      },
      'api-key'
    );

  if (options.tag) {
    builder.addTag(options.tag);
  }

  const config = builder.build();
  const document = SwaggerModule.createDocument(app, config);

  // Setup Swagger UI
  SwaggerModule.setup(docsPath, app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      filter: true,
      tryItOutEnabled: true,
    },
    customSiteTitle: `${options.title} - Swagger UI`,
  });

  // Serve raw openapi.json
  const httpAdapter = app.getHttpAdapter();
  httpAdapter.get(`/${jsonPath}`, (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(document);
  });

  return document;
}
