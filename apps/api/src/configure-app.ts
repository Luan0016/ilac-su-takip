import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';

/** Shared by main.ts and the e2e tests so both run the same middleware. */
export function configureApp(app: INestApplication) {
  app.use(helmet());
  // Native apps send no Origin; only the browser build (e.g. http://localhost:8081) needs CORS.
  const origins = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  if (origins.length > 0) app.enableCors({ origin: origins });
  app.useGlobalPipes(new StandardSchemaValidationPipe({ transform: true }));
  if (process.env.NODE_ENV === 'production') return; // API docs only outside production
  const config = new DocumentBuilder()
    .setTitle('İlaç ve Su Takip API')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup(
    'docs',
    app,
    () => SwaggerModule.createDocument(app, config),
    { jsonDocumentUrl: 'docs-json' },
  );
}
