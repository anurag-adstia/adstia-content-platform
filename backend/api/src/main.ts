import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { ENV } from './config/config.module';
import type { Env } from './config/env';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  app.enableShutdownHooks();

  const openApi = new DocumentBuilder()
    .setTitle('Adstia platform API')
    .setDescription('AI generation, publishing workflow and integrations.')
    .setVersion('0.0.0')
    .build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, openApi), {
    jsonDocumentUrl: 'docs/openapi.json',
  });

  const env = app.get<Env>(ENV);
  await app.listen(env.PORT);
  app.get(Logger).log(`api listening on http://localhost:${env.PORT} (docs at /docs)`);
}

void bootstrap();
