<script setup>
/**
 * 大屏首页：展示数据统一来自 ./data.js，页面只负责渲染
 */
import {
  appInfo,
  navItems,
  systemStatus,
  getBeijingTime,
  disabledNavItems,
  factories,
} from './data'


// 数字滚动组件 <animate-number> 已在 main.js 全局注册，直接用标签即可
const total = 335678

// 导航菜单
const activeNav = ref(navItems[0])
const isNavDisabled = (item) => disabledNavItems.includes(item)
const selectNav = (item) => {
  if (isNavDisabled(item)) return
  activeNav.value = item
}

// 3D 场景里可点击建筑 id → 工厂名（从 data.js 的 factories 派生，保证唯一数据源）
const FACTORY_NAMES = Object.fromEntries(
  factories.filter((f) => f.id).map((f) => [f.id, f.name])
)
// 当前进入 Production 的工厂名（空字符串表示不是从工厂点进来的）
const activeFactoryName = ref('')
// 当前进入 Production 的工厂建筑 id，传给 <Workshop> 用于按工厂取页面数据
const activeFactoryId = ref('')

function openProduction(id) {
  const name = FACTORY_NAMES[id]
  if (!name) return
  activeFactoryName.value = name
  activeFactoryId.value = id
  activeNav.value = 'Production'
}

// 数据时间：按北京时间实时刷新
const dataTime = ref(systemStatus.dataTime.value)
let dataTimeTimer = null
onMounted(() => {
  dataTimeTimer = setInterval(() => {
    dataTime.value = getBeijingTime()
  }, 1000)
})
onUnmounted(() => {
  clearInterval(dataTimeTimer)
})

function goAllFactory() {
  activeNav.value = 'All Factory'
}



</script>

<template>
      <!-- <div class="today">
        <p>今日数据</p> 
        <animate-number :value="total" :time="2" />
      </div> -->

      <div class="main_page">

        <div class="logo_box">
          <img src="../assets/images/logo.png" alt="Logo" width="100%">
          <p>
            {{ appInfo.name }}
            <span v-if="activeNav === 'Production' && activeFactoryName" class="factory_name">· {{ activeFactoryName }}</span>
          </p>
        </div>
        <div class="info_bar">
          <i class="ri-rss-line"><span>{{ systemStatus.status.label }}<span :style="{ color: systemStatus.status.color }">{{ systemStatus.status.value }}</span></span></i>|
          <i class="ri-loop-left-line"><span>{{ systemStatus.refresh.label }}<span>{{ systemStatus.refresh.value }}</span></span></i>| 
          <i class="ri-time-line"><span>{{ systemStatus.dataTime.label }}<span :style="{ color: systemStatus.dataTime.color }">{{ dataTime }}</span></span></i>
        </div>
        <ul class="nav_box">
          <li
            v-for="item in navItems"
            :key="item"
            :class="{ active: activeNav === item, disabled: isNavDisabled(item) }"
            @click="selectNav(item)"
          >
            <i></i>{{ item }}
          </li>
        </ul>



          <!-- box_factory部分 -->
          <FactoryView v-if="activeNav === 'All Factory'" @open-building="openProduction" />
          <Workshop v-else-if="activeNav === 'Production'" :factory-id="activeFactoryId" @back="goAllFactory" />
          <NetworkView v-else-if="activeNav === 'Global Network'" />


          <!-- <div v-else class="screen_placeholder">{{ activeNav }}</div> -->


          

      </div>

</template>


<style lang="scss" scoped>





.main_page{
  width: 100%;
  height: 100%;
  padding: 0.4rem 0.5rem 0.5rem 0.5rem;
}

.logo_box{
  width: 170px;
  position: absolute;
  z-index: 2;          // 高于 FactoryView 的 3D 背景层
  pointer-events: none; // 顶部区域鼠标穿透给 3D 画布
}

.logo_box p{
  font-size: 16px;
  color: #ffffff;
  margin-top: -8px;
  white-space: nowrap;   // 加上工厂名后单行显示，不换行
}
.logo_box p span{
  font-weight: bold;
}
.info_bar{
  // width: 720px;
  height: 45px;
  border-radius: 67px;
  background: rgba(255, 255, 255, 0.10);
  backdrop-filter: blur(20px);

  display: inline-flex;
  padding: 20px 32px;
  align-items: center;
  gap: 20px;
  font-size: 14px;

  position: absolute;
  right: 2.5%;
  z-index: 2;          // 高于 FactoryView 的 3D 背景层
  pointer-events: none; // 顶部区域鼠标穿透给 3D 画布
  // transform: translate(-50%, 0%);
  color: rgba(255, 255, 255, 0.20);
}
.info_bar i{
  font-size: 12px;
  color: rgb(255, 255, 255);
}

.info_bar i span{
  font-size: 11px;
  margin-left: 8px;
  
}


.nav_box{
  position: fixed;
  top: 35%;
  left: 50px;
  transform: translate(0%, -50%);
  padding: 0;
  z-index: 100;
}
.nav_box li{
  font-size: 15px;
  color: rgba(255, 255, 255, 0.60);
  font-weight: 600;
  list-style: none;
  line-height: 1.9em;
  cursor: pointer;
  transition: color 0.2s;
  transition: all 0.3s ease;
}

// 箭头图标：始终占位，仅选中时显示
.nav_box li i{
  display: inline-block;
  vertical-align: middle;
  width: 19px;
  height: 16px;
  margin-right: 10px;
  background: url('../assets/images/nav-arrow.svg') no-repeat center / contain;
  opacity: 0;
  
}

.nav_box li.active{
  color: #ffffff;
  margin-left: 2px;
  
}

.nav_box li.active i{
  opacity: 1;
}

// 暂时禁用的导航项：灰显、不可点击
.nav_box li.disabled{
  color: rgba(255, 255, 255, 0.6);
  cursor: not-allowed;
}












</style>
