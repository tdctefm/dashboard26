<script setup>
import {
  linePressureCard,
  recentOrderCard,
  productionLineCard,
  energyMixCard,
  todayOrders,
  productionStatus,
  qualityCard,
  factoryCards,
} from '@/views/data'
import FactoryScene from '@/components/33d/FactoryScene.vue'

// 无障碍标签等界面外壳文案走 i18n
const { t } = useI18n()

// 3D 场景里允许点击的建筑 id（对应 data.js 中有 3D 建筑的 6 个工厂）；
// 点击后通过 open-building 事件交给外层 index.vue 切换到 Production 画面
const clickableBuildingIds = ['Y-01', 'Y-02', 'Y-03', 'Y-04', 'Y-05', 'Y-06']
const emit = defineEmits(['open-building'])
function openBuilding(id) {
  emit('open-building', id)
}

// 3D 建筑蓝色卡片数据：data.js 只存 key，这里按当前语言拼出显示文案；
// computed 依赖 locale，切换语言后重新求值，经 FactoryScene 的 watch 重绘卡片
const factoryCardsData = computed(() =>
  factoryCards.map((c) => ({
    ...c,
    name: t('factories.cardName', { name: t(c.nameKey) }),
    status: t(c.statusKey),
    output: `${c.outputValue} ${t(c.outputUnitKey)}`,
    outputLabel: t('scene.card.output'),
    saturationLabel: t('scene.card.saturation'),
    linesLabel: t('scene.card.lines'),
  }))
)

// 全屏：隐藏 / 显示页面全部卡片（由 3D 场景内的全屏按钮切换）
const fullscreen = ref(false)
const hidingCards = ref(false)
let hideCardsTimer = null
const HIDE_CARDS_MS = 50

function toggleFullscreen() {
  clearTimeout(hideCardsTimer)
  hideCardsTimer = null
  if (fullscreen.value || hidingCards.value) {
    fullscreen.value = false
    hidingCards.value = false
    return
  }
  // 先播卡片向下淡出，再进入全屏隐藏；显示时由 cardRise 重新渐入
  hidingCards.value = true
  hideCardsTimer = setTimeout(() => {
    fullscreen.value = true
    hidingCards.value = false
    hideCardsTimer = null
  }, HIDE_CARDS_MS)
}

onUnmounted(() => {
  clearTimeout(hideCardsTimer)
})

// 进场动画开关：首帧渲染 0%，下一帧切真实值触发条宽过渡
const stageReady = ref(false)
onMounted(() => {
  requestAnimationFrame(() => { stageReady.value = true })
  setTimeout(() => { stageReady.value = true }, 300)
})

// 行内联变量：条宽百分比 / 填充色渐变 / 逐行延迟，均为数据驱动，故走 style 绑定
function barStyle(row, index) {
  return {
    '--pct': `${stageReady.value ? row.value : 0}%`,
    '--delay': `${index * 80}ms`,
    '--bar-color': `linear-gradient(90deg, ${row.color[0]}, ${row.color[1]})`,
  }
}

// Category 卡：条宽 = 已完成件数 / 总件数，同样走 --pct / --delay / --bar-color 变量
function ratioBarStyle(row, index) {
  const pct = row.count ? (row.completed / row.count) * 100 : 0
  return {
    '--pct': `${stageReady.value ? pct : 0}%`,
    '--delay': `${index * 80}ms`,
    '--bar-color': `linear-gradient(90deg, ${row.color[0]}, ${row.color[1]})`,
  }
}

// 质量卡圆柱：液面高度 / 渐变色 / 液面高光色 / 逐列延迟
function qualityStyle(item, index) {
  return {
    '--pct': `${stageReady.value ? item.value : 0}%`,
    '--delay': `${index * 80}ms`,
    '--liquid': `linear-gradient(180deg, ${item.liquid[0]}, ${item.liquid[1]})`,
    '--surface': item.surface,
  }
}

// 能耗卡环形仪表：进度数值（由 @property 注册为可过渡）+ 弧上三段渐变色 + 逐环延迟
function energyStyle(item, index) {
  return {
    '--energy-p': stageReady.value ? item.value : 0,
    '--delay': `${index * 120}ms`,
    '--arc-start-color': item.colors[0],
    '--arc-mid-color': item.colors[1],
    '--arc-tip-color': item.colors[2],
  }
}

// 订单卡胶囊柱：高度按 value / 最大值 占满柱区，逐列错峰进场
const orderMaxValue = Math.max(...recentOrderCard.items.map((it) => it.value))

function orderStyle(item, index) {
  return {
    '--h': `${stageReady.value ? (item.value / orderMaxValue) * 100 : 0}%`,
    '--delay': `${index * 60}ms`,
  }
}

// 订单卡折线/面积：坐标系 viewBox 0 0 700 100，x 对齐各柱中心（首尾即第一根 / 最后一根柱子，不向两侧延伸）；
// 折线纵向只落在 33%~75% 区间（不贴柱顶），还原设计稿中折线浮在柱子中上部的观感
const ORDER_VB = { width: 700, height: 100, lineTop: 33, lineBottom: 75 }

const orderLineCoords = computed(() => {
  const items = recentOrderCard.items
  const values = items.map((it) => it.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  return items.map((it, i) => ({
    x: ((i + 0.5) / items.length) * ORDER_VB.width,
    y: ORDER_VB.lineBottom - ((it.value - min) / range) * (ORDER_VB.lineBottom - ORDER_VB.lineTop),
  }))
})

const orderLinePoints = computed(() =>
  orderLineCoords.value.map((p) => `${p.x},${p.y}`).join(' ')
)

const orderAreaPoints = computed(() => {
  const coords = orderLineCoords.value
  const first = coords[0]
  const last = coords[coords.length - 1]
  // 面积底边只闭合到首尾柱子的 x，不铺到画布两侧
  return `${orderLinePoints.value} ${last.x},${ORDER_VB.height} ${first.x},${ORDER_VB.height}`
})

// 产线压力卡：轮播切换工厂 + SVG 弧形仪表
// 角度约定：0deg = 顶部，顺时针为正；半圆弧从左侧 270deg 起顺时针扫 180deg 到右侧 90deg
const LP_GAUGE = { cx: 160, cy: 140, r: 100, start: 270, sweep: 180 }

function lpPolar(radius, deg) {
  const rad = (deg * Math.PI) / 180
  return [LP_GAUGE.cx + radius * Math.sin(rad), LP_GAUGE.cy - radius * Math.cos(rad)]
}

function lpArcPath(radius) {
  const [sx, sy] = lpPolar(radius, LP_GAUGE.start)
  const [ex, ey] = lpPolar(radius, LP_GAUGE.start + LP_GAUGE.sweep)
  // 正好半圆，large-arc-flag = 0、sweep-flag = 1（顺时针）
  return `M ${sx} ${sy} A ${radius} ${radius} 0 0 1 ${ex} ${ey}`
}

const lpTrackPath = lpArcPath(LP_GAUGE.r)
const lpTickPath = lpArcPath(LP_GAUGE.r - 21)

// 轮播状态：默认选中 Gert（index 1，60%），与设计稿一致
const lpIndex = ref(1)
const lpActive = computed(() => linePressureCard.items[lpIndex.value])
// 状态由数值推导：超过 90 视为拥挤
const lpDanger = computed(() => lpActive.value.value > 90)
const lpStatus = computed(() => t(lpDanger.value ? 'common.status.congested' : 'common.status.normal'))
// 未进场时进度为 0，下一帧切真实值触发弧长 / 圆点过渡
const lpProgress = computed(() => (stageReady.value ? lpActive.value.value / 100 : 0))

const lpGaugeStyle = computed(() => {
  const p = lpProgress.value
  return {
    '--lp-p': p,
    '--lp-angle': `${LP_GAUGE.start + p * LP_GAUGE.sweep}deg`,
  }
})

const LP_INTERVAL = 4000
let lpTimer = null

function stopLpTimer() {
  if (lpTimer) {
    clearInterval(lpTimer)
    lpTimer = null
  }
}

function startLpTimer() {
  stopLpTimer()
  lpTimer = setInterval(() => {
    lpIndex.value = (lpIndex.value + 1) % linePressureCard.items.length
  }, LP_INTERVAL)
}

// 手动切换（箭头 / 点图例）后重置自动轮播计时，避免刚点完立刻被切走
function selectLp(index) {
  lpIndex.value = index
  startLpTimer()
}

function stepLp(delta) {
  const len = linePressureCard.items.length
  selectLp((lpIndex.value + delta + len) % len)
}

onMounted(startLpTimer)
onUnmounted(stopLpTimer)
</script>



<template>
    <div class="page_box_factory" :class="{ is_fullscreen: fullscreen, is_hiding_cards: hidingCards }">
              <FactoryScene
                :fullscreen="fullscreen"
                :cards="factoryCardsData"
                :clickable-ids="clickableBuildingIds"
                @toggle-fullscreen="toggleFullscreen"
                @open-building="openBuilding"
              />
              <div class="page_card">
                <div class="card_data">
                  <p>{{ t(linePressureCard.labelKey) }}</p>
                  <h2>{{ t('factories.cardName', { name: t(lpActive.nameKey) }) }}</h2>
                  <div class="chart_linePressure" :class="{ 'chart_linePressure--danger': lpDanger }">
                    <div class="lp_stage">
                      <button
                        type="button"
                        class="lp_arrow lp_arrow--prev"
                        :aria-label="t('factory.prev')"
                        @click="stepLp(-1)"
                      >
                        <i class="ri-arrow-left-s-line"></i>
                      </button>
                      <svg class="lp_gauge" viewBox="44 24 232 156" :style="lpGaugeStyle" aria-hidden="true">
                        <defs>
                          <linearGradient id="lp_arc_grad" x1="0" y1="1" x2="1" y2="0">
                            <stop class="lp_stop_from" offset="0%" />
                            <stop class="lp_stop_to" offset="100%" />
                          </linearGradient>
                        </defs>
                        <path class="lp_track" :d="lpTrackPath" stroke-width="18" />
                        <path class="lp_ticks" :d="lpTickPath" stroke-width="2" />
                        <path
                          class="lp_arc"
                          :d="lpTrackPath"
                          pathLength="1"
                          stroke="url(#lp_arc_grad)"
                          stroke-width="18"
                        />
                        <g class="lp_knob">
                          <circle
                            :cx="LP_GAUGE.cx"
                            :cy="LP_GAUGE.cy - LP_GAUGE.r"
                            r="11"
                            class="lp_knob_halo"
                          />
                          <circle
                            :cx="LP_GAUGE.cx"
                            :cy="LP_GAUGE.cy - LP_GAUGE.r"
                            r="5"
                            class="lp_knob_dot"
                          />
                        </g>
                        <text class="lp_limit" x="62" y="174" font-size="16" fill="#8FA0D4" text-anchor="middle">0%</text>
                        <text class="lp_limit" x="258" y="174" font-size="16" fill="#8FA0D4" text-anchor="middle">100%</text>
                      </svg>
                      <div class="lp_center">
                        <span class="lp_percent">{{ lpActive.value }}%</span>
                        <span class="lp_status">{{ lpStatus }}</span>
                      </div>
                      <button
                        type="button"
                        class="lp_arrow lp_arrow--next"
                        :aria-label="t('factory.next')"
                        @click="stepLp(1)"
                      >
                        <i class="ri-arrow-right-s-line"></i>
                      </button>
                    </div>
                    <ul class="lp_legend">
                      <li
                        v-for="(item, i) in linePressureCard.items"
                        :key="item.id"
                        class="lp_legend_item"
                        :class="{ 'lp_legend_item--active': i === lpIndex }"
                        @click="selectLp(i)"
                      >
                        <i class="lp_dot"></i>{{ t(item.nameKey) }}
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              <div class="page_card">
                <div class="card_data">
                  <p>{{ t(recentOrderCard.labelKey) }}</p>
                  <h2>{{ t(recentOrderCard.titleKey) }}</h2>
                  <div class="chart_orderdata" :class="{ is_ready: stageReady }">
                    <ul class="order_list">
                      <li
                        v-for="(item, i) in recentOrderCard.items"
                        :key="item.dayKey"
                        class="order_item"
                        :style="orderStyle(item, i)"
                      >
                        <div class="order_barzone">
                          <div class="order_barwrap">
                            <span class="order_value">{{ item.value }}</span>
                            <div class="order_bar" :class="{ 'order_bar--dark': i % 2 === 1 }"></div>
                          </div>
                        </div>
                        <span class="order_day">{{ t(item.dayKey) }}</span>
                      </li>
                    </ul>
                    <svg
                      class="order_line"
                      :viewBox="`0 0 ${ORDER_VB.width} ${ORDER_VB.height}`"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id="order_area_grad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stop-color="#45D3E0" stop-opacity="0.55" />
                          <stop offset="55%" stop-color="#45D3E0" stop-opacity="0.12" />
                          <stop offset="100%" stop-color="#45D3E0" stop-opacity="0" />
                        </linearGradient>
                      </defs>
                      <polygon class="order_area" :points="orderAreaPoints" fill="url(#order_area_grad)" />
                      <polyline
                        class="order_line_polyline"
                        :points="orderLinePoints"
                        pathLength="1"
                        vector-effect="non-scaling-stroke"
                      />
                    </svg>
                  </div>
                </div>
              </div>
              <div class="page_card">
                <div class="card_data">
                  <p>{{ t(productionLineCard.labelKey) }}</p>
                  <h2>{{ t(productionLineCard.titleKey) }}</h2>
                  <div class="chart_category">
                    <ul class="category_list">
                      <li
                        v-for="(we, i) in productionLineCard.rows"
                        :key="we.labelKey"
                        class="category_item"
                        :style="ratioBarStyle(we, i)"
                      >
                        <div class="category_top">
                          <p class="category_name">{{ t(we.labelKey) }}</p>
                          <span class="category_value">{{ we.count }} <i>/</i> {{ we.completed }}</span>
                        </div>
                        <div class="category_track">
                          <div class="category_fill"></div>
                        </div>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
              <div class="page_card">
                <div class="card_data">
                  <p>{{ t(energyMixCard.labelKey) }}</p>
                  <h2>{{ t(energyMixCard.titleKey) }}</h2>
                  <div class="chart_energy">
                    <ul class="energy_list">
                      <li
                        v-for="(item, i) in energyMixCard.items"
                        :key="item.labelKey"
                        class="energy_item"
                        :style="energyStyle(item, i)"
                      >
                        <div class="energy_gauge">
                          <div class="energy_ring">
                            <div class="energy_arc"></div>
                          </div>
                          <span class="energy_value">{{ item.value }}%</span>
                        </div>
                        <p class="energy_label">{{ t(item.labelKey) }}</p>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              <div class="page_right">

                <div class="card_today">
                  <p>{{ t(todayOrders.labelKey) }}</p>
                  <h2>{{ todayOrders.total }} <button>{{ todayOrders.trend }} <i class="ri-arrow-up-line"></i></button></h2>
                  <div><span :style="{ color: todayOrders.deltaColor }">{{ todayOrders.delta }} </span> <span> {{ t(todayOrders.deltaLabelKey) }}</span></div>
                </div>

                <div class="card_Status">
                  <p>{{ t(productionStatus.labelKey) }}</p>
                  <h2>{{ t(productionStatus.stateKey) }}</h2>
                  <div class="chart_status">
                    <div class="status_head">
                      <span>{{ t(productionStatus.head.stagesKey) }}</span>
                      <span>{{ t(productionStatus.head.progressKey) }}</span>
                    </div>
                    <ul class="stage_list">
                      <li
                        v-for="(row, i) in productionStatus.rows"
                        :key="row.labelKey"
                        class="stage_item"
                        :style="barStyle(row, i)"
                      >
                        <div class="stage_top">
                          <p class="stage_name">{{ t(row.labelKey) }}</p>
                          <span class="stage_value">{{ row.value }}%</span>
                        </div>
                        <p class="stage_desc">{{ t(row.descKey) }}</p>
                        <div class="stage_track">
                          <div class="stage_fill"></div>
                        </div>
                      </li>
                    </ul>
                  </div>
                </div>

                <div class="card_data">
                  <p>{{ t(qualityCard.labelKey) }}</p>
                  <h2>{{ t(qualityCard.titleKey) }}</h2>
                  <div class="chart_quality">
                    <ul class="quality_list">
                      <li
                        v-for="(item, i) in qualityCard.items"
                        :key="item.labelKey"
                        class="quality_item"
                        :style="qualityStyle(item, i)"
                      >
                        <span class="quality_value">{{ item.value }}%</span>
                        <div class="quality_tube">
                          <div class="quality_liquid"></div>
                        </div>
                        <p class="quality_label">{{ t(item.labelKey) }}</p>
                      </li>
                    </ul>
                  </div>
                </div>
                
              </div>

          </div>

</template>



<style lang="scss" scoped>

.page_box_factory {
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 20px;                              
  position: relative;
  z-index: 1;
  pointer-events: none;
}


.page_card{
  height: 100%;
  display: flex;
  align-items: flex-end;
}

.page_box_factory.is_fullscreen > .page_card,
.page_box_factory.is_fullscreen .page_right{
  display: none;
}

.page_right{
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 20px;
}



.card_data{
  width: 100%;
  height: 260px;
  border-radius: 12px;
  background: rgba(15, 37, 95, 0.80);
  backdrop-filter: blur(17px);

  padding: 18px 22px;
  pointer-events: auto;
}

.card_data > p{
  color: #AEBFE1;
  font-size: 11px;
}
.card_data > h2{
  font-size: 20px;
  font-weight: 600;
  line-height: 1.5em;
}

.card_today{
  width: 100%;
  height: 116px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 1);
  backdrop-filter: blur(17px);
  pointer-events: auto;

  padding: 14px 22px;
  color: #000000;

  display: flex;
  flex-direction: column;
  justify-content: space-between;

  background-image: url('../../assets/images/1000005789.png');
  background-size: auto 58px;
  background-repeat: no-repeat;
  background-position: bottom right;
}

.card_today p{
  font-size: 11px;
  font-weight: 600;
}
.card_today h2{
  font-size: 23px;
  font-weight: bold;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: -10px;
}
.card_today h2 button{
  padding: 4px 8px;
  border: none;
  border-radius: 3px;
  background: #D9ED4E;
  color: #000000;
  font-weight: bold;
  font-size: 11px;
}

.card_today div{
  font-size: 11px;
  font-weight: bold;
}



.card_Status{
  width: 100%;
  flex: 0.8 1 0;      
  min-height: 0;    
  border-radius: 12px;
  background: rgba(36, 71, 184, 0.8);
  backdrop-filter: blur(17px);
  pointer-events: auto;

  padding: 16px 22px;

  display: flex;
  flex-direction: column;
  
}

.card_Status > p{
  color: #AEBFE1;
  font-size: 11px;
}
.card_Status h2{
  font-size: 20px;
  font-weight: 600;
  line-height: 1.5em;
}


.chart_status{
  margin-top: 18px;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.status_head{
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.25);
}

.stage_list{
  margin: 0;
  padding: 0;
  list-style: none;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
  justify-content: space-evenly;
}

.stage_item{
  flex-shrink: 0;
}

.stage_top{
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
}

.stage_name{
  font-size: 12px;
  font-weight: 600;
  color: #ffffff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.stage_value{
  font-size: 14px;
  font-weight: 600;
  color: #ffffff;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.stage_desc{
  font-size: 10px;
  color: rgba(255, 255, 255, 0.55);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.stage_track{
  height: 6px;
  margin-top: 5px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.15);
  overflow: hidden;
}

.stage_fill{
  height: 100%;
  width: var(--pct, 0%);
  border-radius: 3px;
  background: var(--bar-color);
  transition: width 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) var(--delay, 0ms);
}

.chart_category{
  margin-top: 20px;
}

.category_list{
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.category_top{
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  line-height: 1.1;
}

.category_name{
  font-size: 12px;
  font-weight: 500;
  color: #ffffff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.category_value{
  font-size: 12px;
  font-weight: 600;
  color: #ffffff;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
  white-space: nowrap;
}

.category_value i{
  font-style: normal;
  margin: 0 4px;
  opacity: 0.85;
}

.category_track{
  height: 6px;
  margin-top: 6px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.16);
  overflow: hidden;
}

.category_fill{
  height: 100%;
  width: var(--pct, 0%);
  border-radius: 3px;
  background: var(--bar-color);
  transition: width 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) var(--delay, 0ms);
}

.chart_linePressure{
  --lp-accent: #F2B01E;
  --lp-arc-from: #D9941B;
  --lp-arc-to: #F8BC24;
  --lp-knob: #FFD84A;
  margin-top: 0;
}

.chart_linePressure--danger{
  --lp-accent: #F05B4B;
  --lp-arc-from: #C93225;
  --lp-arc-to: #F4573F;
  --lp-knob: #FF8A7A;
}

.lp_stage{
  position: relative;
}

.lp_gauge{
  display: block;
  width: 190px;
  height: auto;
  margin: 0 auto;
}

.lp_stop_from{
  stop-color: var(--lp-arc-from);
}

.lp_stop_to{
  stop-color: var(--lp-arc-to);
}

.lp_track{
  fill: none;
  stroke: rgb(0 0 0 / 20%);
  stroke-linecap: round;
}

.lp_ticks{
  fill: none;
  stroke: rgba(255, 255, 255, 0.22);
  stroke-dasharray: 1 9;
  stroke-linecap: round;
}

.lp_arc{
  fill: none;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: calc(1 - var(--lp-p, 0));
  transition: stroke-dashoffset 0.9s cubic-bezier(0.22, 0.61, 0.36, 1);
}

.lp_knob{
  transform-box: view-box;
  transform-origin: 68.9655% 89.7436%;
  transform: rotate(var(--lp-angle, 270deg));
  transition: transform 0.9s cubic-bezier(0.22, 0.61, 0.36, 1);
}

.lp_knob_halo{
  fill: var(--lp-knob);
  opacity: 0.35;
}

.lp_knob_dot{
  fill: var(--lp-knob);
}

.lp_limit{
  font-family: inherit;
  font-size: 13px;
  opacity: 0.7;
}

.lp_center{
  position: absolute;
  left: 50%;
  top: 60%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  pointer-events: none;
}

.lp_percent{
  font-size: 20px;
  font-weight: 600;
  line-height: 1.1;
  color: var(--lp-accent);
  font-variant-numeric: tabular-nums;
}

.lp_status{
  font-size: 11px;
  line-height: 1.2;
  color: #ffffff;
}

.lp_arrow{
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  background: transparent;
  color: #ffffff;
  font-size: 20px;
  line-height: 24px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.25s;

  &:hover{
    color: var(--lp-accent);
  }
}

.lp_arrow--prev{
  left: 4px;
}

.lp_arrow--next{
  right: 4px;
}

.lp_legend{
  margin: 12px 0 0;
  padding: 0 0 0 2px;
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  column-gap: 13px;
  row-gap: 2px;
}

.lp_legend_item{
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  line-height: 15px;
  color: rgba(255, 255, 255, 0.9);
  cursor: pointer;
  transition: color 0.25s;
  user-select: none;

  &:hover{
    color: #ffffff;
  }
}

.lp_dot{
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #ffffff;
  transition: background 0.25s;
}

.lp_legend_item--active{
  color: var(--lp-accent);

  .lp_dot{
    background: var(--lp-accent);
  }

  &:hover{
    color: var(--lp-accent);
  }
}

.chart_orderdata{
  position: relative;
  margin-top: 10px;
  height: 168px;
}

.order_list{
  margin: 0;
  padding: 0;
  list-style: none;
  height: 100%;
  display: flex;
}

.order_item{
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.order_value{
  position: absolute;
  left: 50%;
  bottom: calc(100% + 4px);
  transform: translateX(-50%);
  font-size: 11px;
  font-weight: 600;
  line-height: 16px;
  color: #ffffff;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  opacity: 0;
  transition: opacity 0.4s ease 0.25s;
}

.order_barzone{
  width: 100%;
  flex: 1;
  min-height: 0;
  padding-top: 24px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.order_barwrap{
  position: relative;
  width: 100%;
  height: var(--h, 0%);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  transition: height 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) var(--delay, 0ms);
}

.order_bar{
  width: 14px;
  height: 100%;
  border-radius: 7px;
  background: linear-gradient(180deg, #B7C5F8, #8FA2EC);
}

.order_bar--dark{
  background: linear-gradient(180deg, #5B63F0, #363CD8);
}

.order_day{
  height: 16px;
  margin-top: 8px;
  font-size: 11px;
  line-height: 16px;
  color: rgba(255, 255, 255, 0.60);
}

.order_line{
  position: absolute;
  top: 24px;
  left: 0;
  width: 100%;
  height: calc(100% - 48px);
  pointer-events: none;
}

.order_area{
  opacity: 0;
  transition: opacity 0.6s ease 0.45s;
}

.order_line_polyline{
  fill: none;
  stroke: #ffffff;
  stroke-width: 2.5px;
  stroke-linejoin: round;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  transition: stroke-dashoffset 1.1s ease 0.15s;
}

.chart_orderdata.is_ready{
  .order_value{
    opacity: 1;
  }
  .order_area{
    opacity: 1;
  }
  .order_line_polyline{
    stroke-dashoffset: 0;
  }
}

@property --energy-p {
  syntax: '<number>';
  initial-value: 0;
  inherits: true;
}

.chart_energy{
  margin-top: 30px;
}

.energy_list{
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  justify-content: center;
  gap: 28px;
}

.energy_item{
  display: flex;
  flex-direction: column;
  align-items: center;
  transition: --energy-p 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) var(--delay, 0ms);
}

.energy_gauge{
  position: relative;
  width: 120px;
  height: 120px;
}

.energy_ring{
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: conic-gradient(
    from 225deg,
    rgba(255, 255, 255, 0.13) 0deg 270deg,
    transparent 270deg 360deg
  );
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 16px), #000 calc(100% - 15px));
  mask: radial-gradient(farthest-side, transparent calc(100% - 16px), #000 calc(100% - 15px));
}

.energy_arc{
  position: absolute;
  inset: 0;
  --fill-angle: calc(var(--energy-p, 0) * 2.7deg);
  background: conic-gradient(
    from 225deg,
    var(--arc-start-color) 0deg,
    var(--arc-mid-color) calc(var(--fill-angle) * 0.55),
    var(--arc-tip-color) var(--fill-angle),
    transparent var(--fill-angle) 360deg
  );
}

.energy_value{
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  font-weight: bold;
  line-height: 1;
  color: #ffffff;
  font-variant-numeric: tabular-nums;
}

.energy_label{
  margin-top: -20px;
  font-size: 14px;
  line-height: 1.2;
  color: rgba(255, 255, 255, 0.9);
}

.chart_quality{
  margin-top: 10px;
}

.quality_list{
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
}

.quality_item{
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.quality_value{
  font-size: 14px;
  font-weight: 600;
  line-height: 1.2;
  color: #ffffff;
  font-variant-numeric: tabular-nums;
  margin-bottom: 4px;
}

.quality_tube{
  position: relative;
  width: 52px;
  height: 108px;
  border-radius: 50% / 10px;
  background: rgba(255, 255, 255, 0.12);
  overflow: hidden;

  &::before{
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 20px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.16);
  }
}

.quality_liquid{
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: var(--pct, 0%);
  background: var(--liquid);
  transition: height 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) var(--delay, 0ms);

  &::before{
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 20px;
    transform: translateY(-50%);
    border-radius: 50%;
    background: var(--surface);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  }
}

.quality_label{
  margin-top: 8px;
  max-width: 52px;
  font-size: 11px;
  line-height: 1.2;
  color: rgba(255, 255, 255, 0.85);
  text-align: center;
  height: 20px;
}




.screen_placeholder{
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.5);
  font-size: 16px;
}


@keyframes cardRise {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.page_box_factory > .page_card,
.page_right {
  animation: cardRise 0.55s cubic-bezier(0.22, 0.61, 0.36, 1) backwards;
}

.page_box_factory > .page_card:nth-child(2) { animation-delay: 0ms; }
.page_box_factory > .page_card:nth-child(3) { animation-delay: 70ms; }
.page_box_factory > .page_card:nth-child(4) { animation-delay: 140ms; }
.page_box_factory > .page_card:nth-child(5) { animation-delay: 210ms; }
.page_right { animation-delay: 280ms; }

@keyframes cardOut {
  from {
    opacity: 1;
    transform: translateY(0);
  }
  to {
    opacity: 0;
    transform: translateY(24px);
  }
}

.page_box_factory.is_hiding_cards > .page_card,
.page_box_factory.is_hiding_cards .page_right{
  animation: cardOut 0.3s cubic-bezier(0.22, 0.61, 0.36, 1) both;
  animation-delay: 0ms;
  pointer-events: none;
}



</style>