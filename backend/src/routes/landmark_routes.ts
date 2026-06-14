import type { Router } from 'express'
import type { Redis } from 'ioredis'

import type { Landmark_create_payload, Landmark_update_payload } from '../types'
import { error_result, ok_result } from '../utils/response'
import {
  create_landmark,
  delete_landmark,
  list_landmark_all,
  list_landmark_page,
  update_landmark,
} from '../services/landmark_service'

const parse_number = (value: unknown) => {
  const number_value = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number_value)) return null
  return number_value
}

const is_valid_level = (value: unknown) =>
  value === '省级' || value === '市级' || value === '区县级' || value === '风景名胜' || value === '其他'

const validate_create_payload = (payload: Partial<Landmark_create_payload>) => {
  const country = String(payload.country ?? '').trim()
  const province = String(payload.province ?? '').trim()
  const city = String(payload.city ?? '').trim()
  const citycode = String(payload.citycode ?? '').trim()
  const address = String(payload.address ?? '').trim()
  const level = payload.level
  const lng = parse_number(payload.lng)
  const lat = parse_number(payload.lat)

  if (!country || !province || !city || !citycode || !address) {
    return { ok: false as const, message: '表单字段不能为空' }
  }
  if (!/^\d{6}$/.test(citycode)) {
    return { ok: false as const, message: '城市编码为6位数字（GB/T 2260）' }
  }
  if (!is_valid_level(level)) {
    return { ok: false as const, message: '级别不合法' }
  }
  if (lng === null || lat === null) {
    return { ok: false as const, message: '经纬度不合法' }
  }

  const data: Landmark_create_payload = {
    country,
    province,
    city,
    citycode,
    address,
    level,
    lng,
    lat,
  }
  return { ok: true as const, data }
}

export const register_landmark_routes = (router: Router, redis_client: Redis) => {
  router.get('/landmarks', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined
    const page = Number(req.query.page ?? 1)
    const page_size = Number(req.query.page_size ?? 10)
    const result = await list_landmark_page(redis_client, q, page, page_size)
    res.json(ok_result(result))
  })

  router.get('/landmarks/all', async (_req, res) => {
    const list = await list_landmark_all(redis_client)
    res.json(ok_result(list))
  })

  router.post('/landmarks', async (req, res) => {
    const payload = req.body as Partial<Landmark_create_payload>
    const validated = validate_create_payload(payload)
    if (!validated.ok) {
      res.status(400).json(error_result(validated.message, null))
      return
    }

    const item = await create_landmark(redis_client, validated.data)
    res.json(ok_result(item))
  })

  router.put('/landmarks/:landmark_id', async (req, res) => {
    const landmark_id = String(req.params.landmark_id ?? '')
    if (!landmark_id) {
      res.status(400).json(error_result('地标ID不能为空', null))
      return
    }

    const payload = req.body as Landmark_update_payload
    if (payload.citycode !== undefined && !/^\d{6}$/.test(String(payload.citycode))) {
      res.status(400).json(error_result('城市编码为6位数字（GB/T 2260）', null))
      return
    }
    if (payload.level !== undefined && !is_valid_level(payload.level)) {
      res.status(400).json(error_result('级别不合法', null))
      return
    }
    if (payload.lng !== undefined && parse_number(payload.lng) === null) {
      res.status(400).json(error_result('经度不合法', null))
      return
    }
    if (payload.lat !== undefined && parse_number(payload.lat) === null) {
      res.status(400).json(error_result('纬度不合法', null))
      return
    }

    const updated = await update_landmark(redis_client, landmark_id, payload)
    if (!updated) {
      res.status(404).json(error_result('地标不存在', null))
      return
    }

    res.json(ok_result(updated))
  })

  router.delete('/landmarks/:landmark_id', async (req, res) => {
    const landmark_id = String(req.params.landmark_id ?? '')
    if (!landmark_id) {
      res.status(400).json(error_result('地标ID不能为空', null))
      return
    }

    await delete_landmark(redis_client, landmark_id)
    res.json(ok_result(null))
  })
}
