import dotenv from 'dotenv'

dotenv.config({ override: true })

export type App_env = {
  port: number
  cors_origin: string
  redis_host: string
  redis_port: number
  redis_db: number
  redis_username: string
  redis_password: string
  redis_tls: boolean
  jwt_secret: string
  jwt_expires_in: number
}

const get_env_text = (key_name: string, default_value?: string) => {
  const value = process.env[key_name]
  if (value === undefined || value === null || value === '') {
    if (default_value !== undefined) return default_value
    throw new Error(`缺少环境变量：${key_name}`)
  }
  return value
}

const get_env_number = (key_name: string, default_value?: number) => {
  const text_value = process.env[key_name]
  if (text_value === undefined || text_value === null || text_value === '') {
    if (default_value !== undefined) return default_value
    throw new Error(`缺少环境变量：${key_name}`)
  }
  const number_value = Number(text_value)
  if (!Number.isFinite(number_value)) {
    throw new Error(`环境变量 ${key_name} 必须为数字`)
  }
  return number_value
}

const get_env_bool = (key_name: string, default_value?: boolean) => {
  const text_value = process.env[key_name]
  if (text_value === undefined || text_value === null || text_value === '') {
    if (default_value !== undefined) return default_value
    throw new Error(`缺少环境变量：${key_name}`)
  }
  return text_value === '1' || text_value.toLowerCase() === 'true'
}

export const load_env_config = (): App_env => {
  return {
    port: get_env_number('PORT', 3000),
    cors_origin: get_env_text('CORS_ORIGIN', 'http://localhost:5173'),
    redis_host: get_env_text('REDIS_HOST'),
    redis_port: get_env_number('REDIS_PORT', 6379),
    redis_db: get_env_number('REDIS_DB', 0),
    redis_username: get_env_text('REDIS_USERNAME', 'default'),
    redis_password: get_env_text('REDIS_PASSWORD'),
    redis_tls: get_env_bool('REDIS_TLS', false),
    jwt_secret: get_env_text('JWT_SECRET'),
    jwt_expires_in: get_env_number('JWT_EXPIRES_IN', 1800),
  }
}
