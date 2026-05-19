import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";

import { validateApiEnv } from "./env.validation";

@Module({
  imports: [
    ConfigModule.forRoot({
      cache: true,
      envFilePath: [".env", "../../.env"],
      isGlobal: true,
      validate: validateApiEnv,
    }),
  ],
})
export class AppConfigModule {}
