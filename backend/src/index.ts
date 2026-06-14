import { load_env_config } from './config/env'
import { create_redis_client } from './redis/redis_client'
import { create_app } from './app'

const bootstrap_server = async () => {
  const env_config = load_env_config()
  const redis_client = create_redis_client(env_config)

  try {
    await redis_client.connect()
    await redis_client.ping()
  } catch (error) {
    const message = (error as Error)?.message || String(error)
    process.stderr.write(
      `Redis 连接失败：${message}\nREDIS_HOST=${env_config.redis_host}\nREDIS_PORT=${env_config.redis_port}\nREDIS_DB=${env_config.redis_db}\nREDIS_TLS=${env_config.redis_tls}\n`,
    )
    process.exit(1)
  }

  const app = create_app(env_config, redis_client)

  app.listen(env_config.port, () => {
    process.stdout.write(`backend started on http://localhost:${env_config.port}\n`)
  })
}

bootstrap_server().catch((error) => {
  process.stderr.write(`${(error as Error)?.message || error}\n`)
  process.exit(1)
})
