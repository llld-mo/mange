import type { NextFunction, Request, Response, Router } from 'express'
import type { Redis } from 'ioredis'

import type { App_env } from '../config/env'
import type { Login_payload, Login_result, User_profile } from '../types'
import { decrypt_text } from '../utils/crypto'
import { error_result, ok_result } from '../utils/response'
import { blacklist_token, sign_token } from '../services/token_service'
import { find_or_create_user, update_user_login_time } from '../services/user_service'
import type { Authed_request } from '../middleware/auth_middleware'

const validate_user_name = (user_name: string) => user_name.trim().length >= 3
const validate_password_plain = (password_plain: string) => /^[A-Za-z0-9_]{6,}$/.test(password_plain)

export const register_auth_routes = (
  router: Router,
  env_config: App_env,
  redis_client: Redis,
  auth_middleware: (req: Request, res: Response, next: NextFunction) => void,
) => {
  router.post('/auth/login', async (req, res) => {
    const payload = req.body as Partial<Login_payload>
    const user_name = String(payload.user_name ?? '').trim()
    const password_encrypted = String(payload.password ?? '')

    if (!validate_user_name(user_name)) {
      res.status(400).json(error_result('用户名不少于3位', null))
      return
    }

    let password_plain = ''
    try {
      password_plain = decrypt_text(password_encrypted)
    } catch {
      res.status(400).json(error_result('密码解密失败', null))
      return
    }

    if (!validate_password_plain(password_plain)) {
      res.status(400).json(error_result('密码格式不正确', null))
      return
    }

    const user_item = await find_or_create_user(redis_client, user_name)
    if (user_item.status === '禁用') {
      res.status(200).json(error_result('该用户已被禁用', null))
      return
    }

    await update_user_login_time(redis_client, user_item.user_id)

    const user_profile: User_profile = {
      user_id: user_item.user_id,
      user_name: user_item.user_name,
      nick_name: user_item.user_name,
    }

    const signed = sign_token(env_config, user_profile)

    const result: Login_result = {
      token: signed.token_value,
      expires_in: signed.expires_in,
      user: user_profile,
    }

    res.json(ok_result(result))
  })

  router.post('/auth/logout', auth_middleware, async (req: Authed_request, res) => {
    const ctx = req.auth_context
    if (!ctx) {
      res.status(401).json(error_result('未登录', null))
      return
    }

    const now_seconds = Math.floor(Date.now() / 1000)
    const ttl_seconds = Math.max(1, ctx.jwt_verified.exp - now_seconds)

    await blacklist_token(redis_client, ctx.jwt_verified.jti, ttl_seconds)
    res.json(ok_result(null))
  })
}
