import Redis from 'ioredis'
import type { App_env } from '../config/env'

export const create_redis_client = (env_config: App_env) => {
  const redis_client = new Redis({
    host: env_config.redis_host,
    port: env_config.redis_port,
    db: env_config.redis_db,
    username: env_config.redis_username,
    password: env_config.redis_password,
    tls: env_config.redis_tls ? {} : undefined,
    lazyConnect: true,
    connectTimeout: 5000,
    maxRetriesPerRequest: 2,
  })

  redis_client.on('error', (error) => {
    process.stderr.write(`[redis] ${(error as Error)?.message || error}\n`)
  })

  redis_client.on('end', () => {
    process.stderr.write('[redis] connection closed\n')
  })

  return redis_client
}
