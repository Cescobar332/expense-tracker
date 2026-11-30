import { Controller, Get, INestApplication, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { buildCorsOptions } from './../src/config/cors.config';

@Controller()
class PingController {
  @Get('ping')
  ping() {
    return 'ok';
  }
}

@Module({ controllers: [PingController] })
class PingModule {}

const PROD = 'https://finance-app-gray-eta.vercel.app';

async function createApp(frontendUrl: string, isProduction: boolean) {
  const moduleRef = await Test.createTestingModule({
    imports: [PingModule],
  }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  app.enableCors(buildCorsOptions(frontendUrl, isProduction));
  await app.init();
  return app;
}

async function allowed(
  frontendUrl: string,
  isProduction: boolean,
  origin: string,
) {
  const app = await createApp(frontendUrl, isProduction);
  try {
    const res = await request(app.getHttpServer())
      .options('/ping')
      .set('Origin', origin)
      .set('Access-Control-Request-Method', 'POST');
    return res.headers['access-control-allow-origin'] === origin;
  } finally {
    await app.close();
  }
}

describe('CORS (e2e)', () => {
  it.each([
    ['la web de producción', PROD, true, PROD],
    ['FRONTEND_URL con barra final', 'https://mi.app/', true, 'https://mi.app'],
    ['localhost en desarrollo', PROD, false, 'http://localhost:3000'],
    ['producción si FRONTEND_URL es inválida', 'no-es-url', true, PROD],
  ])('permite %s', async (_name, frontendUrl, isProduction, origin) => {
    expect(await allowed(frontendUrl, isProduction, origin)).toBe(true);
  });

  it.each([
    ['un sitio desconocido', 'https://otro.example'],
    ['un dominio que empieza igual', `${PROD}.malo.example`],
    ['http en vez de https', PROD.replace('https', 'http')],
    ['localhost en producción', 'http://localhost:3000'],
    ['el origen "null"', 'null'],
  ])('rechaza %s', async (_name, origin) => {
    expect(await allowed(PROD, true, origin)).toBe(false);
  });

  it('responde a peticiones sin origen (Render, curl)', async () => {
    const app = await createApp(PROD, true);
    await request(app.getHttpServer()).get('/ping').expect(200);
    await app.close();
  });
});
