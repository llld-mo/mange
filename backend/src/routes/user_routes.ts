import type { Router } from 'express'
import type { Redis } from 'ioredis'

import type { User_status } from '../types'
import { error_result, ok_result } from '../utils/response'
import { list_users, update_user_status } from '../services/user_service'

const is_valid_status = (status: unknown): status is User_status => status === '正常' || status === '禁用'

export const register_user_routes = (router: Router, redis_client: Redis) => {
  router.get('/users', async (_req, res) => {
    const user_list = await list_users(redis_client)
    res.json(ok_result(user_list))
  })

  router.patch('/users/:user_id/status', async (req, res) => {
    const user_id = String(req.params.user_id ?? '')
    const status = (req.body as { status?: unknown })?.status

    if (!user_id) {
      res.status(400).json(error_result('用户ID不能为空', null))
      return
    }
    if (!is_valid_status(status)) {
      res.status(400).json(error_result('状态不合法', null))
      return
    }

    const updated_user = await update_user_status(redis_client, user_id, status)
    if (!updated_user) {
      res.status(404).json(error_result('用户不存在', null))
      return
    }

    res.json(ok_result(updated_user))
  })
}
