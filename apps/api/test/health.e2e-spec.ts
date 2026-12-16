import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createTestApp } from './test-app.js';

describe('GET /health', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('reports api and database ok', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body).toEqual({ status: 'ok', db: 'ok' });
  });

  it('allows CORS only for origins listed in CORS_ORIGINS', async () => {
    const preflight = (origin: string) =>
      request(app.getHttpServer())
        .options('/auth/login')
        .set('Origin', origin)
        .set('Access-Control-Request-Method', 'POST');
    const allowed = await preflight('http://localhost:8081');
    expect(allowed.headers['access-control-allow-origin']).toBe(
      'http://localhost:8081',
    );
    const other = await preflight('https://evil.example');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('production mode', () => {
  it('docs_hidden_in_production', async () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const prodApp = await createTestApp();
    try {
      await request(prodApp.getHttpServer()).get('/docs-json').expect(404);
      await request(prodApp.getHttpServer()).get('/health').expect(200);
    } finally {
      process.env.NODE_ENV = previous;
      await prodApp.close();
    }
  });
});
