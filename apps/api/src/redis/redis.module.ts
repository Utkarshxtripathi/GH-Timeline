import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import { createRedisConnectionOptions } from "./redis-connection";
import { REDIS_CONNECTION_OPTIONS } from "./redis.constants";
import { RedisService } from "./redis.service";

@Module({
  providers: [
    {
      provide: REDIS_CONNECTION_OPTIONS,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) =>
        createRedisConnectionOptions(configService.getOrThrow<string>("REDIS_URL")),
    },
    RedisService,
  ],
  exports: [REDIS_CONNECTION_OPTIONS, RedisService],
})
export class RedisModule {}
