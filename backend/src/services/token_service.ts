import jwt from 'jsonwebtoken'
import { nanoid } from 'nanoid'
import type { Redis } from 'ioredis'

import type { App_env } from '../config/env'
import type { User_profile } from '../types'

export type Jwt_payload = {
  sub: string
  user_name: string
  nick_name: string
  jti: string
}

export type Jwt_verified = Jwt_payload & {
  iat: number
  exp: number
}

export const sign_token = (env_config: App_env, user_profile: User_profile) => {
  const payload: Jwt_payload = {
    sub: user_profile.user_id,
    user_name: user_profile.user_name,
    nick_name: user_profile.nick_name,
    jti: nanoid(),
  }

  const token_value = jwt.sign(payload, env_config.jwt_secret, {
    expiresIn: env_config.jwt_expires_in,
  })

  return { token_value, expires_in: env_config.jwt_expires_in, jti: payload.jti }
}

export const verify_token = (env_config: App_env, token_value: string): Jwt_verified => {
  const decoded_value = jwt.verify(token_value, env_config.jwt_secret) as Jwt_verified
  return decoded_value
}

export const get_blacklist_key = (jti: string) => `lm:blacklist:${jti}`

export const blacklist_token = async (
  redis_client: Redis,
  jti: string,
  ttl_seconds: number,
) => {
  const ttl_value = Math.max(1, Math.floor(ttl_seconds))
  await redis_client.set(get_blacklist_key(jti), '1', 'EX', ttl_value)
}

export const is_token_blacklisted = async (redis_client: Redis, jti: string) => {
  const value = await redis_client.get(get_blacklist_key(jti))
  return value === '1'
}
