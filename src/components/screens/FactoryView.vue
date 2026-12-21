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

// 3D 场景里允许点击的建筑 id（对应 data.js 中有 3D 建筑的 5 个工厂）；
// 点击后通过 open-building 事件交给外层 index.vue 切换到 Production 画面
const clickableBuildingIds = ['Y-01', 'Y-02', 'Y-03', 'Y-04', 'Y-05']
const emit = defineEmits(['open-building'])
function openBuilding(id) {
  emit('open-building', id)
}

// 3D 建筑蓝色卡片数据（来自 data.js，后续接口更新时替换 factoryCardsData.value 即可）
const factoryCardsData = ref(factoryCards)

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
const lpStatus = computed(() => (lpDanger.value ? 'Congested' : 'Normal'))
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
              <!-- 3D 场景：clickable-ids 指定可点建筑，点击后由 openBuilding 跳转对应页面 -->
              <FactoryScene
                :fullscreen="fullscreen"
                :cards="factoryCardsData"
                :clickable-ids="clickableBuildingIds"
                @toggle-fullscreen="toggleFullscreen"
                @open-building="openBuilding"
              />
              <div class="page_card">
                <div class="card_data">
                  <p>{{ linePressureCard.label }}</p>
                  <h2>{{ lpActive.name }} Factory</h2>
                  <div class="chart_linePressure" :class="{ 'chart_linePressure--danger': lpDanger }">
                    <div class="lp_stage">
                      <button
                        type="button"
                        class="lp_arrow lp_arrow--prev"
                        aria-label="Previous factory"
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
                        aria-label="Next factory"
                        @click="stepLp(1)"
                      >
                        <i class="ri-arrow-right-s-line"></i>
                      </button>
                    </div>
                    <ul class="lp_legend">
                      <li
                        v-for="(item, i) in linePressureCard.items"
                        :key="item.name"
                        class="lp_legend_item"
                        :class="{ 'lp_legend_item--active': i === lpIndex }"
                        @click="selectLp(i)"
                      >
                        <i class="lp_dot"></i>{{ item.name }}
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              <div class="page_card">
                <div class="card_data">
                  <p>{{ recentOrderCard.label }}</p>
                  <h2>{{ recentOrderCard.title }}</h2>
                  <div class="chart_orderdata" :class="{ is_ready: stageReady }">
                    <ul class="order_list">
                      <li
                        v-for="(item, i) in recentOrderCard.items"
                        :key="item.label"
                        class="order_item"
                        :style="orderStyle(item, i)"
                      >
                        <div class="order_barzone">
                          <div class="order_barwrap">
                            <span class="order_value">{{ item.value }}</span>
                            <div class="order_bar" :class="{ 'order_bar--dark': i % 2 === 1 }"></div>
                          </div>
                        </div>
                        <span class="order_day">{{ item.label }}</span>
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
                  <p>{{ productionLineCard.label }}</p>
                  <h2>{{ productionLineCard.title }}</h2>
                  <div class="chart_category">
                    <ul class="category_list">
                      <li
                        v-for="(we, i) in productionLineCard.rows"
                        :key="we.label"
                        class="category_item"
                        :style="ratioBarStyle(we, i)"
                      >
                        <div class="category_top">
                          <p class="category_name">{{ we.label }}</p>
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
                  <p>{{ energyMixCard.label }}</p>
                  <h2>{{ energyMixCard.title }}</h2>
                  <div class="chart_energy">
                    <ul class="energy_list">
                      <li
                        v-for="(item, i) in energyMixCard.items"
                        :key="item.label"
                        class="energy_item"
                        :style="energyStyle(item, i)"
                      >
                        <div class="energy_gauge">
                          <div class="energy_ring">
                            <div class="energy_arc"></div>
                          </div>
                          <span class="energy_value">{{ item.value }}%</span>
                        </div>
                        <p class="energy_label">{{ item.label }}</p>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              <div class="page_right">

                <div class="card_today">
                  <p>{{ todayOrders.label }}</p>
                  <h2>{{ todayOrders.total }} <button>{{ todayOrders.trend }} <i class="ri-arrow-up-line"></i></button></h2>
                  <div><span :style="{ color: todayOrders.deltaColor }">{{ todayOrders.delta }} </span> <span> {{ todayOrders.deltaLabel }}</span></div>
                </div>

                <div class="card_Status">
                  <p>{{ productionStatus.label }}</p>
                  <h2>{{ productionStatus.state }}</h2>
                  <div class="chart_status">
                    <div class="status_head">
                      <span>{{ productionStatus.head.stages }}</span>
                      <span>{{ productionStatus.head.progress }}</span>
                    </div>
                    <ul class="stage_list">
                      <li
                        v-for="(row, i) in productionStatus.rows"
                        :key="row.label"
                        class="stage_item"
                        :style="barStyle(row, i)"
                      >
                        <div class="stage_top">
                          <p class="stage_name">{{ row.label }}</p>
                          <span class="stage_value">{{ row.value }}%</span>
                        </div>
                        <p class="stage_desc">{{ row.desc }}</p>
                        <div class="stage_track">
                          <div class="stage_fill"></div>
                        </div>
                      </li>
                    </ul>
                  </div>
                </div>

                <div class="card_data">
                  <p>{{ qualityCard.label }}</p>
                  <h2>{{ qualityCard.title }}</h2>
                  <div class="chart_quality">
                    <ul class="quality_list">
                      <li
                        v-for="(item, i) in qualityCard.items"
                        :key="item.label"
                        class="quality_item"
                        :style="qualityStyle(item, i)"
                      >
                        <span class="quality_value">{{ item.value }}%</span>
                        <div class="quality_tube">
                          <div class="quality_liquid"></div>
                        </div>
                        <p class="quality_label">{{ item.label }}</p>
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
  grid-template-columns: repeat(5, 1fr);  // 5 等分
  gap: 20px;                              
  position: relative;
  z-index: 1;        // 叠加在 3D 场景（z-index: 0）之上
  pointer-events: none; // 空白区域鼠标穿透给 3D 画布；可交互卡片单独恢复 auto
}


// 4 张网格卡（左 1 + 中 3），底部对齐
.page_card{
  height: 100%;
  display: flex;
  align-items: flex-end;
}

// 全屏模式：隐藏底部网格卡与右侧卡片列（display 切回后自动重播 cardRise 渐入）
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
  // 背景透明度需保留足够透光（≤0.7），否则 backdrop-filter 的模糊会被底色盖住看不出来
  background: rgba(15, 37, 95, 0.80);
  backdrop-filter: blur(17px);

  padding: 18px 22px;
  pointer-events: auto;
}

// 只命中卡片自身的标题文字，避免影响卡内图表里的 p / h2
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

  // 纵向弹性：让下方进度列表吃满剩余高度
  display: flex;
  flex-direction: column;
  
}

// 只命中卡片自身的标题文字，避免影响列表里的 p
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
  overflow: hidden;            // 极窄高度时兜底，不顶出卡片
}

// 表头：Production stages / Progress
.status_head{
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.25);
  // margin-bottom: 3px;
}

// 5 行紧凑排布，多余高度留在底部（与设计稿一致）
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

// 高度不足时宁可溢出裁剪，也不要压扁文字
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

// 百分比：等宽数字，数值刷新时不抖动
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

// 轨道 + 填充条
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

// 总件数与已完成件数之间的分隔符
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

// ---------- 产线压力卡：轮播 + 弧形仪表 ----------
.chart_linePressure{
  --lp-accent: #F2B01E;
  --lp-arc-from: #D9941B;
  --lp-arc-to: #F8BC24;
  --lp-knob: #FFD84A;
  margin-top: 0;
}

// Congested（value > 90）：金色整体切换为红色告警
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

// 轨道 / 刻度 / 进度弧：线宽用 SVG 属性（user units）随 viewBox 等比缩放，不参与 rem 换算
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

// 进度弧：pathLength=1 归一化，dashoffset 由 --lp-p 驱动，切换工厂时平滑伸缩
.lp_arc{
  fill: none;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: calc(1 - var(--lp-p, 0));
  transition: stroke-dashoffset 0.9s cubic-bezier(0.22, 0.61, 0.36, 1);
}

// 末端圆点：整组绕仪表圆心旋转，角度由 --lp-angle 给出
// 注意：viewBox 带 min-x/min-y 偏移（44, 24），百分比按尺寸基准计算圆心占比
// （160 / 232、140 / 156），不能用 px（会被 postcss-pxtorem 转成 rem）
.lp_knob{
  transform-box: view-box;
  transform-origin: 68.9655% 89.7436%; // 仪表圆心 (160, 140) 在 viewBox 尺寸 232×156 中的占比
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

// 居中百分比 + 状态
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

// 左右切换箭头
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

// 底部工厂图例：可点击切换，激活项文字与圆点变主题色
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

// ---------- 订单卡：胶囊柱 + 折线面积 ----------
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

// 柱顶数值：贴在所属柱子正上方，随柱高一起升降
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

// 柱区：吃满剩余高度，底部对齐；顶部留 24px 给最高柱的数值，与 .order_line 的偏移对应
.order_barzone{
  width: 100%;
  flex: 1;
  min-height: 0;
  padding-top: 24px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

// 柱子包裹层：高度即柱高，数值相对它顶边定位
.order_barwrap{
  position: relative;
  width: 100%;
  height: var(--h, 0%);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  transition: height 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) var(--delay, 0ms);
}

// 胶囊柱：奇偶交替浅蓝 / 深蓝紫
.order_bar{
  width: 14px;
  height: 100%;
  border-radius: 7px;
  background: linear-gradient(180deg, #B7C5F8, #8FA2EC);
}

.order_bar--dark{
  background: linear-gradient(180deg, #5B63F0, #363CD8);
}

// 星期标签：固定行高，与 .order_value 一起夹出中间的柱区
.order_day{
  height: 16px;
  margin-top: 8px;
  font-size: 11px;
  line-height: 16px;
  color: rgba(255, 255, 255, 0.60);
}

// 折线 + 面积：只覆盖柱区那一段（顶部让出 24px 数值空间，底部让出 16+8px 星期）
.order_line{
  position: absolute;
  top: 24px;
  left: 0;
  width: 100%;
  height: calc(100% - 48px);
  pointer-events: none;
}

// 面积：淡入；折线：pathLength=1 归一化后从 1 划到 0 做生长动画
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

// 注册进度变量为可插值的数值类型，否则 conic-gradient 里的角度会瞬间跳变、无法过渡
@property --energy-p {
  syntax: '<number>';
  initial-value: 0;
  inherits: true;
}

// ---------- 能耗卡：环形仪表 ----------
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

// 进度过渡放在设置变量的元素上，值变化后每帧向下继承重绘弧长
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

// 圆环轨道：从 225deg（左下）顺时针铺 270deg，剩余 90deg 留作底部缺口
// mask 作用在父级上，内部轨道与进度弧一起被裁成居中的圆环（环宽 14px）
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

// 进度弧：终止角 = progress/100 * 270deg；末段高光贴在进度终点，透明硬停止即径向平切端头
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

// ---------- 质量卡：圆柱液位 ----------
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
  // gap: 4px;
}

.quality_item{
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

// 柱顶百分比：等宽数字，刷新时不抖动
.quality_value{
  font-size: 14px;
  font-weight: 600;
  line-height: 1.2;
  color: #ffffff;
  font-variant-numeric: tabular-nums;
  margin-bottom: 4px;
}

// 圆柱轨道：border-radius 用「50% / 10px」做出上下椭圆口，
// 竖半径 10px 即液面椭圆半高（液面 ::before 高 20px）
.quality_tube{
  position: relative;
  width: 52px;
  height: 108px;
  border-radius: 50% / 10px;
  background: rgba(255, 255, 255, 0.12);
  overflow: hidden;

  // 轨道顶部内壁椭圆，形成圆柱口的纵深感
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

// 液体：底部对齐，height 由 --pct 驱动，进场由 0 过渡到真实值
.quality_liquid{
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: var(--pct, 0%);
  background: var(--liquid);
  transition: height 0.9s cubic-bezier(0.22, 0.61, 0.36, 1) var(--delay, 0ms);

  // 液面高光椭圆：贴液体顶部，随液面一起升降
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

// 柱底标签：限宽保证 "Pass rate" 这类双词按设计换行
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


// 卡片向上渐入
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

// 只让卡片本身做动画，不加在 .page_box_factory 上（否则整块主体一起动）
// 用 backwards 而非 both：both/forwards 会让动画结束后仍保留 transform/opacity，
// 父级 .page_card / .page_right 会成为 backdrop root，导致内部 .card_data 的 backdrop-filter 采不到背后的 3D 场景（模糊失效）
.page_box_factory > .page_card,
.page_right {
  animation: cardRise 0.55s cubic-bezier(0.22, 0.61, 0.36, 1) backwards;
}

// 逐张/逐列错峰（第 1 个子节点是 FactoryScene，4 张 page_card 实际为 nth-child(2~5)）
.page_box_factory > .page_card:nth-child(2) { animation-delay: 0ms; }
.page_box_factory > .page_card:nth-child(3) { animation-delay: 70ms; }
.page_box_factory > .page_card:nth-child(4) { animation-delay: 140ms; }
.page_box_factory > .page_card:nth-child(5) { animation-delay: 210ms; }
.page_right { animation-delay: 280ms; }

// 进入全屏前：卡片向下淡出（覆盖进场延迟，0.3s 同步淡出后切全屏）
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