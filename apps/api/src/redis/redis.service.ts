import { Inject, Injectable, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import Redis, { type RedisOptions } from "ioredis";

import { REDIS_CONNECTION_OPTIONS } from "./redis.constants";

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly client: Redis;

  constructor(@Inject(REDIS_CONNECTION_OPTIONS) connectionOptions: RedisOptions) {
    this.client = new Redis(connectionOptions);
  }

  get connection() {
    return this.client;
  }

  async onModuleInit() {
    await this.client.ping();
  }

  async onModuleDestroy() {
    await this.client.quit();
  }
}
