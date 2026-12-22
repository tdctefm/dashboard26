/**
 * 大屏首页（views/index.vue）静态数据
 *
 * 按板块分组导出，页面只负责渲染；后续对接接口时替换这里的取值来源即可，模板不用动。
 * 颜色属于数据本身（每条进度条、每个状态值的颜色都不同），所以一并放这里；
 * 字号 / 间距 / 尺寸仍写在 SFC 的 scoped SCSS 中，由 postcss-pxtorem 换算。
 *
 * 文案约定：会显示在界面上的文字字段统一改成 xxxKey（如 labelKey / titleKey / nameKey），
 * 值指向 locales 里的语言包路径，由模板或 computed 调用 t() 按当前语言取值；
 * 数值 / 颜色 / id 等不随语言变化的字段保持不变。
 */

// 左侧导航（默认选中第一项）；id 是页面状态值（activeNav 存 id），labelKey 对应 locales 语言包；
// disabledNavItems 中的项暂时禁用，点击不切换
export const navItems = [
  { id: 'all-factory', labelKey: 'nav.allFactory' },
  { id: 'global-network', labelKey: 'nav.globalNetwork' },
  { id: 'dashboard', labelKey: 'nav.dashboard' },
]
export const disabledNavItems = ['dashboard']

/**
 * 按北京时间（Asia/Shanghai）格式化时间，返回 YYYY-MM-DD HH:mm
 */
export function getBeijingTime(date = new Date()) {
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]))
  return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}`
}

// 顶部状态条：文案随语言切换（见 locales 的 topbar），这里只保留颜色与实时时间值
export const systemStatus = {
  status: { color: '#0ECD2A' },
  dataTime: { value: getBeijingTime(), color: '#8AACEB' },
}

// 工厂主数据（唯一数据源）：产线压力卡与 3D 场景蓝色卡片都从这里派生，保证工厂名单、名字一致
// id：工厂编号（与 3D 场景对应建筑 id 一致）；in3D: false 表示不在 3D 地图上显示（如 Xinghua）
// pressure：产线压力百分比；statusKey/outputValue/outputUnitKey/saturation/lines：3D 蓝色卡片字段
export const factories = [
  { id: 'Y-01', nameKey: 'factories.yangerte', pressure: 48, statusKey: 'common.status.running', outputValue: '1,281', outputUnitKey: 'common.units.items', saturation: '80%', lines: '10' },
  { id: 'Y-02', nameKey: 'factories.gert', pressure: 60, statusKey: 'common.status.running', outputValue: '860', outputUnitKey: 'common.units.items', saturation: '60%', lines: '4' },
  { id: 'Y-03', nameKey: 'factories.deerte', pressure: 72, statusKey: 'common.status.running', outputValue: '1,120', outputUnitKey: 'common.units.items', saturation: '72%', lines: '9' },
  { id: 'Y-04', nameKey: 'factories.naierte', pressure: 94, statusKey: 'common.status.running', outputValue: '1,420', outputUnitKey: 'common.units.items', saturation: '94%', lines: '12' },
  { id: 'Y-05', nameKey: 'factories.moda', pressure: 85, statusKey: 'common.status.running', outputValue: '960', outputUnitKey: 'common.units.items', saturation: '85%', lines: '8' },
  { id: 'Y-06', nameKey: 'factories.gertShirt', pressure: 56, statusKey: 'common.status.running', outputValue: '640', outputUnitKey: 'common.units.items', saturation: '56%', lines: '6' },
  { id: 'K-01', nameKey: 'factories.xinghua', pressure: 36, in3D: false },
]

// 网格卡 1：产线压力（左上）：items 为各工厂压力百分比，value > 90 时状态自动变为 Congested
export const linePressureCard = {
  labelKey: 'cards.linePressure.label',
  items: factories.map((f) => ({ id: f.id, nameKey: f.nameKey, value: f.pressure })),
}

// 网格卡 2：近期订单（中左）：items 为周一至周日的订单量，柱子高度与折线均由 value 计算
export const recentOrderCard = {
  labelKey: 'cards.recentOrder.label',
  titleKey: 'cards.recentOrder.title',
  items: [
    { dayKey: 'common.weekdays.mon', value: 234 },
    { dayKey: 'common.weekdays.tue', value: 452 },
    { dayKey: 'common.weekdays.wed', value: 345 },
    { dayKey: 'common.weekdays.thu', value: 477 },
    { dayKey: 'common.weekdays.fri', value: 425 },
    { dayKey: 'common.weekdays.sat', value: 500 },
    { dayKey: 'common.weekdays.sun', value: 388 },
  ],
}

// 网格卡 3：产线在制（中中）：count 为总件数，completed 为已完成件数（占比由两者相除得到，驱动条宽）
export const productionLineCard = {
  labelKey: 'cards.productionLine.label',
  titleKey: 'cards.productionLine.title',
  rows: [
    { labelKey: 'common.products.jacket', count: 998, completed: 200, color: ['#D8A21C', '#E9C25A'] },
    { labelKey: 'common.products.pants', count: 1901, completed: 855, color: ['#1D5AF0', '#3D7BFF'] },
    { labelKey: 'common.products.shirt', count: 1622, completed: 616, color: ['#8AC7C5', '#A9DCDA'] },
    { labelKey: 'common.products.other', count: 998, completed: 200, color: ['#8E9FD0', '#AAB6DC'] },
  ],
}

// 网格卡：今日订单进度（NetworkView）：count 为总件数，completed 为已完成件数（占比由两者相除得到，驱动条宽）
export const todayOrderCard = {
  labelKey: 'cards.todayOrder.label',
  rows: [
    { labelKey: 'cards.todayOrder.rows.new', count: 998, completed: 200, color: ['#C69A2B', '#D9B247'] },
    { labelKey: 'cards.todayOrder.rows.confirmed', count: 1901, completed: 855, color: ['#1D5AF0', '#3D7BFF'] },
    { labelKey: 'cards.todayOrder.rows.inProduction', count: 1622, completed: 616, color: ['#6FBFC5', '#93D4D2'] },
    { labelKey: 'cards.todayOrder.rows.completed', count: 998, completed: 200, color: ['#8B9DD3', '#A7B5E0'] },
    { labelKey: 'cards.todayOrder.rows.shipped', count: 1026, completed: 215, color: ['#5B9A5F', '#7BB77D'] },
  ],
}

// 网格卡：全球订单分布（NetworkView）：items 里 count 为各地区订单数量，
// 扇区角度与展示百分比均由 count 占比算出；colors 为扇区亮→暗渐变色；id 用于地球锚点与 v-for key
export const globalOrderCard = {
  labelKey: 'cards.globalOrder.label',
  titleKey: 'cards.globalOrder.title',
  items: [
    { id: 'na', nameKey: 'common.regions.northAmerica', count: 3568, colors: ['#5AD8EE', '#16B3DC'] },
    { id: 'asia', nameKey: 'common.regions.asia', count: 1523, colors: ['#FFAE52', '#F07817'] },
    { id: 'eu', nameKey: 'common.regions.europe', count: 821, colors: ['#8FE5B8', '#3FC48C'] },
    { id: 'cn', nameKey: 'common.regions.china', count: 1018, colors: ['#9DB4FF', '#5B79F2'] },
    { id: 'others', nameKey: 'common.regions.others', count: 921, colors: ['#C2A0FF', '#8E6CF2'] },
  ],
}

// 地球主视觉标签（NetworkView）：地区名称与数量直接复用 globalOrderCard.items（没有坐标的 Others 不显示），
// count 格式化为展示文本；EARTH_MARKER_COORDS 按地区 id 存各锚点在球面上的经纬度。
// 标签文字只存 nameKey，由 NetworkView 按当前语言拼成 name 传入 EarthScene；随地球自转投影定位，转到背面自动隐藏
const EARTH_MARKER_COORDS = {
  na: { lat: 45, lng: -100 },
  asia: { lat: 8, lng: 128 },
  eu: { lat: 50, lng: 12 },
  cn: { lat: 34, lng: 106 },
}

export const earthMarkers = globalOrderCard.items
  .filter((item) => EARTH_MARKER_COORDS[item.id])
  .map((item) => ({
    id: item.id,
    nameKey: item.nameKey,
    value: item.count.toLocaleString('en-US'),
    ...EARTH_MARKER_COORDS[item.id],
  }))

// 实时来单（NetworkView 左上角 real_time 卡）：实时进入的最新一条客户来单
// regionKey 为客户所属地区（与 globalOrderCard 同一地区 key），
// quantity 为订单数量，code 为客户简码（与 customerCard.items 里的 code 同一客户）
export const realTimeOrderCard = {
  regionKey: 'common.regions.northAmerica',
  quantity: 380,
  code: 'TU',
}

// 客户占比（NetworkView 蓝卡）：count 为订单件数，扇区角度、展示百分比与扇区外半径
// 均由 count 算出（订单越多半径越大），color 为扇区平涂色
export const customerCard = {
  labelKey: 'cards.customer.label',
  titleKey: 'cards.customer.title',
  daysKey: 'cards.customer.days',
  items: [
    { code: 'TU', count: 26129, color: '#36F097' },
    { code: 'GS', count: 32511, color: '#3DFFDC' },
    { code: 'PL', count: 15156, color: '#1ED6FF' },
    { code: 'TB', count: 11253, color: '#268AFF' },
    { code: 'AR', count: 9921, color: '#6457B1' },
  ],
}

// 网格卡 4：能耗结构（中右）：items 里 colors 依次为弧起点暗色 → 中段色 → 弧末端高光色
export const energyMixCard = {
  labelKey: 'cards.energyMix.label',
  titleKey: 'cards.energyMix.title',
  items: [
    { labelKey: 'cards.energyMix.items.energy', value: 25, colors: ['#7A5C18', '#D1A01B', '#EDF24F'] },
    { labelKey: 'cards.energyMix.items.savings', value: 25, colors: ['#2B2F8F', '#3F58E8', '#9FDDFF'] },
  ],
}

// 今日订单（白卡）
export const todayOrders = {
  labelKey: 'cards.todayOrders.label',
  total: '3,916',
  trend: '2.4%',
  delta: '+718',
  deltaColor: '#4A9815',
  deltaLabelKey: 'cards.todayOrders.deltaLabel',
}

// 生产状态（蓝卡）：rows 里的 value 是 0~100 的百分比，用于条宽
export const productionStatus = {
  labelKey: 'cards.productionStatus.label',
  stateKey: 'cards.productionStatus.state',
  head: { stagesKey: 'cards.productionStatus.head.stages', progressKey: 'cards.productionStatus.head.progress' },
  rows: [
    { labelKey: 'cards.productionStatus.rows.pending.label', descKey: 'cards.productionStatus.rows.pending.desc', value: 20, color: ['#F5A623', '#F7CE55'] },
    { labelKey: 'cards.productionStatus.rows.inProduction.label', descKey: 'cards.productionStatus.rows.inProduction.desc', value: 45, color: ['#1E5AF0', '#3D7BFF'] },
    { labelKey: 'cards.productionStatus.rows.quality.label', descKey: 'cards.productionStatus.rows.quality.desc', value: 38, color: ['#7FC3D8', '#A9DCE7'] },
    { labelKey: 'cards.productionStatus.rows.warehouse.label', descKey: 'cards.productionStatus.rows.warehouse.desc', value: 38, color: ['#8E97C4', '#AAB2D6'] },
    { labelKey: 'cards.productionStatus.rows.shipped.label', descKey: 'cards.productionStatus.rows.shipped.desc', value: 21, color: ['#5CB85C', '#79C979'] },
  ],
}

// 质量卡（右下）：items 里的 value 是 0~100 的百分比，用于液面高度；颜色按数据自带
export const qualityCard = {
  labelKey: 'cards.quality.label',
  titleKey: 'cards.quality.title',
  items: [
    { labelKey: 'cards.quality.items.passRate', value: 76, liquid: ['#E8D63A', '#CDBE32'], surface: '#FDE94A' },
    { labelKey: 'cards.quality.items.reworkRate', value: 25, liquid: ['#EE9440', '#C9712F'], surface: '#FFA23F' },
    { labelKey: 'cards.quality.items.pressure', value: 52, liquid: ['#62C7DA', '#45AEC6'], surface: '#8FE6F5' },
    { labelKey: 'cards.quality.items.loss', value: 25, liquid: ['#EE9440', '#C9712F'], surface: '#FFA23F' },
  ],
}

// 3D 场景中建筑上方的蓝色卡片（按工厂 id 与建筑对应，由 factories 派生；in3D: false 的 Xinghua 不显示）
// 这里只带 key 与原始数值，显示用文案（status / output / 行标签 / name）由 FactoryView 的 computed 按当前语言拼好再传入场景
export const factoryCards = factories
  .filter((f) => f.id && f.in3D !== false)
  .map(({ id, nameKey, statusKey, outputValue, outputUnitKey, saturation, lines }) => ({
    id,
    nameKey,
    statusKey,
    outputValue,
    outputUnitKey,
    saturation,
    lines,
  }))

// Production 画面各工厂明细数据（按建筑 id 对应 factories 中的 5 个 3D 工厂）
// 字段只存会变化的数值，名称与配色沿用上方各卡片定义：
// todayOrders 覆盖 todayOrders 卡的数值；productionTrend 为本周 / 上周订单数（周一至周日，dayKey 对应语言包）；
// productionLine 按 productionLineCard.rows 顺序对应；productionStatus 按 productionStatus.rows 顺序对应；
// workshop 为车间内景 3D 场景各工位的展示数据（按工位 id 对应）：
// todayDoneValue + unitKey 为今日完成数量与单位，productKey 当前加工产品（键指向 common.products）
export const factoryDetails = {
  'Y-01': {
    todayOrders: { total: '3,916', trend: '2.4%', delta: '+718' },
    productionTrend: [
      { dayKey: 'common.weekdays.mon', thisWeek: 820, lastWeek: 760 },
      { dayKey: 'common.weekdays.tue', thisWeek: 960, lastWeek: 880 },
      { dayKey: 'common.weekdays.wed', thisWeek: 1120, lastWeek: 1010 },
      { dayKey: 'common.weekdays.thu', thisWeek: 1040, lastWeek: 990 },
      { dayKey: 'common.weekdays.fri', thisWeek: 1180, lastWeek: 1090 },
      { dayKey: 'common.weekdays.sat', thisWeek: 690, lastWeek: 720 },
      { dayKey: 'common.weekdays.sun', thisWeek: 540, lastWeek: 600 },
    ],
    productionLine: [
      { count: 998, completed: 200 },
      { count: 1901, completed: 855 },
      { count: 1622, completed: 616 },
      { count: 998, completed: 200 },
    ],
    productionStatus: [20, 45, 38, 38, 21],
    workshop: {
      'FB-01': { todayDoneValue: '12,480', unitKey: 'common.units.m', productKey: 'common.products.jacket' },
      'ST-01': { todayDoneValue: '8,640', unitKey: 'common.units.pcs', productKey: 'common.products.jacket' },
      'ST-02': { todayDoneValue: '7,920', unitKey: 'common.units.pcs', productKey: 'common.products.jacket' },
      'CT-01': { todayDoneValue: '636', unitKey: 'common.units.plies', productKey: 'common.products.jacket' },
      'CT-02': { todayDoneValue: '598', unitKey: 'common.units.plies', productKey: 'common.products.jacket' },
      'CT-03': { todayDoneValue: '642', unitKey: 'common.units.plies', productKey: 'common.products.jacket' },
      'CT-04': { todayDoneValue: '574', unitKey: 'common.units.plies', productKey: 'common.products.jacket' },
      'CT-05': { todayDoneValue: '610', unitKey: 'common.units.plies', productKey: 'common.products.jacket' },
      'PK-01': { todayDoneValue: '1,920', unitKey: 'common.units.pcs', productKey: 'common.products.shirt' },
      'FG-01': { todayDoneValue: '1,146', unitKey: 'common.units.pcs', productKey: 'common.products.pants' },
      'CR-01': { todayDoneValue: '—', unitKey: '', productKey: 'common.products.mixed' },
      'LD-01': { todayDoneValue: '1,280', unitKey: 'common.units.pcs', productKey: 'common.products.pants' },
    },
  },
  'Y-02': {
    todayOrders: { total: '2,486', trend: '1.8%', delta: '+356' },
    productionTrend: [
      { dayKey: 'common.weekdays.mon', thisWeek: 480, lastWeek: 520 },
      { dayKey: 'common.weekdays.tue', thisWeek: 560, lastWeek: 540 },
      { dayKey: 'common.weekdays.wed', thisWeek: 620, lastWeek: 590 },
      { dayKey: 'common.weekdays.thu', thisWeek: 700, lastWeek: 640 },
      { dayKey: 'common.weekdays.fri', thisWeek: 650, lastWeek: 680 },
      { dayKey: 'common.weekdays.sat', thisWeek: 520, lastWeek: 560 },
      { dayKey: 'common.weekdays.sun', thisWeek: 410, lastWeek: 450 },
    ],
    productionLine: [
      { count: 620, completed: 180 },
      { count: 980, completed: 420 },
      { count: 760, completed: 300 },
      { count: 540, completed: 160 },
    ],
    productionStatus: [25, 40, 35, 30, 18],
    workshop: {
      'FB-01': { todayDoneValue: '6,920', unitKey: 'common.units.m', productKey: 'common.products.pants' },
      'ST-01': { todayDoneValue: '4,380', unitKey: 'common.units.pcs', productKey: 'common.products.pants' },
      'ST-02': { todayDoneValue: '4,120', unitKey: 'common.units.pcs', productKey: 'common.products.pants' },
      'CT-01': { todayDoneValue: '342', unitKey: 'common.units.plies', productKey: 'common.products.pants' },
      'CT-02': { todayDoneValue: '318', unitKey: 'common.units.plies', productKey: 'common.products.pants' },
      'CT-03': { todayDoneValue: '356', unitKey: 'common.units.plies', productKey: 'common.products.pants' },
      'CT-04': { todayDoneValue: '304', unitKey: 'common.units.plies', productKey: 'common.products.pants' },
      'CT-05': { todayDoneValue: '330', unitKey: 'common.units.plies', productKey: 'common.products.pants' },
      'PK-01': { todayDoneValue: '980', unitKey: 'common.units.pcs', productKey: 'common.products.shirt' },
      'FG-01': { todayDoneValue: '620', unitKey: 'common.units.pcs', productKey: 'common.products.shirt' },
      'CR-01': { todayDoneValue: '—', unitKey: '', productKey: 'common.products.mixed' },
      'LD-01': { todayDoneValue: '640', unitKey: 'common.units.pcs', productKey: 'common.products.shirt' },
    },
  },
  'Y-03': {
    todayOrders: { total: '3,540', trend: '3.1%', delta: '+642' },
    productionTrend: [
      { dayKey: 'common.weekdays.mon', thisWeek: 900, lastWeek: 840 },
      { dayKey: 'common.weekdays.tue', thisWeek: 1020, lastWeek: 950 },
      { dayKey: 'common.weekdays.wed', thisWeek: 980, lastWeek: 1040 },
      { dayKey: 'common.weekdays.thu', thisWeek: 1100, lastWeek: 1010 },
      { dayKey: 'common.weekdays.fri', thisWeek: 1200, lastWeek: 1120 },
      { dayKey: 'common.weekdays.sat', thisWeek: 860, lastWeek: 900 },
      { dayKey: 'common.weekdays.sun', thisWeek: 640, lastWeek: 700 },
    ],
    productionLine: [
      { count: 880, completed: 320 },
      { count: 1450, completed: 700 },
      { count: 1320, completed: 520 },
      { count: 760, completed: 240 },
    ],
    productionStatus: [18, 48, 40, 36, 24],
    workshop: {
      'FB-01': { todayDoneValue: '9,860', unitKey: 'common.units.m', productKey: 'common.products.shirt' },
      'ST-01': { todayDoneValue: '6,240', unitKey: 'common.units.pcs', productKey: 'common.products.shirt' },
      'ST-02': { todayDoneValue: '5,880', unitKey: 'common.units.pcs', productKey: 'common.products.shirt' },
      'CT-01': { todayDoneValue: '488', unitKey: 'common.units.plies', productKey: 'common.products.shirt' },
      'CT-02': { todayDoneValue: '452', unitKey: 'common.units.plies', productKey: 'common.products.shirt' },
      'CT-03': { todayDoneValue: '506', unitKey: 'common.units.plies', productKey: 'common.products.shirt' },
      'CT-04': { todayDoneValue: '470', unitKey: 'common.units.plies', productKey: 'common.products.shirt' },
      'CT-05': { todayDoneValue: '494', unitKey: 'common.units.plies', productKey: 'common.products.shirt' },
      'PK-01': { todayDoneValue: '1,380', unitKey: 'common.units.pcs', productKey: 'common.products.jacket' },
      'FG-01': { todayDoneValue: '840', unitKey: 'common.units.pcs', productKey: 'common.products.pants' },
      'CR-01': { todayDoneValue: '—', unitKey: '', productKey: 'common.products.mixed' },
      'LD-01': { todayDoneValue: '920', unitKey: 'common.units.pcs', productKey: 'common.products.pants' },
    },
  },
  'Y-04': {
    todayOrders: { total: '4,862', trend: '2.7%', delta: '+905' },
    productionTrend: [
      { dayKey: 'common.weekdays.mon', thisWeek: 1100, lastWeek: 1040 },
      { dayKey: 'common.weekdays.tue', thisWeek: 1280, lastWeek: 1200 },
      { dayKey: 'common.weekdays.wed', thisWeek: 1350, lastWeek: 1290 },
      { dayKey: 'common.weekdays.thu', thisWeek: 1420, lastWeek: 1350 },
      { dayKey: 'common.weekdays.fri', thisWeek: 1500, lastWeek: 1400 },
      { dayKey: 'common.weekdays.sat', thisWeek: 1180, lastWeek: 1260 },
      { dayKey: 'common.weekdays.sun', thisWeek: 820, lastWeek: 900 },
    ],
    productionLine: [
      { count: 1120, completed: 480 },
      { count: 2100, completed: 980 },
      { count: 1850, completed: 760 },
      { count: 1040, completed: 360 },
    ],
    productionStatus: [15, 52, 44, 41, 28],
    workshop: {
      'FB-01': { todayDoneValue: '16,240', unitKey: 'common.units.m', productKey: 'common.products.jacket' },
      'ST-01': { todayDoneValue: '11,280', unitKey: 'common.units.pcs', productKey: 'common.products.jacket' },
      'ST-02': { todayDoneValue: '10,640', unitKey: 'common.units.pcs', productKey: 'common.products.jacket' },
      'CT-01': { todayDoneValue: '826', unitKey: 'common.units.plies', productKey: 'common.products.jacket' },
      'CT-02': { todayDoneValue: '784', unitKey: 'common.units.plies', productKey: 'common.products.jacket' },
      'CT-03': { todayDoneValue: '842', unitKey: 'common.units.plies', productKey: 'common.products.jacket' },
      'CT-04': { todayDoneValue: '760', unitKey: 'common.units.plies', productKey: 'common.products.jacket' },
      'CT-05': { todayDoneValue: '806', unitKey: 'common.units.plies', productKey: 'common.products.jacket' },
      'PK-01': { todayDoneValue: '2,480', unitKey: 'common.units.pcs', productKey: 'common.products.pants' },
      'FG-01': { todayDoneValue: '1,520', unitKey: 'common.units.pcs', productKey: 'common.products.shirt' },
      'CR-01': { todayDoneValue: '—', unitKey: '', productKey: 'common.products.mixed' },
      'LD-01': { todayDoneValue: '1,640', unitKey: 'common.units.pcs', productKey: 'common.products.shirt' },
    },
  },
  'Y-05': {
    todayOrders: { total: '3,108', trend: '1.5%', delta: '+428' },
    productionTrend: [
      { dayKey: 'common.weekdays.mon', thisWeek: 650, lastWeek: 700 },
      { dayKey: 'common.weekdays.tue', thisWeek: 720, lastWeek: 690 },
      { dayKey: 'common.weekdays.wed', thisWeek: 780, lastWeek: 820 },
      { dayKey: 'common.weekdays.thu', thisWeek: 740, lastWeek: 800 },
      { dayKey: 'common.weekdays.fri', thisWeek: 860, lastWeek: 830 },
      { dayKey: 'common.weekdays.sat', thisWeek: 690, lastWeek: 640 },
      { dayKey: 'common.weekdays.sun', thisWeek: 520, lastWeek: 560 },
    ],
    productionLine: [
      { count: 760, completed: 300 },
      { count: 1240, completed: 600 },
      { count: 1100, completed: 460 },
      { count: 880, completed: 310 },
    ],
    productionStatus: [22, 44, 36, 33, 20],
    workshop: {
      'FB-01': { todayDoneValue: '10,320', unitKey: 'common.units.m', productKey: 'common.products.jacket' },
      'ST-01': { todayDoneValue: '6,980', unitKey: 'common.units.pcs', productKey: 'common.products.jacket' },
      'ST-02': { todayDoneValue: '6,420', unitKey: 'common.units.pcs', productKey: 'common.products.jacket' },
      'CT-01': { todayDoneValue: '520', unitKey: 'common.units.plies', productKey: 'common.products.jacket' },
      'CT-02': { todayDoneValue: '486', unitKey: 'common.units.plies', productKey: 'common.products.jacket' },
      'CT-03': { todayDoneValue: '534', unitKey: 'common.units.plies', productKey: 'common.products.jacket' },
      'CT-04': { todayDoneValue: '498', unitKey: 'common.units.plies', productKey: 'common.products.jacket' },
      'CT-05': { todayDoneValue: '512', unitKey: 'common.units.plies', productKey: 'common.products.jacket' },
      'PK-01': { todayDoneValue: '1,560', unitKey: 'common.units.pcs', productKey: 'common.products.shirt' },
      'FG-01': { todayDoneValue: '960', unitKey: 'common.units.pcs', productKey: 'common.products.pants' },
      'CR-01': { todayDoneValue: '—', unitKey: '', productKey: 'common.products.mixed' },
      'LD-01': { todayDoneValue: '1,040', unitKey: 'common.units.pcs', productKey: 'common.products.pants' },
    },
  },
  'Y-06': {
    todayOrders: { total: '1,864', trend: '1.2%', delta: '+246' },
    productionTrend: [
      { dayKey: 'common.weekdays.mon', thisWeek: 420, lastWeek: 440 },
      { dayKey: 'common.weekdays.tue', thisWeek: 480, lastWeek: 460 },
      { dayKey: 'common.weekdays.wed', thisWeek: 520, lastWeek: 500 },
      { dayKey: 'common.weekdays.thu', thisWeek: 500, lastWeek: 480 },
      { dayKey: 'common.weekdays.fri', thisWeek: 560, lastWeek: 520 },
      { dayKey: 'common.weekdays.sat', thisWeek: 440, lastWeek: 460 },
      { dayKey: 'common.weekdays.sun', thisWeek: 360, lastWeek: 390 },
    ],
    productionLine: [
      { count: 520, completed: 190 },
      { count: 860, completed: 360 },
      { count: 640, completed: 250 },
      { count: 460, completed: 140 },
    ],
    productionStatus: [22, 38, 36, 32, 18],
    workshop: {
      'FB-01': { todayDoneValue: '7,460', unitKey: 'common.units.m', productKey: 'common.products.shirt' },
      'ST-01': { todayDoneValue: '5,260', unitKey: 'common.units.pcs', productKey: 'common.products.shirt' },
      'ST-02': { todayDoneValue: '4,980', unitKey: 'common.units.pcs', productKey: 'common.products.shirt' },
      'CT-01': { todayDoneValue: '386', unitKey: 'common.units.plies', productKey: 'common.products.shirt' },
      'CT-02': { todayDoneValue: '364', unitKey: 'common.units.plies', productKey: 'common.products.shirt' },
      'CT-03': { todayDoneValue: '402', unitKey: 'common.units.plies', productKey: 'common.products.shirt' },
      'CT-04': { todayDoneValue: '372', unitKey: 'common.units.plies', productKey: 'common.products.shirt' },
      'CT-05': { todayDoneValue: '390', unitKey: 'common.units.plies', productKey: 'common.products.shirt' },
      'PK-01': { todayDoneValue: '1,120', unitKey: 'common.units.pcs', productKey: 'common.products.shirt' },
      'FG-01': { todayDoneValue: '720', unitKey: 'common.units.pcs', productKey: 'common.products.shirt' },
      'CR-01': { todayDoneValue: '—', unitKey: '', productKey: 'common.products.mixed' },
      'LD-01': { todayDoneValue: '780', unitKey: 'common.units.pcs', productKey: 'common.products.shirt' },
    },
  },
}
