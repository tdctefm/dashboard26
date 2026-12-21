<script setup>
import {
  linePressureCard,
  recentOrderCard,
  productionLineCard,
  energyMixCard,
  todayOrders,
  productionStatus,
  qualityCard,
  factoryDetails,
} from '@/views/data'
import WorkshopScene from '@/components/33d/WorkshopScene.vue'

// 界面外壳文案（返回按钮等）走 i18n
const { t } = useI18n()

const props = defineProps({
  // 当前画面对应的工厂 id（由 index.vue 点击 3D 建筑时传入）
  factoryId: { type: String, default: 'Y-01' },
})

// 当前工厂的明细数据，找不到时回退 Yangerte（Y-01）
const detail = computed(() => factoryDetails[props.factoryId] || factoryDetails['Y-01'])

// 整页卡片数据统一按当前工厂明细合并：标签与配色沿用 data.js 默认卡片，仅覆盖数值
const pageTodayOrders = computed(() => ({ ...todayOrders, ...detail.value.todayOrders }))
const pageProductionLineCard = computed(() => ({
  ...productionLineCard,
  rows: productionLineCard.rows.map((row, i) => ({ ...row, ...(detail.value.productionLine[i] || {}) })),
}))
const pageProductionStatus = computed(() => ({
  ...productionStatus,
  rows: productionStatus.rows.map((row, i) => ({ ...row, value: detail.value.productionStatus[i] ?? row.value })),
}))

// 3D 场景工位悬停数据：data.js 只存 unitKey / productKey，这里按当前语言拼出显示文案；
// computed 依赖 locale，切换语言后重算，经 WorkshopScene 的 watch 刷新悬停提示
const workshopStations = computed(() =>
  Object.fromEntries(
    Object.entries(detail.value.workshop).map(([id, s]) => [
      id,
      {
        todayDone: s.unitKey ? `${s.todayDoneValue} ${t(s.unitKey)}` : s.todayDoneValue,
        product: t(s.productKey),
      },
    ])
  )
)

// 全屏：隐藏 / 显示页面全部卡片（由 3D 场景内的全屏按钮切换）
const fullscreen = ref(false)
const hidingCards = ref(false)
let hideCardsTimer = null
const HIDE_CARDS_MS = 50
// 本画面不显示外层 index.vue 的左侧导航：挂载时隐藏，卸载时恢复
let navBox = null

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
  if (navBox) {
    navBox.style.display = ''
    navBox = null
  }
})

// 进场动画开关：首帧渲染 0%，下一帧切真实值触发条宽过渡
const stageReady = ref(false)
onMounted(() => {
  navBox = document.querySelector('.nav_box')
  if (navBox) navBox.style.display = 'none'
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

// 趋势卡（Production Data）：本周 / 上周订单数双柱 + 本周订单平滑折线，周一至周日
const TREND_VB = { width: 1000, height: 100 }
const productionTrend = computed(() => detail.value.productionTrend)

// Y 轴取整后的最大值与 4 条刻度线（25% / 50% / 75% / 100%）
const trendScale = computed(() => {
  const values = productionTrend.value.flatMap((d) => [d.thisWeek, d.lastWeek])
  const max = Math.max(...values, 1)
  const step = max <= 100 ? 25 : max <= 500 ? 100 : max <= 2000 ? 500 : 1000
  const niceMax = Math.ceil(max / step) * step
  const ticks = [0.25, 0.5, 0.75, 1].map((ratio) => ({
    pct: ratio * 100,
    label: (niceMax * ratio).toLocaleString('en-US'),
  }))
  return { max: niceMax, ticks }
})

function trendBarStyle(value, index, offset) {
  const max = trendScale.value.max
  return {
    '--h': `${stageReady.value ? Math.min(100, (value / max) * 100) : 0}%`,
    '--delay': `${index * 60 + offset}ms`,
  }
}

// 折线取本周订单数，x 对齐每根柱子组的中心
const trendLinePoints = computed(() => {
  const data = productionTrend.value
  const max = trendScale.value.max
  const n = data.length || 1
  return data.map((item, i) => ({
    x: ((i + 0.5) / n) * TREND_VB.width,
    y: TREND_VB.height - (item.thisWeek / max) * TREND_VB.height,
  }))
})

// Catmull-Rom 转三次贝塞尔，得到平滑曲线路径
function smoothPath(points) {
  if (!points.length) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] || p2
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
  }
  return d
}

const trendLinePath = computed(() => smoothPath(trendLinePoints.value))
const trendAreaPath = computed(() => {
  const pts = trendLinePoints.value
  if (!pts.length) return ''
  const last = pts[pts.length - 1]
  const first = pts[0]
  return `${smoothPath(pts)} L ${last.x.toFixed(2)} ${TREND_VB.height} L ${first.x.toFixed(2)} ${TREND_VB.height} Z`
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

const emit = defineEmits(['back'])
function goBack() {
  emit('back') // 通知返回
}

onMounted(startLpTimer)
onUnmounted(stopLpTimer)
</script>



<template>
  <div class="Back_button" @click="goBack"><i class="ri-arrow-go-back-line"></i>{{ t('workshop.back') }}</div>
    <div class="page_box_factory" :class="{ is_fullscreen: fullscreen, is_hiding_cards: hidingCards }">
              <WorkshopScene
                :fullscreen="fullscreen"
                :stations="workshopStations"
                @toggle-fullscreen="toggleFullscreen"
              />
              <div class="page_card">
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

              <div class="page_card production_cardOrder">
                <div class="card_data">
                  <p>{{ t('cards.workshopTrend.label') }}</p>
                  <h2>{{ t('cards.workshopTrend.title') }}</h2>
                  <div class="chart_productionOrder" :class="{ is_ready: stageReady }">
                    <ul class="po_legend">
                      <li><i class="po_dot po_dot--this"></i>{{ t('cards.workshopTrend.thisWeek') }}</li>
                      <li><i class="po_dot po_dot--last"></i>{{ t('cards.workshopTrend.lastWeek') }}</li>
                    </ul>
                    <div class="po_body">
                      <div class="po_plot">
                        <ul class="po_axis" aria-hidden="true">
                          <li
                            v-for="tick in trendScale.ticks"
                            :key="tick.label"
                            :style="{ bottom: tick.pct + '%' }"
                          >{{ tick.label }}</li>
                        </ul>
                        <div class="po_grid" aria-hidden="true">
                          <i
                            v-for="tick in trendScale.ticks"
                            :key="tick.label"
                            :style="{ bottom: tick.pct + '%' }"
                          ></i>
                        </div>
                        <ul class="po_list">
                          <li v-for="(item, i) in productionTrend" :key="item.dayKey" class="po_item">
                            <div class="po_bar po_bar--this" :style="trendBarStyle(item.thisWeek, i, 0)"></div>
                            <div class="po_bar po_bar--last" :style="trendBarStyle(item.lastWeek, i, 30)"></div>
                          </li>
                        </ul>
                        <svg
                          class="po_line"
                          :viewBox="`0 0 ${TREND_VB.width} ${TREND_VB.height}`"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                        >
                          <defs>
                            <linearGradient id="po_area_grad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stop-color="#9CC4FF" stop-opacity="0.30" />
                              <stop offset="100%" stop-color="#9CC4FF" stop-opacity="0" />
                            </linearGradient>
                          </defs>
                          <path class="po_area" :d="trendAreaPath" fill="url(#po_area_grad)" />
                          <path class="po_curve" :d="trendLinePath" pathLength="1" />
                        </svg>
                      </div>
                      <ul class="po_days">
                        <li v-for="item in productionTrend" :key="item.dayKey">{{ t(item.dayKey) }}</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              

              <div class="page_card">
                <div class="card_data">
                  <p>{{ t(pageProductionLineCard.labelKey) }}</p>
                  <h2>{{ t(pageProductionLineCard.titleKey) }}</h2>
                  <div class="chart_category">
                    <ul class="category_list">
                      <li
                        v-for="(we, i) in pageProductionLineCard.rows"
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

              <div class="page_right">

                <div class="card_today">
                  <p>{{ t(todayOrders.labelKey) }}</p>
                  <h2>{{ todayOrders.total }} <button>{{ todayOrders.trend }} <i class="ri-arrow-up-line"></i></button></h2>
                  <div><span :style="{ color: todayOrders.deltaColor }">{{ todayOrders.delta }} </span> <span> {{ t(todayOrders.deltaLabelKey) }}</span></div>
                </div>

                <div class="card_Status">
                  <p>{{ t(pageProductionStatus.labelKey) }}</p>
                  <h2>{{ t(pageProductionStatus.stateKey) }}</h2>
                  <div class="chart_status">
                    <div class="status_head">
                      <span>{{ t(pageProductionStatus.head.stagesKey) }}</span>
                      <span>{{ t(pageProductionStatus.head.progressKey) }}</span>
                    </div>
                    <ul class="stage_list">
                      <li
                        v-for="(row, i) in pageProductionStatus.rows"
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
.page_card.production_cardOrder {
  grid-column: span 2;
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
  background: rgba(15, 37, 95, 0.70);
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
  background: rgba(36, 71, 184, 0.78);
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

.chart_productionOrder{
  position: relative;
  margin-top: 10px;
  height: 158px;
}

.po_legend{
  position: absolute;
  top: -44px;
  right: 0;
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  gap: 18px;
  font-size: 11px;
  line-height: 16px;
  color: rgba(255, 255, 255, 0.75);

  li{
    display: flex;
    align-items: center;
    gap: 6px;
  }
}

.po_dot{
  width: 7px;
  height: 7px;
  border-radius: 50%;
}
.po_dot--this{
  background: #46E8CE;
}
.po_dot--last{
  background: #4C8BFF;
}

.po_body{
  height: 100%;
  padding-left: 36px;
  display: flex;
  flex-direction: column;
}

.po_plot{
  position: relative;
  flex: 1;
  min-height: 0;
}

.po_axis{
  position: absolute;
  top: 0;
  bottom: 0;
  left: -36px;
  width: 30px;
  margin: 0;
  padding: 0;
  list-style: none;

  li{
    position: absolute;
    right: 0;
    transform: translateY(50%);
    font-size: 11px;
    line-height: 1;
    color: rgba(255, 255, 255, 0.55);
    font-variant-numeric: tabular-nums;
  }
}

.po_grid{
  position: absolute;
  inset: 0;
  pointer-events: none;

  i{
    position: absolute;
    left: 0;
    right: 0;
    height: 0;
    border-top: 1px dashed rgba(182, 205, 255, 0.22);
  }
}

.po_list{
  position: relative;
  z-index: 1;
  height: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
}

.po_item{
  flex: 1;
  min-width: 0;
  height: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 4px;
}

.po_bar{
  width: 12px;
  height: var(--h, 0%);
  border-radius: 6px;
  transition: height 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) var(--delay, 0ms);
}

.po_bar--this{
  background: linear-gradient(180deg, #6BF3D8, #17B7A6);
}

.po_bar--last{
  background: linear-gradient(180deg, #5B8DFF, #2C5BE4);
}

.po_line{
  position: absolute;
  inset: 0;
  z-index: 2;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.po_area{
  opacity: 0;
  transition: opacity 0.6s ease 0.45s;
}

.po_curve{
  fill: none;
  stroke: #ffffff;
  stroke-width: 2.5px;
  vector-effect: non-scaling-stroke;
  stroke-linejoin: round;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  transition: stroke-dashoffset 1.1s ease 0.15s;
}

.chart_productionOrder.is_ready{
  .po_area{
    opacity: 1;
  }
  .po_curve{
    stroke-dashoffset: 0;
  }
}

.po_days{
  height: 18px;
  margin: 6px 0 0;
  padding: 0;
  list-style: none;
  display: flex;

  li{
    flex: 1;
    min-width: 0;
    text-align: center;
    font-size: 11px;
    line-height: 18px;
    color: rgba(255, 255, 255, 0.65);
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



.Back_button{
  display: inline-flex;
  padding: 10px 15px;
  align-items: center;
  gap: 8px;

  border-radius: 66px;
  background: rgba(255, 255, 255, 0.10);
  backdrop-filter: blur(19px);

  position: absolute;
  top: 130px;
  left: 48px;
  z-index: 100;
  font-size: 10px;

  cursor: pointer;
  &:hover {
    background: rgba(255, 255, 255, 0.20);
  }
  &:active {
    background: rgba(255, 255, 255, 0.20);
  }
}



</style>