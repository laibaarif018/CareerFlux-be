import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AllExceptionsFilter } from './filters/all.exception.filters';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  /* ---------------- COOKIE PARSER ---------------- */
  app.use(cookieParser());

  /* ---------------- CORS (REQUIRED FOR COOKIES) ---------------- */
  app.enableCors({
    origin: 'http://localhost:3000', // frontend URL
    credentials: true,               // ⭐ REQUIRED for cookies
  });

  /* ---------------- VALIDATION ---------------- */
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  /* ---------------- GLOBAL EXCEPTION FILTER ---------------- */
  app.useGlobalFilters(new AllExceptionsFilter());

  /* ---------------- SWAGGER ---------------- */
  const config = new DocumentBuilder()
    .setTitle('Career Flux API')
    .setDescription('Career Flux API description')
    .setVersion('1.0')
    .addBearerAuth() // optional now (cookies preferred)
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  /* ---------------- SERVER ---------------- */
  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 5000;

  await app.listen(port);
  console.log(`🚀 App started at port ${port}`);
}

bootstrap();
