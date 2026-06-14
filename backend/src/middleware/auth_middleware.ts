import type { NextFunction, Request, Response } from 'express'
import type { Redis } from 'ioredis'

import type { App_env } from '../config/env'
import { error_result } from '../utils/response'
import { is_token_blacklisted, verify_token, type Jwt_verified } from '../services/token_service'

export type Auth_context = {
  token_value: string
  jwt_verified: Jwt_verified
}

export type Authed_request = Request & {
  auth_context?: Auth_context
}

const parse_bearer_token = (authorization_text: string | undefined) => {
  const header_value = (authorization_text ?? '').trim()
  if (!header_value) return ''
  const prefix = 'Bearer '
  if (!header_value.startsWith(prefix)) return ''
  return header_value.slice(prefix.length).trim()
}

export const create_auth_middleware = (env_config: App_env, redis_client: Redis) => {
  return async (req: Authed_request, res: Response, next: NextFunction) => {
    const token_value = parse_bearer_token(req.headers.authorization)
    if (!token_value) {
      res.status(401).json(error_result('未登录', null))
      return
    }

    let jwt_verified: Jwt_verified
    try {
      jwt_verified = verify_token(env_config, token_value)
    } catch {
      res.status(401).json(error_result('登录已失效', null))
      return
    }

    const is_blacklisted = await is_token_blacklisted(redis_client, jwt_verified.jti).catch(() => false)
    if (is_blacklisted) {
      res.status(401).json(error_result('登录已失效', null))
      return
    }

    req.auth_context = { token_value, jwt_verified }
    next()
  }
}
