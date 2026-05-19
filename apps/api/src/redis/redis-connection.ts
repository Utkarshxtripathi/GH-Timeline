import type { RedisOptions } from "ioredis";

export function createRedisConnectionOptions(redisUrl: string): RedisOptions {
  const url = new URL(redisUrl);
  const db = url.pathname ? Number(url.pathname.replace("/", "")) : undefined;

  return {
    db: Number.isNaN(db) ? undefined : db,
    host: url.hostname,
    maxRetriesPerRequest: null,
    password: url.password || undefined,
    port: url.port ? Number(url.port) : 6379,
    username: url.username || undefined,
  };
}
