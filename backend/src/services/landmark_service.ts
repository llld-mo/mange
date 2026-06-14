import type { Redis } from 'ioredis'
import { nanoid } from 'nanoid'

import type {
  Landmark_create_payload,
  Landmark_item,
  Landmark_update_payload,
  Page_result,
} from '../types'

const LANDMARK_GEO_KEY = 'lm:landmark:geo'
const LANDMARK_TIME_KEY = 'lm:landmark:time'
const LANDMARK_IDS_KEY = 'lm:landmark:ids'

const get_landmark_hash_key = (landmark_id: string) => `lm:landmark:hash:${landmark_id}`

const to_landmark_item = (record: Record<string, string>): Landmark_item => {
  return {
    landmark_id: record.landmark_id,
    country: record.country,
    province: record.province,
    city: record.city,
    citycode: record.citycode,
    address: record.address,
    level: record.level as Landmark_item['level'],
    lng: Number(record.lng || '0') || 0,
    lat: Number(record.lat || '0') || 0,
    created_at: Number(record.created_at || '0') || 0,
    updated_at: Number(record.updated_at || '0') || 0,
  }
}

const build_search_text = (item: Pick<Landmark_item, 'province' | 'city' | 'address'>) => {
  return `${item.province}${item.city}${item.address}`.toLowerCase()
}

export const get_landmark_by_id = async (redis_client: Redis, landmark_id: string) => {
  const record = await redis_client.hgetall(get_landmark_hash_key(landmark_id))
  if (!record || !record.landmark_id) return null
  return to_landmark_item(record)
}

export const create_landmark = async (redis_client: Redis, payload: Landmark_create_payload) => {
  const now_ms = Date.now()
  const landmark_id = `l_${nanoid(10)}`

  const item: Landmark_item = {
    landmark_id,
    ...payload,
    created_at: now_ms,
    updated_at: now_ms,
  }

  const pipeline = redis_client.pipeline()
  pipeline.geoadd(LANDMARK_GEO_KEY, item.lng, item.lat, item.landmark_id)
  pipeline.zadd(LANDMARK_TIME_KEY, item.created_at, item.landmark_id)
  pipeline.sadd(LANDMARK_IDS_KEY, item.landmark_id)
  pipeline.hset(get_landmark_hash_key(item.landmark_id), {
    landmark_id: item.landmark_id,
    country: item.country,
    province: item.province,
    city: item.city,
    citycode: item.citycode,
    address: item.address,
    level: item.level,
    lng: String(item.lng),
    lat: String(item.lat),
    created_at: String(item.created_at),
    updated_at: String(item.updated_at),
    search_text: build_search_text(item),
  })
  await pipeline.exec()

  return item
}

export const update_landmark = async (
  redis_client: Redis,
  landmark_id: string,
  payload: Landmark_update_payload,
) => {
  const existed_item = await get_landmark_by_id(redis_client, landmark_id)
  if (!existed_item) return null

  const now_ms = Date.now()
  const merged_item: Landmark_item = {
    ...existed_item,
    ...payload,
    lng: payload.lng !== undefined ? Number(payload.lng) : existed_item.lng,
    lat: payload.lat !== undefined ? Number(payload.lat) : existed_item.lat,
    updated_at: now_ms,
  }

  const update_fields: Record<string, string> = {
    updated_at: String(merged_item.updated_at),
  }

  const copy_fields: Array<'country' | 'province' | 'city' | 'citycode' | 'address' | 'level'> = [
    'country',
    'province',
    'city',
    'citycode',
    'address',
    'level',
  ]
  copy_fields.forEach((field_name) => {
    if (payload[field_name] !== undefined) {
      update_fields[field_name] = String(merged_item[field_name])
    }
  })

  if (payload.lng !== undefined || payload.lat !== undefined) {
    update_fields.lng = String(merged_item.lng)
    update_fields.lat = String(merged_item.lat)
  }

  if (payload.province !== undefined || payload.city !== undefined || payload.address !== undefined) {
    update_fields.search_text = build_search_text(merged_item)
  }

  const pipeline = redis_client.pipeline()
  pipeline.hset(get_landmark_hash_key(landmark_id), update_fields)

  if (payload.lng !== undefined || payload.lat !== undefined) {
    pipeline.geoadd(LANDMARK_GEO_KEY, merged_item.lng, merged_item.lat, landmark_id)
  }

  await pipeline.exec()
  return merged_item
}

export const delete_landmark = async (redis_client: Redis, landmark_id: string) => {
  const pipeline = redis_client.pipeline()
  pipeline.del(get_landmark_hash_key(landmark_id))
  pipeline.zrem(LANDMARK_TIME_KEY, landmark_id)
  pipeline.zrem(LANDMARK_GEO_KEY, landmark_id)
  pipeline.srem(LANDMARK_IDS_KEY, landmark_id)
  await pipeline.exec()
}

export const list_landmark_all = async (redis_client: Redis): Promise<Landmark_item[]> => {
  const id_list = await redis_client.zrevrange(LANDMARK_TIME_KEY, 0, -1)
  if (!id_list.length) return []

  const pipeline = redis_client.pipeline()
  id_list.forEach((landmark_id: string) => {
    pipeline.hgetall(get_landmark_hash_key(landmark_id))
  })
  const results = (await pipeline.exec()) as Array<[Error | null, unknown]> | null

  const list: Landmark_item[] = []
  results?.forEach((item: [Error | null, unknown]) => {
    const record = item?.[1] as unknown
    if (record && typeof record === 'object') {
      const typed_record = record as Record<string, string>
      if (typed_record.landmark_id) {
        list.push(to_landmark_item(typed_record))
      }
    }
  })

  list.sort((a, b) => b.created_at - a.created_at)
  return list
}

export const list_landmark_page = async (
  redis_client: Redis,
  q: string | undefined,
  page: number,
  page_size: number,
): Promise<Page_result<Landmark_item>> => {
  const safe_page = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1
  const safe_page_size =
    Number.isFinite(page_size) && page_size > 0 ? Math.floor(page_size) : 10

  const query_text = (q ?? '').trim().toLowerCase()

  if (!query_text) {
    const total = await redis_client.zcard(LANDMARK_TIME_KEY)
    const start = (safe_page - 1) * safe_page_size
    const stop = start + safe_page_size - 1
    const id_list = await redis_client.zrevrange(LANDMARK_TIME_KEY, start, stop)

    const pipeline = redis_client.pipeline()
    id_list.forEach((landmark_id: string) => {
      pipeline.hgetall(get_landmark_hash_key(landmark_id))
    })
    const results = (await pipeline.exec()) as Array<[Error | null, unknown]> | null
    const list: Landmark_item[] = []
    results?.forEach((item: [Error | null, unknown]) => {
      const record = item?.[1] as unknown
      if (record && typeof record === 'object') {
        const typed_record = record as Record<string, string>
        if (typed_record.landmark_id) {
          list.push(to_landmark_item(typed_record))
        }
      }
    })

    return { list, total, page: safe_page, page_size: safe_page_size }
  }

  const all_id_list = await redis_client.zrevrange(LANDMARK_TIME_KEY, 0, -1)
  if (!all_id_list.length) {
    return { list: [], total: 0, page: safe_page, page_size: safe_page_size }
  }

  const pipeline = redis_client.pipeline()
  all_id_list.forEach((landmark_id: string) => {
    pipeline.hgetall(get_landmark_hash_key(landmark_id))
  })
  const results = (await pipeline.exec()) as Array<[Error | null, unknown]> | null

  const filtered_list: Landmark_item[] = []
  results?.forEach((item: [Error | null, unknown]) => {
    const record = item?.[1] as unknown
    if (record && typeof record === 'object') {
      const typed_record = record as Record<string, string>
      if (!typed_record.landmark_id) return
      const search_text = (typed_record.search_text ?? '').toLowerCase()
      if (search_text.includes(query_text)) {
        filtered_list.push(to_landmark_item(typed_record))
      }
    }
  })

  filtered_list.sort((a, b) => b.created_at - a.created_at)

  const total = filtered_list.length
  const start = (safe_page - 1) * safe_page_size
  const list = filtered_list.slice(start, start + safe_page_size)

  return { list, total, page: safe_page, page_size: safe_page_size }
}
