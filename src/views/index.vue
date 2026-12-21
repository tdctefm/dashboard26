<script setup>
/**
 * 大屏首页：展示数据统一来自 ./data.js，页面只负责渲染
 */
import {
  navItems,
  systemStatus,
  getBeijingTime,
  disabledNavItems,
  factories,
} from './data'

// 中英文切换：文案统一放在 src/locales，模板里用 t(key) 取值
const { t, locale } = useI18n()
function toggleLang() {
  locale.value = locale.value === 'en' ? 'zh' : 'en'
}


// 数字滚动组件 <animate-number> 已在 main.js 全局注册，直接用标签即可
const total = 335678

// 导航菜单：activeNav 存 navItems 的 id（不存文案，避免切语言后状态对不上）
const activeNav = ref(navItems[0].id)
const isNavDisabled = (item) => disabledNavItems.includes(item.id)
const selectNav = (item) => {
  if (isNavDisabled(item)) return
  activeNav.value = item.id
}

// 3D 场景里可点击建筑 id → 工厂名文案 key（从 data.js 的 factories 派生，保证唯一数据源）
const FACTORY_NAME_KEYS = Object.fromEntries(
  factories.filter((f) => f.id).map((f) => [f.id, f.nameKey])
)
// 当前进入 Production 的工厂名 key（空字符串表示不是从工厂点进来的）
const activeFactoryKey = ref('')
// 当前进入 Production 的工厂建筑 id，传给 <Workshop> 用于按工厂取页面数据
const activeFactoryId = ref('')

function openProduction(id) {
  const nameKey = FACTORY_NAME_KEYS[id]
  if (!nameKey) return
  activeFactoryKey.value = nameKey
  activeFactoryId.value = id
  activeNav.value = 'production'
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
  activeNav.value = 'all-factory'
}


const isFullscreen = ref(false)

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen()   // 进入全屏（整个页面）
  } else {
    document.exitFullscreen()                      // 退出全屏
  }
}

// 用户按 Esc 也会退出全屏，所以要用事件同步状态
function onFullscreenChange() {
  isFullscreen.value = !!document.fullscreenElement
}

onMounted(() => {
  document.addEventListener('fullscreenchange', onFullscreenChange)
})
onUnmounted(() => {
  document.removeEventListener('fullscreenchange', onFullscreenChange)
})


</script>

<template>

      <div class="main_page">

        <div class="logo_box">
          <img src="../assets/images/logo.png" alt="Logo" width="100%">
          <p>
            {{ t('app.name') }}
            <span v-if="activeNav === 'production' && activeFactoryKey" class="factory_name">· {{ t(activeFactoryKey) }}</span>
          </p>
        </div>

        <div class="top_btns">
          <div class="info_bar">
            <i class="ri-rss-line"><span>{{ t('topbar.systemStatus') }}<span :style="{ color: systemStatus.status.color }">{{ t('topbar.normal') }}</span></span></i>|
            <i class="ri-loop-left-line"><span>{{ t('topbar.refreshTime') }}<span>{{ t('topbar.refreshValue') }}</span></span></i>| 
            <i class="ri-time-line"><span>{{ t('topbar.dataTime') }}<span :style="{ color: systemStatus.dataTime.color }">{{ dataTime }}</span></span></i>
          </div>
          <div class="other_btns" >
            <i class="lang_btn" @click="toggleLang" style="font-style: normal;">{{ locale === 'en' ? '中' : 'EN' }}</i>
            <span style="color: #666;">|</span>
            
            <i :class="isFullscreen ? 'ri-fullscreen-exit-line' : 'ri-fullscreen-line'"
              @click="toggleFullscreen"
            ></i>
          </div>
        </div>

        <ul class="nav_box">
          <li
            v-for="item in navItems"
            :key="item.id"
            :class="{ active: activeNav === item.id, disabled: isNavDisabled(item) }"
            @click="selectNav(item)"
          >
            <i></i>{{ t(item.labelKey) }}
          </li>
        </ul>



          <FactoryView v-if="activeNav === 'all-factory'" @open-building="openProduction" />
          <Workshop v-else-if="activeNav === 'production'" :factory-id="activeFactoryId" @back="goAllFactory" />
          <NetworkView v-else-if="activeNav === 'global-network'" />




          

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
  z-index: 2;
  pointer-events: none;
}

.logo_box p{
  font-size: 16px;
  color: #ffffff;
  margin-top: -8px;
  white-space: nowrap;
}
.logo_box p span{
  font-weight: bold;
}

.top_btns{
  position: absolute;
  right: 2.5%;
  z-index: 2;
  display: flex;
  gap: 15px;
}

.info_bar{
  height: 45px;
  border-radius: 67px;
  background: rgba(255, 255, 255, 0.10);
  backdrop-filter: blur(20px);

  display: inline-flex;
  padding: 20px 32px;
  align-items: center;
  gap: 20px;
  font-size: 14px;


  pointer-events: none;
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

.other_btns{

  pointer-events: none;
  height: 45px;
  border-radius: 67px;
  background: rgba(255, 255, 255, 0.10);
  backdrop-filter: blur(20px);

  display: inline-flex;
  font-size: 14px;
  align-items: center;
  
}

.other_btns i{
  font-style: normal;
  height:45px;
  width: 45px;
  border-radius: 67px;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  /* 父级 .other_btns 是 pointer-events: none，子元素会被继承成不可命中，cursor 不会生效 */
  pointer-events: auto;
  cursor: pointer;

  &:active {
    background: rgba(255, 255, 255, 0.10);
  }
  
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

.nav_box li.disabled{
  color: rgba(255, 255, 255, 0.6);
  cursor: not-allowed;
}












</style>
