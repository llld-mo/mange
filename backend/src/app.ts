import cors from 'cors'
import express from 'express'
import type { Redis } from 'ioredis'

import type { App_env } from './config/env'
import { create_auth_middleware } from './middleware/auth_middleware'
import { register_auth_routes } from './routes/auth_routes'
import { register_health_routes } from './routes/health_routes'
import { register_landmark_routes } from './routes/landmark_routes'
import { register_user_routes } from './routes/user_routes'

export const create_app = (env_config: App_env, redis_client: Redis) => {
  const app = express()

  app.get('/', (_req, res) => {
    res.redirect('/api/health')
  })

  app.use(
    cors({
      origin: env_config.cors_origin,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  )

  app.use(express.json({ limit: '1mb' }))

  const api_router = express.Router()

  register_health_routes(api_router, redis_client)

  const auth_middleware = create_auth_middleware(env_config, redis_client)
  register_auth_routes(api_router, env_config, redis_client, auth_middleware)

  register_landmark_routes(api_router, redis_client)

  api_router.use(auth_middleware)
  register_user_routes(api_router, redis_client)

  app.use('/api', api_router)

  return app
}
