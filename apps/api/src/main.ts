import 'reflect-metadata';
import { config as loadDotenv } from 'dotenv';
import { resolve } from 'path';
import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { loadEnv } from './config/env';

// In dev, load the monorepo-root .env (production injects env via the platform).
if (process.env.NODE_ENV !== 'production') {
  loadDotenv({ path: resolve(process.cwd(), '../../.env') });
}

async function bootstrap() {
  const env = loadEnv();
  // rawBody enables raw payload access for the Razorpay webhook signature check.
  const app = await NestFactory.create(AppModule, { bufferLogs: false, rawBody: true });

  app.setGlobalPrefix('api/v1');
  app.enableCors({
    origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.enableShutdownHooks();

  await app.listen(env.API_PORT);
  Logger.log(`Vouch API listening on :${env.API_PORT} (${env.NODE_ENV})`, 'Bootstrap');
}

void bootstrap();
