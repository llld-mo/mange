export type Landmark_level = '省级' | '市级' | '区县级' | '风景名胜' | '其他'

export type Landmark_item = {
  landmark_id: string
  country: string
  province: string
  city: string
  citycode: string
  address: string
  level: Landmark_level
  lng: number
  lat: number
  created_at: number
  updated_at: number
}

export type Landmark_create_payload = Omit<
  Landmark_item,
  'landmark_id' | 'created_at' | 'updated_at'
>

export type Landmark_update_payload = Partial<Landmark_create_payload>

