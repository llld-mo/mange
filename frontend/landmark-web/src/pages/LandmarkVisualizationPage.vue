<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import * as echarts from 'echarts'
import { ElMessage } from 'element-plus'

import { use_landmark_store } from '@/stores/landmark_store'
import type { Landmark_item } from '@/types/landmark'

const landmark_store = use_landmark_store()
const chart_el_ref = ref<HTMLDivElement>()
const chart_instance = ref<echarts.ECharts | null>(null)
const resize_observer = ref<ResizeObserver | null>(null)
const map_loading = ref(false)
const map_load_error = ref(false)

/**
 * 加载中国地图 GeoJSON 并注册给 ECharts
 * 说明：若网络不可用，将无法加载地图数据，此时页面会展示空状态
 */
const load_china_map = async () => {
  map_loading.value = true
  map_load_error.value = false
  try {
    const response = await fetch('https://geo.datav.aliyun.com/areas_v3/bound/100000.json')
    if (!response.ok) {
      throw new Error('地图数据加载失败')
    }
    const geo_json = (await response.json()) as unknown
    echarts.registerMap('china', geo_json as any)
  } catch {
    map_load_error.value = true
    throw new Error('中国地图数据需要联网加载，请检查网络后重试')
  } finally {
    map_loading.value = false
  }
}

const build_series = (landmark_list: Landmark_item[]) => {
  return [
    {
      name: '地标',
      type: 'effectScatter',
      coordinateSystem: 'geo',
      data: landmark_list.map((item) => ({
        name: `${item.province}${item.city}`,
        value: [item.lng, item.lat, 1],
        address: item.address,
      })),
      symbolSize: 10,
      showEffectOn: 'render',
      rippleEffect: { brushType: 'stroke' },
      itemStyle: { color: '#409EFF' },
    },
  ] as echarts.EChartsOption['series']
}

const render_chart = async () => {
  if (!chart_el_ref.value) return
  if (!chart_instance.value) {
    chart_instance.value = echarts.init(chart_el_ref.value)
  }

  const landmark_list = await landmark_store.fetch_landmark_all()

  const option: echarts.EChartsOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      formatter: (params) => {
        const data = (params as unknown as { data?: { name?: string; address?: string } }).data
        const name_text = data?.name ?? ''
        const address_text = data?.address ?? ''
        return `${name_text}<br/>${address_text}`
      },
    },
    geo: {
      map: 'china',
      roam: true,
      label: { show: false },
      itemStyle: {
        areaColor: '#e8f0ff',
        borderColor: '#9db3d6',
      },
      emphasis: {
        itemStyle: { areaColor: '#cfe1ff' },
      },
    },
    series: build_series(landmark_list),
  }

  chart_instance.value.setOption(option)
}

onMounted(async () => {
  try {
    await load_china_map()
    await render_chart()
  } catch (error) {
    ElMessage.error((error as Error)?.message || '渲染失败')
  }

  if (chart_el_ref.value) {
    resize_observer.value = new ResizeObserver(() => {
      chart_instance.value?.resize()
    })
    resize_observer.value.observe(chart_el_ref.value)
  }
})

onUnmounted(() => {
  resize_observer.value?.disconnect()
  resize_observer.value = null
  chart_instance.value?.dispose()
  chart_instance.value = null
})
</script>

<template>
  <el-card shadow="never" class="visual_card">
    <div class="visual_title">地标可视化</div>
    <el-skeleton v-if="map_loading" animated>
      <template #template>
        <el-skeleton-item variant="rect" class="visual_skeleton" />
      </template>
    </el-skeleton>
    <el-empty v-else-if="map_load_error" description="地图数据加载失败，请检查网络后刷新页面" />
    <div v-else ref="chart_el_ref" class="visual_chart" />
  </el-card>
</template>

<style scoped lang="scss">
.visual_card {
  border-radius: 0.75rem;
}

.visual_title {
  font-weight: 700;
  margin-bottom: 0.75rem;
}

.visual_chart {
  width: 100%;
  height: calc(100vh - 8.5rem);
  min-height: 26rem;
}

.visual_skeleton {
  width: 100%;
  height: calc(100vh - 8.5rem);
  min-height: 26rem;
  border-radius: 0.75rem;
}
</style>
