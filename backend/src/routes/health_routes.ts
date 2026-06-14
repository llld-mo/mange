import type { Router } from 'express'
import type { Redis } from 'ioredis'

import { error_result, ok_result } from '../utils/response'

export const register_health_routes = (router: Router, redis_client: Redis) => {
  router.get('/health', async (_req, res) => {
    const pong = await redis_client.ping()
    if (pong !== 'PONG') {
      res.status(500).json(error_result('Redis 不可用', null))
      return
    }
    res.json(ok_result('ok'))
  })
}
