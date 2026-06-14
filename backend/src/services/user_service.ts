import type { Redis } from 'ioredis'
import { nanoid } from 'nanoid'

import type { User_item, User_status } from '../types'

const get_user_name_key = (user_name: string) => `lm:user:by_name:${user_name}`
const get_user_hash_key = (user_id: string) => `lm:user:hash:${user_id}`
const USER_IDS_KEY = 'lm:user:ids'

const to_user_item = (record: Record<string, string>): User_item => {
  return {
    user_id: record.user_id,
    user_name: record.user_name,
    last_login_at: Number(record.last_login_at || '0') || 0,
    status: (record.status as User_status) || '正常',
  }
}

export const get_user_by_id = async (redis_client: Redis, user_id: string) => {
  const hash_key = get_user_hash_key(user_id)
  const record = await redis_client.hgetall(hash_key)
  if (!record || !record.user_id) return null
  return to_user_item(record)
}

export const find_or_create_user = async (redis_client: Redis, user_name: string) => {
  const existed_user_id = await redis_client.get(get_user_name_key(user_name))
  if (existed_user_id) {
    const existed_user = await get_user_by_id(redis_client, existed_user_id)
    if (existed_user) return existed_user
  }

  const user_id = `u_${nanoid(10)}`
  const now_ms = Date.now()
  const user_item: User_item = {
    user_id,
    user_name,
    last_login_at: now_ms,
    status: '正常',
  }

  const pipeline = redis_client.pipeline()
  pipeline.set(get_user_name_key(user_name), user_id)
  pipeline.sadd(USER_IDS_KEY, user_id)
  pipeline.hset(get_user_hash_key(user_id), {
    user_id: user_item.user_id,
    user_name: user_item.user_name,
    last_login_at: String(user_item.last_login_at),
    status: user_item.status,
  })
  await pipeline.exec()

  return user_item
}

export const update_user_login_time = async (redis_client: Redis, user_id: string) => {
  const now_ms = Date.now()
  await redis_client.hset(get_user_hash_key(user_id), { last_login_at: String(now_ms) })
}

export const list_users = async (redis_client: Redis): Promise<User_item[]> => {
  const user_id_list = await redis_client.smembers(USER_IDS_KEY)
  if (!user_id_list.length) return []

  const pipeline = redis_client.pipeline()
  user_id_list.forEach((user_id: string) => {
    pipeline.hgetall(get_user_hash_key(user_id))
  })
  const results = (await pipeline.exec()) as Array<[Error | null, unknown]> | null

  const user_list: User_item[] = []
  results?.forEach((item: [Error | null, unknown]) => {
    const record = item?.[1] as unknown
    if (record && typeof record === 'object') {
      const typed_record = record as Record<string, string>
      if (typed_record.user_id) {
        user_list.push(to_user_item(typed_record))
      }
    }
  })

  user_list.sort((a, b) => b.last_login_at - a.last_login_at)
  return user_list
}

export const update_user_status = async (
  redis_client: Redis,
  user_id: string,
  status: User_status,
) => {
  const user_item = await get_user_by_id(redis_client, user_id)
  if (!user_item) return null
  await redis_client.hset(get_user_hash_key(user_id), { status })
  return { ...user_item, status }
}
