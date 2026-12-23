/**
 * 英文语言包（默认语言）。
 * key 结构与 zh.js 一一对应；data.js 与各组件的文案字段都指向这里的路径。
 */
export default {
  app: {
    name: 'Visual Factory',
  },
  topbar: {
    systemStatus: 'System Status:',
    normal: 'Normal',
    refreshTime: 'Refresh time:',
    refreshValue: '5 Min',
    dataTime: 'Data Time:',
  },
  nav: {
    allFactory: 'All Factory',
    globalNetwork: 'Global Network',
    dashboard: 'Dashboard',
  },
  workshop: {
    back: 'Return',
    tip: {
      running: 'Running',
      halted: 'Halted',
      todayOutput: "Today's Output:",
      currentProduct: 'Current Product:',
    },
    zones: {
      controlRoom: 'CONTROL ROOM',
      fabricStorage: 'FABRIC STORAGE',
      hangingSewing: 'HANGING SEWING',
      smartCutting: 'SMART CUTTING',
      finishedBuffer: 'FINISHED BUFFER',
      packing: 'PACKING',
    },
    stations: {
      fabricStorage: 'Fabric Storage',
      sewingLineA: 'Sewing Line A',
      sewingLineB: 'Sewing Line B',
      smartCutter1: 'Smart Cutter 1',
      smartCutter2: 'Smart Cutter 2',
      smartCutter3: 'Smart Cutter 3',
      smartCutter4: 'Smart Cutter 4',
      smartCutter5: 'Smart Cutter 5',
      packing: 'Packing',
      finishedBuffer: 'Finished Buffer',
      controlRoom: 'Control Room',
      loadingDock: 'Loading Dock',
    },
  },
  scene: {
    showCards: 'Show cards',
    hideCards: 'Hide cards',
    reset: 'Reset',
    resetView: 'Reset view',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    auto: 'Auto',
    toggleAuto: 'Toggle auto tour',
    card: {
      output: "Today's output:",
      saturation: 'Production saturation:',
      lines: 'Production lines in operation:',
    },
  },
  factory: {
    prev: 'Previous factory',
    next: 'Next factory',
  },
  common: {
    weekdays: {
      mon: 'Mon',
      tue: 'Tue',
      wed: 'Wed',
      thu: 'Thu',
      fri: 'Fri',
      sat: 'Sat',
      sun: 'Sun',
    },
    products: {
      jacket: 'Jacket',
      pants: 'Pants',
      shirt: 'Shirt',
      other: 'Other',
      mixed: 'Mixed',
    },
    units: {
      items: 'items',
      pcs: 'pcs',
      plies: 'plies',
      m: 'm',
    },
    regions: {
      northAmerica: 'North American',
      asia: 'Asian',
      europe: 'European',
      china: 'Chinese',
      others: 'Others',
    },
    status: {
      running: 'Running',
      normal: 'Normal',
      congested: 'Congested',
    },
  },
  cards: {
    todayOrders: {
      label: "Today's Orders",
      deltaLabel: 'Compared to Yesterday',
    },
    linePressure: {
      label: 'Production Line Pressure Status',
    },
    recentOrder: {
      label: 'Recent Order Data',
      title: 'Order Data',
    },
    productionLine: {
      label: 'On Production Line',
      title: 'Category',
    },
    todayOrder: {
      label: "Today's Order Data",
      rows: {
        new: 'New Orders',
        confirmed: 'Confirmed Orders',
        inProduction: 'Orders in Production',
        completed: 'Completed Orders',
        shipped: 'Shipped Orders',
      },
    },
    globalOrder: {
      label: 'Order Distribution Across Global Regions',
      title: 'Global Order',
    },
    realTimeOrder: {
      newBadge: 'NEW',
      customer: 'Customer',
    },
    customer: {
      label: 'Recent Customer Proportion',
      title: 'Customer',
      days: '30 DAYS',
    },
    energyMix: {
      label: 'Factory Energy  &  Green Energy',
      title: 'Energy Mix',
      items: {
        energy: 'Energy',
        savings: 'Savings',
      },
    },
    productionStatus: {
      label: 'Production Status',
      state: 'Normal',
      head: {
        stages: 'Production stages',
        progress: 'Progress',
      },
      rows: {
        pending: { label: 'Pending Production', desc: 'Orders waiting to enter production' },
        inProduction: { label: 'In Production', desc: 'Orders currently being manufactured' },
        quality: { label: 'Quality Inspection', desc: 'Items undergoing quality checks' },
        warehouse: { label: 'In Warehouse', desc: 'Items undergoing quality checks' },
        shipped: { label: 'Shipped', desc: 'Items dispatched for delivery' },
      },
    },
    quality: {
      label: 'Factory Production Data',
      title: 'Quality',
      items: {
        passRate: 'Pass rate',
        reworkRate: 'Rework rate',
        pressure: 'Efficiency',
        loss: 'Loss',
      },
    },
    workshopTrend: {
      label: 'Recent Production Completion Trend',
      title: 'Production Data',
      thisWeek: 'This Week',
      lastWeek: 'Last Week',
    },
  },
  factories: {
    yangerte: 'Yangerte',
    gert: 'Gert',
    gertShirt: 'Gert Shirt',
    deerte: 'Deerte',
    naierte: 'Naierte',
    moda: 'Moda',
    xinghua: 'Xinghua',
    cardName: '{name} Factory',
    workshopLabel: '{name} Factory Workshop',
  },
}
