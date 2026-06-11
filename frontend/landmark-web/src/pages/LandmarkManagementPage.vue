<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'

import { use_landmark_store } from '@/stores/landmark_store'
import type { Landmark_create_payload, Landmark_item, Landmark_level } from '@/types/landmark'
import picker_fallback_image_url from '@/assets/hero.png'

type Landmark_form_model = Landmark_create_payload

const landmark_store = use_landmark_store()

const form_ref = ref<FormInstance>()
const submit_loading = ref(false)
const edit_landmark_id = ref<string | null>(null)
const picker_iframe_loaded = ref(false)
const picker_iframe_timeout = ref(false)
const picker_iframe_timer_id = ref<number | null>(null)

const is_edit_mode = computed(() => !!edit_landmark_id.value)

const form_model = reactive<Landmark_form_model>({
  country: '中国',
  province: '',
  city: '',
  citycode: '',
  address: '',
  level: '其他',
  lng: 0,
  lat: 0,
})

const level_options: Landmark_level[] = ['省级', '市级', '区县级', '风景名胜', '其他']

const form_rules: FormRules<Landmark_form_model> = {
  country: [{ required: true, message: '请输入国家', trigger: 'blur' }],
  province: [{ required: true, message: '请输入省份', trigger: 'blur' }],
  city: [{ required: true, message: '请输入城市', trigger: 'blur' }],
  citycode: [
    { required: true, message: '请输入城市编码', trigger: 'blur' },
    {
      validator: (_, value: string, callback) => {
        const text_value = (value ?? '').trim()
        if (!/^\d{6}$/.test(text_value)) {
          callback(new Error('城市编码为6位数字（GB/T 2260）'))
          return
        }
        callback()
      },
      trigger: 'blur',
    },
  ],
  address: [{ required: true, message: '请输入详细地址', trigger: 'blur' }],
  level: [{ required: true, message: '请选择级别', trigger: 'change' }],
  lng: [
    {
      validator: (_, value: number, callback) => {
        if (typeof value !== 'number' || Number.isNaN(value)) {
          callback(new Error('请输入经度'))
          return
        }
        callback()
      },
      trigger: 'change',
    },
  ],
  lat: [
    {
      validator: (_, value: number, callback) => {
        if (typeof value !== 'number' || Number.isNaN(value)) {
          callback(new Error('请输入纬度'))
          return
        }
        callback()
      },
      trigger: 'change',
    },
  ],
}

/**
 * 切换到新增模式，并清空表单
 */
const reset_form_to_create = () => {
  edit_landmark_id.value = null
  form_ref.value?.resetFields()
  form_model.country = '中国'
  form_model.level = '其他'
}

/**
 * 点击表格行进入编辑模式
 * @param row 地标数据
 */
const on_table_row_click = (row: Landmark_item) => {
  edit_landmark_id.value = row.landmark_id
  form_model.country = row.country
  form_model.province = row.province
  form_model.city = row.city
  form_model.citycode = row.citycode
  form_model.address = row.address
  form_model.level = row.level
  form_model.lng = row.lng
  form_model.lat = row.lat
}

/**
 * 提交：新增 / 编辑
 */
const submit_form = async () => {
  if (!form_ref.value) return

  const valid = await form_ref.value.validate().catch(() => false)
  if (!valid) return

  submit_loading.value = true
  try {
    const payload: Landmark_create_payload = {
      country: form_model.country.trim(),
      province: form_model.province.trim(),
      city: form_model.city.trim(),
      citycode: form_model.citycode.trim(),
      address: form_model.address.trim(),
      level: form_model.level,
      lng: Number(form_model.lng),
      lat: Number(form_model.lat),
    }

    if (edit_landmark_id.value) {
      await landmark_store.update_landmark_action(edit_landmark_id.value, payload)
      ElMessage.success('更新成功')
    } else {
      await landmark_store.create_landmark_action(payload)
      ElMessage.success('创建成功')
    }

    reset_form_to_create()
  } catch (error) {
    ElMessage.error((error as Error)?.message || '提交失败')
  } finally {
    submit_loading.value = false
  }
}

/**
 * 删除地标
 * @param landmark_id 地标ID
 */
const delete_landmark = async (landmark_id: string) => {
  try {
    await landmark_store.delete_landmark_action(landmark_id)
    ElMessage.success('已删除')

    if (edit_landmark_id.value === landmark_id) {
      reset_form_to_create()
    }
  } catch (error) {
    ElMessage.error((error as Error)?.message || '删除失败')
  }
}

/**
 * 监听 iframe 的 postMessage，填充表单中的经纬度与地址
 */
const on_iframe_message = (event: MessageEvent) => {
  const data_value = event.data as unknown
  if (!data_value || typeof data_value !== 'object') return

  const record = data_value as Record<string, unknown>
  const lng = Number(record.lng)
  const lat = Number(record.lat)
  const address = String(record.address ?? '')

  if (!Number.isFinite(lng) || !Number.isFinite(lat) || !address) return

  form_model.lng = lng
  form_model.lat = lat
  form_model.address = address
}

/**
 * 记录 iframe 加载成功
 */
const on_picker_iframe_loaded = () => {
  picker_iframe_loaded.value = true
  picker_iframe_timeout.value = false
  if (picker_iframe_timer_id.value !== null) {
    window.clearTimeout(picker_iframe_timer_id.value)
    picker_iframe_timer_id.value = null
  }
}

/**
 * 执行搜索：重置页码并拉取列表
 */
const search_landmark_list = async () => {
  landmark_store.page_index = 1
  await landmark_store.fetch_landmark_list()
}

/**
 * 搜索框回车触发搜索
 */
const on_search_enter = async () => {
  await search_landmark_list()
}

/**
 * 分页切换
 */
const on_page_change = async () => {
  await landmark_store.fetch_landmark_list()
}

/**
 * 分页大小切换
 */
const on_page_size_change = async () => {
  landmark_store.page_index = 1
  await landmark_store.fetch_landmark_list()
}

onMounted(async () => {
  window.addEventListener('message', on_iframe_message)
  picker_iframe_timer_id.value = window.setTimeout(() => {
    if (!picker_iframe_loaded.value) {
      picker_iframe_timeout.value = true
    }
  }, 4000)
  await landmark_store.fetch_landmark_list()
})

onUnmounted(() => {
  window.removeEventListener('message', on_iframe_message)
  if (picker_iframe_timer_id.value !== null) {
    window.clearTimeout(picker_iframe_timer_id.value)
    picker_iframe_timer_id.value = null
  }
})
</script>

<template>
  <div class="landmark_page_root">
    <el-row :gutter="12" class="landmark_page_row">
      <el-col :xs="24" :lg="14">
        <el-card shadow="never" class="landmark_left_card">
          <div class="landmark_left_header">
            <el-input
              v-model="landmark_store.query_text"
              placeholder="按省市/地址模糊搜索"
              clearable
              @clear="search_landmark_list"
              @keyup.enter="on_search_enter"
            />
            <el-button type="primary" @click="search_landmark_list">搜索</el-button>
          </div>

          <el-table
            :data="landmark_store.landmark_list"
            height="420"
            :loading="landmark_store.list_loading"
            @row-click="on_table_row_click"
          >
            <el-table-column prop="province" label="名称" width="140">
              <template #default="{ row }">{{ row.province }}{{ row.city }}</template>
            </el-table-column>
            <el-table-column prop="address" label="地址" min-width="220" show-overflow-tooltip />
            <el-table-column prop="city" label="城市" width="120" />
            <el-table-column label="操作" width="140">
              <template #default="{ row }">
                <el-button size="small" @click.stop="on_table_row_click(row)">编辑</el-button>
                <el-popconfirm title="确定删除该地标吗？" @confirm="delete_landmark(row.landmark_id)">
                  <template #reference>
                    <el-button size="small" type="danger" @click.stop>删除</el-button>
                  </template>
                </el-popconfirm>
              </template>
            </el-table-column>
          </el-table>

          <div class="landmark_left_footer">
            <el-pagination
              v-model:current-page="landmark_store.page_index"
              v-model:page-size="landmark_store.page_size"
              background
              layout="total, prev, pager, next, sizes"
              :page-sizes="[5, 10, 20, 50]"
              :total="landmark_store.total_count"
              @current-change="on_page_change"
              @size-change="on_page_size_change"
            />
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="10">
        <el-card shadow="never" class="landmark_right_card">
          <div class="landmark_right_title">
            <div>{{ is_edit_mode ? '编辑地标' : '新增地标' }}</div>
            <el-button v-if="is_edit_mode" @click="reset_form_to_create">切换到新增</el-button>
          </div>

          <el-card shadow="never" class="landmark_picker_card">
            <div class="landmark_picker_title">高德地图坐标拾取器</div>
            <div class="landmark_picker_box">
              <iframe
                class="landmark_picker_iframe"
                src="https://lbs.amap.com/demo/jsapi-v2/example/map/click-to-get-lnglat/"
                referrerpolicy="no-referrer"
                @load="on_picker_iframe_loaded"
              />
              <!-- 若网络无法访问高德 demo 页面，则在超时后展示静态示意图（不影响手动填写经纬度/地址） -->
              <div v-if="picker_iframe_timeout" class="landmark_picker_fallback">
                <el-image
                  class="landmark_picker_fallback_image"
                  :src="picker_fallback_image_url"
                  fit="cover"
                />
                <div class="landmark_picker_fallback_text">
                  地图拾取器加载超时，可继续手动填写或刷新重试
                </div>
              </div>
            </div>
          </el-card>

          <el-form
            ref="form_ref"
            :model="form_model"
            :rules="form_rules"
            label-width="5rem"
            class="landmark_form"
          >
            <el-form-item label="国家" prop="country">
              <el-input v-model="form_model.country" />
            </el-form-item>
            <el-form-item label="省份" prop="province">
              <el-input v-model="form_model.province" />
            </el-form-item>
            <el-form-item label="城市" prop="city">
              <el-input v-model="form_model.city" />
            </el-form-item>
            <el-form-item label="城市编码" prop="citycode">
              <el-input v-model="form_model.citycode" placeholder="GB/T 2260（6位数字）" />
            </el-form-item>
            <el-form-item label="详细地址" prop="address">
              <el-input v-model="form_model.address" type="textarea" :rows="2" />
            </el-form-item>
            <el-form-item label="级别" prop="level">
              <el-select v-model="form_model.level" placeholder="请选择">
                <el-option v-for="item in level_options" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
            <el-form-item label="经纬度">
              <div class="landmark_lnglat">
                <el-form-item prop="lng" class="landmark_lnglat_item">
                  <el-input-number v-model="form_model.lng" :precision="6" :step="0.000001" />
                </el-form-item>
                <el-form-item prop="lat" class="landmark_lnglat_item">
                  <el-input-number v-model="form_model.lat" :precision="6" :step="0.000001" />
                </el-form-item>
              </div>
            </el-form-item>

            <div class="landmark_form_actions">
              <el-button @click="reset_form_to_create">重置</el-button>
              <el-button type="primary" :loading="submit_loading" @click="submit_form">
                {{ is_edit_mode ? '保存' : '创建' }}
              </el-button>
            </div>
          </el-form>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped lang="scss">
.landmark_page_root {
  width: 100%;
}

.landmark_page_row {
  align-items: flex-start;
}

.landmark_left_card,
.landmark_right_card {
  border-radius: 0.75rem;
}

.landmark_left_header {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  margin-bottom: 0.75rem;
}

.landmark_left_footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 0.75rem;
}

.landmark_right_title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 700;
  margin-bottom: 0.75rem;
}

.landmark_picker_card {
  margin-bottom: 0.75rem;
}

.landmark_picker_title {
  font-weight: 600;
  margin-bottom: 0.5rem;
}

.landmark_picker_iframe {
  width: 100%;
  height: 12.5rem;
  border: 1px solid var(--el-border-color);
  border-radius: 0.5rem;
}

.landmark_picker_box {
  position: relative;
  width: 100%;
}

.landmark_picker_fallback {
  position: absolute;
  inset: 0;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color);
  border-radius: 0.5rem;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.landmark_picker_fallback_image {
  width: 100%;
  flex: 1;
}

.landmark_picker_fallback_text {
  padding: 0.5rem 0.75rem;
  font-size: 0.9rem;
  color: var(--el-text-color-secondary);
  border-top: 1px solid var(--el-border-color);
  background: var(--el-bg-color);
}

.landmark_form {
  margin-top: 0.25rem;
}

.landmark_lnglat {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.landmark_lnglat_item {
  margin-bottom: 0;
}

.landmark_form_actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 0.75rem;
}
</style>
