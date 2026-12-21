/**
 * 大屏首页（views/index.vue）静态数据
 *
 * 按板块分组导出，页面只负责渲染；后续对接接口时替换这里的取值来源即可，模板不用动。
 * 颜色属于数据本身（每条进度条、每个状态值的颜色都不同），所以一并放这里；
 * 字号 / 间距 / 尺寸仍写在 SFC 的 scoped SCSS 中，由 postcss-pxtorem 换算。
 */

// 应用信息（Logo 旁的名称）
export const appInfo = {
  name: 'Visual Factory',
}

// 左侧导航（默认选中第一项）；disabledNavItems 中的项暂时禁用，点击不切换
export const navItems = ['All Factory', 'Global Network', 'Dashboard']
export const disabledNavItems = ['Dashboard']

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

// 顶部状态条
export const systemStatus = {
  status: { label: 'System Status:', value: 'Normal', color: '#0ECD2A' },
  refresh: { label: 'Refresh time:', value: '5 Min' },
  dataTime: { label: 'Data Time:', value: getBeijingTime(), color: '#8AACEB' },
}

// 工厂主数据（唯一数据源）：产线压力卡与 3D 场景蓝色卡片都从这里派生，保证工厂名单、名字一致
// id：工厂编号（与 3D 场景对应建筑 id 一致）；in3D: false 表示不在 3D 地图上显示（如 Xinghua）
// pressure：产线压力百分比；status/output/saturation/lines：3D 蓝色卡片字段
export const factories = [
  { id: 'Y-01', name: 'Yangerte', pressure: 48, status: 'Running', output: '1,281 items', saturation: '80%', lines: '10' },
  { id: 'Y-02', name: 'Gert', pressure: 60, status: 'Running', output: '860 items', saturation: '60%', lines: '4' },
  { id: 'Y-03', name: 'Deerte', pressure: 72, status: 'Running', output: '1,120 items', saturation: '72%', lines: '9' },
  { id: 'Y-04', name: 'Naierte', pressure: 94, status: 'Running', output: '1,420 items', saturation: '94%', lines: '12' },
  { id: 'Y-05', name: 'Moda', pressure: 85, status: 'Running', output: '960 items', saturation: '85%', lines: '8' },
  { id: 'K-01', name: 'Xinghua', pressure: 36, in3D: false },
]

// 网格卡 1：产线压力（左上）：items 为各工厂压力百分比，value > 90 时状态自动变为 Congested
export const linePressureCard = {
  label: 'Production Line Pressure Status',
  items: factories.map((f) => ({ name: f.name, value: f.pressure })),
}

// 网格卡 2：近期订单（中左）：items 为周一至周日的订单量，柱子高度与折线均由 value 计算
export const recentOrderCard = {
  label: 'Recent Order Data',
  title: 'Order Data',
  items: [
    { label: 'Mon', value: 234 },
    { label: 'Tue', value: 452 },
    { label: 'Wed', value: 345 },
    { label: 'Thu', value: 477 },
    { label: 'Fri', value: 425 },
    { label: 'Sat', value: 500 },
    { label: 'Sun', value: 388 },
  ],
}

// 网格卡 3：产线在制（中中）：count 为总件数，completed 为已完成件数（占比由两者相除得到，驱动条宽）
export const productionLineCard = {
  label: 'On Production Line',
  title: 'Category',
  rows: [
    { label: 'Jacket', count: 998, completed: 200, color: ['#D8A21C', '#E9C25A'] },
    { label: 'Pants', count: 1901, completed: 855, color: ['#1D5AF0', '#3D7BFF'] },
    { label: 'Shirt', count: 1622, completed: 616, color: ['#8AC7C5', '#A9DCDA'] },
    { label: 'Other', count: 998, completed: 200, color: ['#8E9FD0', '#AAB6DC'] },
  ],
}

// 网格卡：今日订单进度（NetworkView）：count 为总件数，completed 为已完成件数（占比由两者相除得到，驱动条宽）
export const todayOrderCard = {
  label: "Today's Order Data",
  rows: [
    { label: 'New Orders', count: 998, completed: 200, color: ['#C69A2B', '#D9B247'] },
    { label: 'Confirmed Orders', count: 1901, completed: 855, color: ['#1D5AF0', '#3D7BFF'] },
    { label: 'Orders in Production', count: 1622, completed: 616, color: ['#6FBFC5', '#93D4D2'] },
    { label: 'Completed Orders', count: 998, completed: 200, color: ['#8B9DD3', '#A7B5E0'] },
    { label: 'Shipped Orders', count: 1026, completed: 215, color: ['#5B9A5F', '#7BB77D'] },
  ],
}

// 网格卡：全球订单分布（NetworkView）：items 里 count 为各地区订单数量，
// 扇区角度与展示百分比均由 count 占比算出；colors 为扇区亮→暗渐变色
export const globalOrderCard = {
  label: 'Order Distribution Across Global Regions',
  title: 'Global Order',
  items: [
    { label: 'North American', count: 3568, colors: ['#5AD8EE', '#16B3DC'] },
    { label: 'Asian', count: 1523, colors: ['#FFAE52', '#F07817'] },
    { label: 'European', count: 821, colors: ['#8FE5B8', '#3FC48C'] },
    { label: 'Chinese', count: 1018, colors: ['#9DB4FF', '#5B79F2'] },
    { label: 'Others', count: 921, colors: ['#C2A0FF', '#8E6CF2'] },
  ],
}

// 地球主视觉标签（NetworkView）：地区名称与数量直接复用 globalOrderCard.items（Others 不显示），
// count 格式化为展示文本；EARTH_MARKER_COORDS 为各锚点在球面上的经纬度。
// 标签随地球自转投影定位，转到背面自动隐藏
const EARTH_MARKER_COORDS = {
  'North American': { lat: 45, lng: -100 },
  Asian: { lat: 8, lng: 128 },
  European: { lat: 50, lng: 12 },
  Chinese: { lat: 34, lng: 106 },
}

export const earthMarkers = globalOrderCard.items
  .filter((item) => item.label !== 'Others')
  .map((item) => ({
    name: item.label,
    value: item.count.toLocaleString('en-US'),
    ...EARTH_MARKER_COORDS[item.label],
  }))

// 实时来单（NetworkView 左上角 real_time 卡）：实时进入的最新一条客户来单
// region 为客户所属地区（与 globalOrderCard.items 里的 label 同一地区），
// quantity 为订单数量，code 为客户简码（与 customerCard.items 里的 code 同一客户）
export const realTimeOrderCard = {
  region: 'North American',
  quantity: 380,
  code: 'TU',
}

// 客户占比（NetworkView 蓝卡）：count 为订单件数，扇区角度、展示百分比与扇区外半径
// 均由 count 算出（订单越多半径越大），color 为扇区平涂色
export const customerCard = {
  label: 'Recent Customer Proportion',
  title: 'Customer',
  days: '30 DAYS',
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
  label: 'Factory Energy  &  Green Energy',
  title: 'Energy Mix',
  items: [
    { label: 'Energy', value: 25, colors: ['#7A5C18', '#D1A01B', '#EDF24F'] },
    { label: 'Savings', value: 25, colors: ['#2B2F8F', '#3F58E8', '#9FDDFF'] },
  ],
}

// 今日订单（白卡）
export const todayOrders = {
  label: "Today's Orders",
  total: '3,916',
  trend: '2.4%',
  delta: '+718',
  deltaColor: '#4A9815',
  deltaLabel: 'Compared to Yesterday',
}

// 生产状态（蓝卡）：rows 里的 value 是 0~100 的百分比，用于条宽
export const productionStatus = {
  label: 'Production Status',
  state: 'Normal',
  head: { stages: 'Production stages', progress: 'Progress' },
  rows: [
    { label: 'Pending Production', desc: 'Orders waiting to enter production', value: 20, color: ['#F5A623', '#F7CE55'] },
    { label: 'In Production', desc: 'Orders currently being manufactured', value: 45, color: ['#1E5AF0', '#3D7BFF'] },
    { label: 'Quality Inspection', desc: 'Items undergoing quality checks', value: 38, color: ['#7FC3D8', '#A9DCE7'] },
    { label: 'In Warehouse', desc: 'Items undergoing quality checks', value: 38, color: ['#8E97C4', '#AAB2D6'] },
    { label: 'Shipped', desc: 'Items dispatched for delivery', value: 21, color: ['#5CB85C', '#79C979'] },
  ],
}

// 质量卡（右下）：items 里的 value 是 0~100 的百分比，用于液面高度；颜色按数据自带
export const qualityCard = {
  label: 'Factory Production Data',
  title: 'Quality',
  items: [
    { label: 'Pass rate', value: 76, liquid: ['#E8D63A', '#CDBE32'], surface: '#FDE94A' },
    { label: 'Rework rate', value: 25, liquid: ['#EE9440', '#C9712F'], surface: '#FFA23F' },
    { label: 'Pressure', value: 52, liquid: ['#62C7DA', '#45AEC6'], surface: '#8FE6F5' },
    { label: 'Loss', value: 25, liquid: ['#EE9440', '#C9712F'], surface: '#FFA23F' },
  ],
}

// 3D 场景中建筑上方的蓝色卡片（按工厂 id 与建筑对应，由 factories 派生；in3D: false 的 Xinghua 不显示）
// 后续接外部数据时保持字段结构即可：id、name、status、output、saturation、lines
export const factoryCards = factories
  .filter((f) => f.id && f.in3D !== false)
  .map(({ id, name, status, output, saturation, lines }) => ({
    id,
    name: `${name} Factory`,
    status,
    output,
    saturation,
    lines,
  }))

// Production 画面各工厂明细数据（按建筑 id 对应 factories 中的 5 个 3D 工厂）
// 字段只存会变化的数值/文案，名称与配色沿用上方各卡片定义：
// todayOrders 覆盖 todayOrders 卡的数值；productionTrend 为本周 / 上周订单数（周一至周日）；
// productionLine 按 productionLineCard.rows 顺序对应；productionStatus 按 productionStatus.rows 顺序对应；
// workshop 为车间内景 3D 场景各工位的展示数据（按工位 id 对应）：todayDone 今日完成数量，product 当前加工产品
export const factoryDetails = {
  'Y-01': {
    todayOrders: { total: '3,916', trend: '2.4%', delta: '+718' },
    productionTrend: [
      { day: 'Mon', thisWeek: 820, lastWeek: 760 },
      { day: 'Tue', thisWeek: 960, lastWeek: 880 },
      { day: 'Wed', thisWeek: 1120, lastWeek: 1010 },
      { day: 'Thu', thisWeek: 1040, lastWeek: 990 },
      { day: 'Fri', thisWeek: 1180, lastWeek: 1090 },
      { day: 'Sat', thisWeek: 690, lastWeek: 720 },
      { day: 'Sun', thisWeek: 540, lastWeek: 600 },
    ],
    productionLine: [
      { count: 998, completed: 200 },
      { count: 1901, completed: 855 },
      { count: 1622, completed: 616 },
      { count: 998, completed: 200 },
    ],
    productionStatus: [20, 45, 38, 38, 21],
    workshop: {
      'FB-01': { todayDone: '12,480 m', product: 'Jacket' },
      'ST-01': { todayDone: '8,640 pcs', product: 'Jacket' },
      'ST-02': { todayDone: '7,920 pcs', product: 'Jacket' },
      'CT-01': { todayDone: '636 plies', product: 'Jacket' },
      'CT-02': { todayDone: '598 plies', product: 'Jacket' },
      'CT-03': { todayDone: '642 plies', product: 'Jacket' },
      'CT-04': { todayDone: '574 plies', product: 'Jacket' },
      'CT-05': { todayDone: '610 plies', product: 'Jacket' },
      'QC-01': { todayDone: '2,860 pcs', product: 'Jacket' },
      'PK-01': { todayDone: '1,920 pcs', product: 'Shirt' },
      'FG-01': { todayDone: '1,146 pcs', product: 'Pants' },
      'CR-01': { todayDone: '—', product: 'Mixed' },
      'LD-01': { todayDone: '1,280 pcs', product: 'Pants' },
    },
  },
  'Y-02': {
    todayOrders: { total: '2,486', trend: '1.8%', delta: '+356' },
    productionTrend: [
      { day: 'Mon', thisWeek: 480, lastWeek: 520 },
      { day: 'Tue', thisWeek: 560, lastWeek: 540 },
      { day: 'Wed', thisWeek: 620, lastWeek: 590 },
      { day: 'Thu', thisWeek: 700, lastWeek: 640 },
      { day: 'Fri', thisWeek: 650, lastWeek: 680 },
      { day: 'Sat', thisWeek: 520, lastWeek: 560 },
      { day: 'Sun', thisWeek: 410, lastWeek: 450 },
    ],
    productionLine: [
      { count: 620, completed: 180 },
      { count: 980, completed: 420 },
      { count: 760, completed: 300 },
      { count: 540, completed: 160 },
    ],
    productionStatus: [25, 40, 35, 30, 18],
    workshop: {
      'FB-01': { todayDone: '6,920 m', product: 'Pants' },
      'ST-01': { todayDone: '4,380 pcs', product: 'Pants' },
      'ST-02': { todayDone: '4,120 pcs', product: 'Pants' },
      'CT-01': { todayDone: '342 plies', product: 'Pants' },
      'CT-02': { todayDone: '318 plies', product: 'Pants' },
      'CT-03': { todayDone: '356 plies', product: 'Pants' },
      'CT-04': { todayDone: '304 plies', product: 'Pants' },
      'CT-05': { todayDone: '330 plies', product: 'Pants' },
      'QC-01': { todayDone: '1,460 pcs', product: 'Pants' },
      'PK-01': { todayDone: '980 pcs', product: 'Shirt' },
      'FG-01': { todayDone: '620 pcs', product: 'Shirt' },
      'CR-01': { todayDone: '—', product: 'Mixed' },
      'LD-01': { todayDone: '640 pcs', product: 'Shirt' },
    },
  },
  'Y-03': {
    todayOrders: { total: '3,540', trend: '3.1%', delta: '+642' },
    productionTrend: [
      { day: 'Mon', thisWeek: 900, lastWeek: 840 },
      { day: 'Tue', thisWeek: 1020, lastWeek: 950 },
      { day: 'Wed', thisWeek: 980, lastWeek: 1040 },
      { day: 'Thu', thisWeek: 1100, lastWeek: 1010 },
      { day: 'Fri', thisWeek: 1200, lastWeek: 1120 },
      { day: 'Sat', thisWeek: 860, lastWeek: 900 },
      { day: 'Sun', thisWeek: 640, lastWeek: 700 },
    ],
    productionLine: [
      { count: 880, completed: 320 },
      { count: 1450, completed: 700 },
      { count: 1320, completed: 520 },
      { count: 760, completed: 240 },
    ],
    productionStatus: [18, 48, 40, 36, 24],
    workshop: {
      'FB-01': { todayDone: '9,860 m', product: 'Shirt' },
      'ST-01': { todayDone: '6,240 pcs', product: 'Shirt' },
      'ST-02': { todayDone: '5,880 pcs', product: 'Shirt' },
      'CT-01': { todayDone: '488 plies', product: 'Shirt' },
      'CT-02': { todayDone: '452 plies', product: 'Shirt' },
      'CT-03': { todayDone: '506 plies', product: 'Shirt' },
      'CT-04': { todayDone: '470 plies', product: 'Shirt' },
      'CT-05': { todayDone: '494 plies', product: 'Shirt' },
      'QC-01': { todayDone: '2,120 pcs', product: 'Shirt' },
      'PK-01': { todayDone: '1,380 pcs', product: 'Jacket' },
      'FG-01': { todayDone: '840 pcs', product: 'Pants' },
      'CR-01': { todayDone: '—', product: 'Mixed' },
      'LD-01': { todayDone: '920 pcs', product: 'Pants' },
    },
  },
  'Y-04': {
    todayOrders: { total: '4,862', trend: '2.7%', delta: '+905' },
    productionTrend: [
      { day: 'Mon', thisWeek: 1100, lastWeek: 1040 },
      { day: 'Tue', thisWeek: 1280, lastWeek: 1200 },
      { day: 'Wed', thisWeek: 1350, lastWeek: 1290 },
      { day: 'Thu', thisWeek: 1420, lastWeek: 1350 },
      { day: 'Fri', thisWeek: 1500, lastWeek: 1400 },
      { day: 'Sat', thisWeek: 1180, lastWeek: 1260 },
      { day: 'Sun', thisWeek: 820, lastWeek: 900 },
    ],
    productionLine: [
      { count: 1120, completed: 480 },
      { count: 2100, completed: 980 },
      { count: 1850, completed: 760 },
      { count: 1040, completed: 360 },
    ],
    productionStatus: [15, 52, 44, 41, 28],
    workshop: {
      'FB-01': { todayDone: '16,240 m', product: 'Jacket' },
      'ST-01': { todayDone: '11,280 pcs', product: 'Jacket' },
      'ST-02': { todayDone: '10,640 pcs', product: 'Jacket' },
      'CT-01': { todayDone: '826 plies', product: 'Jacket' },
      'CT-02': { todayDone: '784 plies', product: 'Jacket' },
      'CT-03': { todayDone: '842 plies', product: 'Jacket' },
      'CT-04': { todayDone: '760 plies', product: 'Jacket' },
      'CT-05': { todayDone: '806 plies', product: 'Jacket' },
      'QC-01': { todayDone: '3,460 pcs', product: 'Jacket' },
      'PK-01': { todayDone: '2,480 pcs', product: 'Pants' },
      'FG-01': { todayDone: '1,520 pcs', product: 'Shirt' },
      'CR-01': { todayDone: '—', product: 'Mixed' },
      'LD-01': { todayDone: '1,640 pcs', product: 'Shirt' },
    },
  },
  'Y-05': {
    todayOrders: { total: '3,108', trend: '1.5%', delta: '+428' },
    productionTrend: [
      { day: 'Mon', thisWeek: 650, lastWeek: 700 },
      { day: 'Tue', thisWeek: 720, lastWeek: 690 },
      { day: 'Wed', thisWeek: 780, lastWeek: 820 },
      { day: 'Thu', thisWeek: 740, lastWeek: 800 },
      { day: 'Fri', thisWeek: 860, lastWeek: 830 },
      { day: 'Sat', thisWeek: 690, lastWeek: 640 },
      { day: 'Sun', thisWeek: 520, lastWeek: 560 },
    ],
    productionLine: [
      { count: 760, completed: 300 },
      { count: 1240, completed: 600 },
      { count: 1100, completed: 460 },
      { count: 880, completed: 310 },
    ],
    productionStatus: [22, 44, 36, 33, 20],
    workshop: {
      'FB-01': { todayDone: '10,320 m', product: 'Jacket' },
      'ST-01': { todayDone: '6,980 pcs', product: 'Jacket' },
      'ST-02': { todayDone: '6,420 pcs', product: 'Jacket' },
      'CT-01': { todayDone: '520 plies', product: 'Jacket' },
      'CT-02': { todayDone: '486 plies', product: 'Jacket' },
      'CT-03': { todayDone: '534 plies', product: 'Jacket' },
      'CT-04': { todayDone: '498 plies', product: 'Jacket' },
      'CT-05': { todayDone: '512 plies', product: 'Jacket' },
      'QC-01': { todayDone: '2,240 pcs', product: 'Jacket' },
      'PK-01': { todayDone: '1,560 pcs', product: 'Shirt' },
      'FG-01': { todayDone: '960 pcs', product: 'Pants' },
      'CR-01': { todayDone: '—', product: 'Mixed' },
      'LD-01': { todayDone: '1,040 pcs', product: 'Pants' },
    },
  },
}

