/**
 * 中文语言包：key 结构与 en.js 一一对应
 */
export default {
  app: {
    name: '可视化工厂',
  },
  topbar: {
    systemStatus: '系统状态：',
    normal: '正常',
    refreshTime: '刷新时间：',
    refreshValue: '5 分钟',
    dataTime: '数据时间：',
  },
  nav: {
    allFactory: '所有工厂',
    globalNetwork: '全球订单网络',
    dashboard: '大数据看板',
  },
  workshop: {
    back: '返回',
    tip: {
      running: '运行中',
      halted: '已停机',
      todayOutput: '今日产量：',
      currentProduct: '当前产品：',
    },
    zones: {
      controlRoom: '中控室',
      fabricStorage: '面料仓储',
      hangingSewing: '吊挂缝制',
      smartCutting: '智能裁剪',
      finishedBuffer: '成品缓存',
      packing: '包装',
    },
    stations: {
      fabricStorage: '面料仓储',
      sewingLineA: '缝制线 A',
      sewingLineB: '缝制线 B',
      smartCutter1: '智能裁床 1',
      smartCutter2: '智能裁床 2',
      smartCutter3: '智能裁床 3',
      smartCutter4: '智能裁床 4',
      smartCutter5: '智能裁床 5',
      packing: '包装',
      finishedBuffer: '成品缓存',
      controlRoom: '中控室',
      loadingDock: '装卸区',
    },
  },
  scene: {
    showCards: '显示卡片',
    hideCards: '隐藏卡片',
    reset: '重置',
    resetView: '重置视角',
    zoomIn: '放大',
    zoomOut: '缩小',
    auto: '自动',
    toggleAuto: '切换自动巡航',
    card: {
      output: '今日产量：',
      saturation: '生产饱和度：',
      lines: '运行产线数：',
    },
  },
  factory: {
    prev: '上一个工厂',
    next: '下一个工厂',
  },
  common: {
    weekdays: {
      mon: '周一',
      tue: '周二',
      wed: '周三',
      thu: '周四',
      fri: '周五',
      sat: '周六',
      sun: '周日',
    },
    products: {
      jacket: '夹克',
      pants: '裤子',
      shirt: '衬衫',
      other: '其他',
      mixed: '混合',
    },
    units: {
      items: '件',
      pcs: '件',
      plies: '层',
      m: '米',
    },
    regions: {
      northAmerica: '北美',
      asia: '亚洲',
      europe: '欧洲',
      china: '中国',
      others: '其他地区',
    },
    status: {
      running: '运行中',
      normal: '正常',
      congested: '饱和',
    },
  },
  cards: {
    todayOrders: {
      label: '今日订单',
      deltaLabel: '较昨日',
    },
    linePressure: {
      label: '产线压力状态',
    },
    recentOrder: {
      label: '近期订单数据',
      title: '订单数据',
    },
    productionLine: {
      label: '生产线品类实时数据',
      title: '品类数据',
    },
    todayOrder: {
      label: '今日订单数据',
      rows: {
        new: '新订单',
        confirmed: '已确认订单',
        inProduction: '生产中订单',
        completed: '已完成订单',
        shipped: '已发货订单',
      },
    },
    globalOrder: {
      label: '全球区域订单分布',
      title: '全球订单',
    },
    realTimeOrder: {
      newBadge: '最新订单',
      customer: '客户',
    },
    customer: {
      label: '近期客户占比',
      title: '客户占比',
      days: '30 天',
    },
    energyMix: {
      label: '工厂能耗与绿色能源',
      title: '能源情况',
      items: {
        energy: '能耗',
        savings: '节约',
      },
    },
    productionStatus: {
      label: '生产状态',
      state: '运行正常',
      head: {
        stages: '生产阶段',
        progress: '进度',
      },
      rows: {
        pending: { label: '待生产', desc: '等待进入生产订单' },
        inProduction: { label: '生产中', desc: '正在制造订单' },
        quality: { label: '质检中', desc: '正在质量检验订单' },
        warehouse: { label: '已入库', desc: '正在质量检验订单' },
        shipped: { label: '已发货', desc: '已发出配送订单' },
      },
    },
    quality: {
      label: '工厂生产数据',
      title: '质量中心',
      items: {
        passRate: '合格率',
        reworkRate: '返修率',
        pressure: '效率',
        loss: '损耗',
      },
    },
    workshopTrend: {
      label: '近期生产完工趋势',
      title: '生产数据',
      thisWeek: '本周',
      lastWeek: '上周',
    },
  },
  factories: {
    yangerte: '洋尔特',
    gert: '格尔特',
    gertShirt: '格尔特衬衫',
    deerte: '德尔特',
    naierte: '耐尔特',
    moda: '贸大',
    xinghua: '兴华',
    cardName: '{name}工厂',
    workshopLabel: '{name}工厂',
  },
}
