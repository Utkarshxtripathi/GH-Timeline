import "reflect-metadata";

import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { json, urlencoded } from "express";

import { AppModule } from "./app.module";
import { initSentry } from "./observability/sentry.init";

async function bootstrap() {
  initSentry();

  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
  });
  const configService = app.get(ConfigService);
  const port = Number(configService.get<number>("API_PORT") ?? 4000);
  const corsOrigins = configService.get<string>("CORS_ORIGINS");

  app.use(json({ limit: "1mb" }));
  app.use(urlencoded({ extended: true, limit: "1mb" }));

  app.enableCors({
    origin: corsOrigins?.split(",").map((origin) => origin.trim()) ?? true,
    credentials: true,
  });

  await app.listen(port, "127.0.0.1");
}

void bootstrap();
