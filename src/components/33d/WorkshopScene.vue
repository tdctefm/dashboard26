<script setup>
import { createWorkshopScene } from './workshopScene.js'

// 3D 场景控件与场景内 DOM 文案（工位名 / 区域标签 / 悬停提示）均走 i18n
const { t, locale } = useI18n()

// 场景内工位 id → 语言包路径（与 workshopScene.js 中 addStation 的 id 一一对应）
const STATION_KEYS = {
  'FB-01': 'workshop.stations.fabricStorage',
  'ST-01': 'workshop.stations.sewingLineA',
  'ST-02': 'workshop.stations.sewingLineB',
  'CT-01': 'workshop.stations.smartCutter1',
  'CT-02': 'workshop.stations.smartCutter2',
  'CT-03': 'workshop.stations.smartCutter3',
  'CT-04': 'workshop.stations.smartCutter4',
  'CT-05': 'workshop.stations.smartCutter5',
  'PK-01': 'workshop.stations.packing',
  'FG-01': 'workshop.stations.finishedBuffer',
  'CR-01': 'workshop.stations.controlRoom',
  'LD-01': 'workshop.stations.loadingDock',
}
const ZONE_KEYS = {
  controlRoom: 'workshop.zones.controlRoom',
  fabricStorage: 'workshop.zones.fabricStorage',
  hangingSewing: 'workshop.zones.hangingSewing',
  smartCutting: 'workshop.zones.smartCutting',
  finishedBuffer: 'workshop.zones.finishedBuffer',
  packing: 'workshop.zones.packing',
}

// 按当前语言生成场景内 DOM 文案，注入 workshopScene
function sceneTexts() {
  return {
    stations: Object.fromEntries(Object.entries(STATION_KEYS).map(([id, key]) => [id, t(key)])),
    tip: {
      running: t('workshop.tip.running'),
      halted: t('workshop.tip.halted'),
      todayOutput: t('workshop.tip.todayOutput'),
      currentProduct: t('workshop.tip.currentProduct'),
    },
    zones: Object.fromEntries(Object.entries(ZONE_KEYS).map(([id, key]) => [id, t(key)])),
  }
}

const props = defineProps({
  fullscreen: { type: Boolean, default: false },
  // 当前工厂各工位展示数据（data.js factoryDetails[id].workshop）
  stations: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['select', 'halted', 'toggle-fullscreen'])

const host = ref(null)
const autoOn = ref(false)
let scene = null

onMounted(() => {
  scene = createWorkshopScene(host.value, {
    onSelect: (station) => emit('select', station),
    onHalted: (station, halted) => emit('halted', station, halted),
    stations: props.stations,
    texts: sceneTexts(),
  })
  if (props.fullscreen) scene.setFullscreen(true)
})

// 切换语言时刷新场景内 DOM 文案（区域标签立即更新，悬停提示通过 renderTip 重绘）
watch(locale, () => {
  if (scene) scene.setTexts(sceneTexts())
})

// 全屏切换时同步镜头取景：全屏下镜头居中并略微推近放大
watch(
  () => props.fullscreen,
  (val) => {
    if (scene) scene.setFullscreen(val)
  }
)

// 切换工厂时同步各工位展示数据（今日完成数量 / 当前加工产品）
watch(
  () => props.stations,
  (val) => {
    if (scene) scene.setStations(val)
  },
  { deep: true }
)

onUnmounted(() => {
  if (scene) scene.dispose()
  scene = null
})

function resetView() {
  if (scene) scene.resetView()
}
function zoomIn() {
  if (scene) scene.zoomBy(0.82)
}
function zoomOut() {
  if (scene) scene.zoomBy(1.22)
}
function toggleAuto() {
  if (scene) autoOn.value = scene.toggleAuto()
}
</script>

<template>
  <div ref="host" class="workshop-scene" :class="{ 'is-fullscreen': props.fullscreen }">
    <div class="workshop-controls">
      <button
        type="button"
        class="workshop-ctrl workshop-ctrl--circle"
        :title="props.fullscreen ? t('scene.showCards') : t('scene.hideCards')"
        :aria-label="props.fullscreen ? t('scene.showCards') : t('scene.hideCards')"
        @click="emit('toggle-fullscreen')"
      >
        <svg
          v-if="!props.fullscreen"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M14 4h6v6M20 4l-6.5 6.5M10 20H4v-6M4 20l6.5-6.5" />
        </svg>
        <svg
          v-else
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M20 10h-6V4M14 10l6-6M4 14h6v6M10 14l-6 6" />
        </svg>
      </button>
      <button type="button" class="workshop-ctrl" :title="t('scene.resetView')" @click="resetView">{{ t('scene.reset') }}</button>
      <button type="button" class="workshop-ctrl workshop-ctrl--circle" :title="t('scene.zoomIn')" :aria-label="t('scene.zoomIn')" @click="zoomIn">
        <i class="ri-add-line"></i>
      </button>
      <button type="button" class="workshop-ctrl workshop-ctrl--circle" :title="t('scene.zoomOut')" :aria-label="t('scene.zoomOut')" @click="zoomOut">
        <i class="ri-subtract-line"></i>
      </button>
      <button
        type="button"
        class="workshop-ctrl"
        :class="{ 'is-off': !autoOn }"
        :title="t('scene.toggleAuto')"
        @click="toggleAuto"
      >{{ t('scene.auto') }}</button>
    </div>
  </div>
</template>

<style>
.workshop-scene {
  --vig: rgba(0, 0, 0, 0.72);
  --sky-a: #131a24;
  --sky-b: #0b1017;
  --sky-c: #04060a;
  --sun: rgba(104, 124, 255, 0.30);
  --cool: rgba(24, 132, 152, 0.22);
  --beam: rgba(126, 146, 255, 0.16);
  --floor: rgba(88, 108, 190, 0.20);

  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: auto;
  background:
    radial-gradient(680px 470px at 46% 44%, var(--floor) 0%, rgba(255, 255, 255, 0) 66%),
    radial-gradient(940px 560px at 4% -10%, var(--sun) 0%, rgba(255, 255, 255, 0) 60%),
    radial-gradient(860px 580px at 106% 108%, var(--cool) 0%, rgba(255, 255, 255, 0) 62%),
    linear-gradient(168deg, var(--sky-a) 0%, var(--sky-b) 52%, var(--sky-c) 100%);
}

.workshop-scene::before {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
  background: radial-gradient(circle at 50% 50%, transparent 50%, var(--vig) 100%);
}

.workshop-scene::after {
  content: "";
  position: absolute;
  inset: -20%;
  pointer-events: none;
  z-index: 2;
  background:
    linear-gradient(118deg, transparent 24%, var(--beam) 34%, transparent 46%),
    linear-gradient(118deg, transparent 52%, rgba(255, 255, 255, 0.16) 60%, transparent 70%);
  opacity: 1;
  will-change: transform;
  animation: workshop-beamdrift 16s ease-in-out infinite alternate;
}

@keyframes workshop-beamdrift {
  from { transform: translate3d(-2.2%, -1.4%, 0) scale(1.02); }
  to { transform: translate3d(2.4%, 1.6%, 0) scale(1.06); }
}

.workshop-scene > canvas {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: block;
  width: 100%;
  height: 100%;
  outline: none;
  cursor: grab;
  touch-action: none;
}

.workshop-scene > canvas:active {
  cursor: grabbing;
}

.workshop-scene .workshop-overlay {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
}

.workshop-scene .workshop-zlabel {
  position: absolute;
  transform: translate(-50%, -50%);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 13px 8px 11px;
  border-radius: 7px;
  background: rgba(21, 23, 29, 0.7);
  color: #f4f6f8;
  font-size: 11px;
  line-height: 1;
  font-weight: 500;
  letter-spacing: 0.2px;
  white-space: nowrap;
  will-change: opacity;
}

.workshop-scene .workshop-zlabel::before {
  content: "";
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #cdf24b;
  box-shadow: 0 0 6px rgba(205, 242, 75, 0.7);
  flex: none;
}

.workshop-scene .workshop-tip {
  position: absolute;
  z-index: 4;
  min-width: 300px;
  padding: 12px 16px 15px;
  border-radius: 10px;
  background: #2849a0;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
  color: #bdc9ed;
  font-size: 12px;
  line-height: 1.4;
  white-space: nowrap;
  pointer-events: none;
  transform: translate(14px, -50%);
  opacity: 0;
  transition: opacity 0.16s;
}

.workshop-scene .workshop-tip.on {
  opacity: 1;
}

.workshop-scene .workshop-tip-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
  line-height: 1;
}

.workshop-scene .workshop-tip-id {
  padding: 6px 9px;
  border-radius: 6px;
  background: #315ac0;
  color: #f7faff;
  font-size: 10px;
  font-weight: 500;
  line-height: 1;
}

.workshop-scene .workshop-tip-name {
  color: #f7faff;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.2px;
}

.workshop-scene .workshop-tip-status {
  margin-left: 4px;
  padding: 6px 9px;
  border-radius: 6px;
  background: #414141;
  color: #d9ed4e;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
}

.workshop-scene .workshop-tip-row {
  margin-top: 6px;
  color: #bdc9ed;
  font-size: 12px;
}

.workshop-scene .workshop-tip-row.is-strong {
  color: #f7faff;
  font-weight: 600;
}

.workshop-scene .workshop-controls {
  position: absolute;
  left: 0.5rem;
  bottom: 3.3rem;
  z-index: 4;
  display: flex;
  align-items: center;
  gap: 10px;
  pointer-events: auto;
  transition: bottom 0.35s ease;
}

.workshop-scene.is-fullscreen .workshop-controls {
  bottom: 0.5rem;
}

.workshop-scene .workshop-ctrl {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 40px;
  min-width: 40px;
  padding: 0 15px;
  border: 0;
  border-radius: 999px;
  background: #353a48;
  color: #f7faff;
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  transition: background 0.2s ease, color 0.2s ease;
}

.workshop-scene .workshop-ctrl:hover {
  background: #444b5c;
}

.workshop-scene .workshop-ctrl:active {
  background: #2c313d;
}

.workshop-scene .workshop-ctrl--circle {
  width: 40px;
  padding: 0;
  border-radius: 50%;
}

.workshop-scene .workshop-ctrl--circle i {
  font-size: 16px;
}

.workshop-scene .workshop-ctrl svg {
  display: block;
  width: 16px;
  height: 16px;
}

.workshop-scene .workshop-ctrl.is-off {
  background: rgba(53, 58, 72, 0.55);
  color: rgba(247, 250, 255, 0.08);
}

.workshop-scene .workshop-ctrl.is-off:hover {
  background: #444b5c;
  color: #f7faff;
}
</style>
