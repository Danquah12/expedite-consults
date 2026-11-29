import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  app.setGlobalPrefix('api/v1', {
    exclude: ['webhooks/cloudflare'],
  });
  app.enableCors({
    origin: process.env.WEB_ADMIN_URL || '*',
    credentials: true,
  });

  const port = Number(process.env.API_PORT || 4000);
  await app.listen(port);
  console.log(`[VibeLoop API] Listening on http://localhost:${port}/api/v1`);
}

bootstrap();
