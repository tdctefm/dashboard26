<script setup>
import { createEarthScene } from './earthScene.js'

const props = defineProps({
  // 地球标签：[{ name, value, lat, lng }]
  markers: { type: Array, default: () => [] },
})

const host = ref(null)
let scene = null

onMounted(() => {
  scene = createEarthScene(host.value, props.markers)
})

watch(
  () => props.markers,
  (markers) => {
    if (scene) scene.setMarkers(markers)
  },
  { deep: true }
)

onUnmounted(() => {
  if (scene) scene.dispose()
  scene = null
})
</script>

<template>
  <div ref="host" class="earth-scene"></div>
</template>

<style>
/* 非 scoped：标签节点由 earthScene.js 动态创建，需要 .earth-scene 前缀全局命中 */
.earth-scene {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  /* 父级 .page_box_factory 为 pointer-events: none，这里恢复以便拖拽地球 */
  pointer-events: auto;
  /* background: linear-gradient(170deg, #060c1d 0%, #081127 46%, #030814 100%); */
  background: radial-gradient(51.77% 51.77% at 50% 50%, #1C2A54 0%, #050B1E 100%);


}

.earth-scene > canvas {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: none;
}

.earth-scene > canvas:active {
  cursor: grabbing;
}

.earth-scene .earth-labels {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
}

.earth-scene .earth-marker {
  position: absolute;
  left: 0;
  top: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 7px 12px 8px;
  border-radius: 6px;
  background: rgba(42, 70, 154, 0.92);
  border: 1px solid rgba(122, 158, 255, 0.18);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.35);
  color: #f4f8ff;
  white-space: nowrap;
  pointer-events: none;
  will-change: transform, opacity;
}

.earth-scene .earth-marker-value {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: 0.2px;
}

.earth-scene .earth-marker-name {
  font-size: 11px;
  line-height: 1.2;
  color: rgba(210, 224, 255, 0.78);
}
</style>
