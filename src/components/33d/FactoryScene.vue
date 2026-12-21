<script setup>
import { createFactoryScene } from './factoryScene.js'

const props = defineProps({
  fullscreen: { type: Boolean, default: false },
  cards: { type: Array, default: () => [] },
  // 可点击的建筑 id 列表（如 ['Y-01']），点击后触发 open-building 事件
  clickableIds: { type: Array, default: () => [] },
})
const emit = defineEmits(['toggle-fullscreen', 'open-building'])

const host = ref(null)
const autoOn = ref(true)
let scene = null

onMounted(() => {
  scene = createFactoryScene(host.value, props.cards, {
    clickableIds: props.clickableIds,
    onBuildingClick: (id) => emit('open-building', id),
  })
})

watch(
  () => props.fullscreen,
  (on) => {
    if (scene) scene.setFullscreen(on)
  }
)

watch(
  () => props.cards,
  (cards) => {
    if (scene) scene.setCards(cards)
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
  <div ref="host" class="factory-scene" :class="{ 'is-fullscreen': fullscreen }">
    <div class="factory-controls">
      <button
        type="button"
        class="factory-ctrl factory-ctrl--circle"
        :title="fullscreen ? 'Show cards' : 'Hide cards'"
        :aria-label="fullscreen ? 'Show cards' : 'Hide cards'"
        @click="emit('toggle-fullscreen')"
      >
        <svg
          v-if="!fullscreen"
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
      <button type="button" class="factory-ctrl" title="Reset view" @click="resetView">Reset</button>
      <button type="button" class="factory-ctrl factory-ctrl--circle" title="Zoom in" aria-label="Zoom in" @click="zoomIn">
        <i class="ri-add-line"></i>
      </button>
      <button type="button" class="factory-ctrl factory-ctrl--circle" title="Zoom out" aria-label="Zoom out" @click="zoomOut">
        <i class="ri-subtract-line"></i>
      </button>
      <button
        type="button"
        class="factory-ctrl"
        :class="{ 'is-off': !autoOn }"
        title="Toggle auto tour"
        @click="toggleAuto"
      >Auto</button>
    </div>
  </div>
</template>

<!--
  不使用 scoped：canvas 由 factoryScene.js 动态 append，拿不到 scoped 的 data-v 属性；
  所有规则以 .factory-scene 开头限定作用域，px 交由 postcss-pxtorem 统一换算为 rem。
-->
<style>
.factory-scene {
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
  pointer-events: auto; /* 父级 .page_box_factory 为 none，这里恢复自身与画布的指针事件 */
  background:
    radial-gradient(680px 470px at 46% 44%, var(--floor) 0%, rgba(255, 255, 255, 0) 66%),
    radial-gradient(940px 560px at 4% -10%, var(--sun) 0%, rgba(255, 255, 255, 0) 60%),
    radial-gradient(860px 580px at 106% 108%, var(--cool) 0%, rgba(255, 255, 255, 0) 62%),
    linear-gradient(168deg, var(--sky-a) 0%, var(--sky-b) 52%, var(--sky-c) 100%);
}

.factory-scene::before {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
  background: radial-gradient(circle at 50% 50%, transparent 50%, var(--vig) 100%);
}

.factory-scene::after {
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
  animation: factory-beamdrift 16s ease-in-out infinite alternate;
}

@keyframes factory-beamdrift {
  from { transform: translate3d(-2.2%, -1.4%, 0) scale(1.02); }
  to { transform: translate3d(2.4%, 1.6%, 0) scale(1.06); }
}

.factory-scene > canvas {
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

.factory-scene > canvas:active {
  cursor: grabbing;
}

.factory-scene .factory-labels {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
}

.factory-scene .factory-label {
  position: absolute;
  left: 0;
  top: 0;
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
  will-change: transform;
  /* box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35); */
}

.factory-scene .factory-label::before {
  content: "";
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #cdf24b;
  box-shadow: 0 0 6px rgba(205, 242, 75, 0.7);
  flex: none;
}

/* 可点击建筑对应的悬浮标签：本身可点，悬停高亮 */
.factory-scene .factory-label.is-clickable {
  pointer-events: auto;
  cursor: pointer;
  transition: background 0.2s ease;
}

.factory-scene .factory-label.is-clickable:hover {
  background: rgba(40, 73, 160, 0.92);
}

.factory-scene .factory-card {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 2;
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
  will-change: transform;
}

.factory-scene .factory-card-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
  line-height: 1;
}

.factory-scene .factory-card-id {
  padding: 6px 9px;
  border-radius: 6px;
  background: #315ac0;
  color: #f7faff;
  font-size: 10px;
  font-weight: 500;
  line-height: 1;
}

.factory-scene .factory-card-name {
  color: #f7faff;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.2px;
}

.factory-scene .factory-card-status {
  margin-left: 4px;
  padding: 6px 9px;
  border-radius: 6px;
  background: #414141;
  color: #d9ed4e;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
}

.factory-scene .factory-card-row {
  margin-top: 6px;
  color: #bdc9ed;
  font-size: 12px;
}

.factory-scene .factory-card-row.is-strong {
  color: #f7faff;
  font-weight: 600;
}

.factory-scene .factory-controls {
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

.factory-scene.is-fullscreen .factory-controls {
  bottom: 0.5rem;
}

.factory-scene .factory-ctrl {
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

.factory-scene .factory-ctrl:hover {
  background: #444b5c;
}

.factory-scene .factory-ctrl:active {
  background: #2c313d;
}

.factory-scene .factory-ctrl--circle {
  width: 40px;
  padding: 0;
  border-radius: 50%;
}

.factory-scene .factory-ctrl--circle i {
  font-size: 16px;
}

.factory-scene .factory-ctrl svg {
  display: block;
  width: 16px;
  height: 16px;
}

.factory-scene .factory-ctrl.is-off {
  background: rgba(53, 58, 72, 0.55);
  color: rgba(247, 250, 255, 0.08);
}

.factory-scene .factory-ctrl.is-off:hover {
  background: #444b5c;
  color: #f7faff;
}
</style>
