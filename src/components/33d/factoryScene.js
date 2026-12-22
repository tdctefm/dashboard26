import * as THREE from "three";

export function createFactoryScene(host, factoryCards, options) {
  "use strict";

  // options 可选：clickableIds 指定哪些建筑可点（建筑 id，如 "Y-01"），
  // 点击后回调 onBuildingClick(id)，具体跳去哪个页面由外层决定
  var opts = options || {};
  var clickableIds = Array.isArray(opts.clickableIds) ? opts.clickableIds : [];
  var onBuildingClick = typeof opts.onBuildingClick === "function" ? opts.onBuildingClick : null;
  function isClickable(id) { return clickableIds.indexOf(id) !== -1; }

  /* ---------------- renderer / scene ---------------- */
  // three r150 默认 ColorManagement.enabled = false（legacy 色彩模式），本场景配色 / 光照按该模式调校。
  // 该开关是 THREE 的模块级全局状态，车间内景会把它置为 true；从车间返回本场景重新挂载时
  // 必须显式复位，否则颜色会多做一次 sRGB→线性转换，整屏变暗发蓝。
  if (THREE.ColorManagement) THREE.ColorManagement.enabled = false;
  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxPixelRatio || 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  if ("outputEncoding" in renderer) renderer.outputEncoding = THREE.sRGBEncoding;
  host.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(30, 1.4, 1, 2000);

  var hemi = new THREE.HemisphereLight(0xffffff, 0x9d9a8e, 0.46);
  scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfff7ea, 0.84);
  sun.position.set(-162, 112, 150);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -180;
  sun.shadow.camera.right = 180;
  sun.shadow.camera.top = 160;
  sun.shadow.camera.bottom = -160;
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 520;
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.5;
  scene.add(sun);
  var fill = new THREE.DirectionalLight(0xdfe8ff, 0.12);
  fill.position.set(110, 70, -110);
  scene.add(fill);
  var rim = new THREE.DirectionalLight(0x6d7cff, 0.12);
  rim.position.set(110, 55, -120);
  scene.add(rim);


  /* ---------------- materials ---------------- */
  var MAT = {
    line: new THREE.LineBasicMaterial({ color: 0x8e8c80, transparent: true, opacity: 0.72 }),
    road: new THREE.MeshStandardMaterial({ color: 0xe2ded1, roughness: 0.98 }),
    grass: new THREE.MeshStandardMaterial({ color: 0x8ea476, roughness: 1 }),
    water: new THREE.MeshStandardMaterial({ color: 0x8fb3c4, roughness: 0.45, metalness: 0.1 }),
    yard: new THREE.MeshStandardMaterial({ color: 0xa7a28f, roughness: 1 }),
    plate: new THREE.MeshStandardMaterial({ color: 0x95917f, roughness: 0.95 }),
    roof: new THREE.MeshStandardMaterial({ color: 0xf7f6f1, roughness: 0.8 }),
    crown: new THREE.MeshStandardMaterial({ color: 0x9cb47f, roughness: 1 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x9a927e, roughness: 1 }),
    car: new THREE.MeshStandardMaterial({ color: 0xf8f8f6, roughness: 0.6, metalness: 0.05 }),
    rib: new THREE.MeshStandardMaterial({ color: 0xd8d6cd, roughness: 0.9 }),
    roofBlue: new THREE.MeshStandardMaterial({ color: 0xc3d3e4, roughness: 0.82 }),
    blueGlass: new THREE.MeshStandardMaterial({ color: 0x6fa5d8, roughness: 0.22, metalness: 0.2 }),
    trim: new THREE.MeshStandardMaterial({ color: 0xfbfaf4, roughness: 0.85 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xa3bccb, roughness: 0.3, metalness: 0.1 }),
    frame: new THREE.MeshStandardMaterial({ color: 0xb8b4a6, roughness: 0.6 }),
    mark: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }),
    roadMark: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }),
    glassDark: new THREE.MeshStandardMaterial({ color: 0x5b6e78, roughness: 0.32, metalness: 0.25 }),
    apron: new THREE.MeshStandardMaterial({ color: 0xaba697, roughness: 0.92 }),
    lightPave: new THREE.MeshStandardMaterial({ color: 0xcfcbc0, roughness: 0.94 }),
    metal: new THREE.MeshStandardMaterial({ color: 0xb5bfc8, roughness: 0.42, metalness: 0.35 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x4c5a66, roughness: 0.6 })
  };

  var glassBandTex = (function () {
    var c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    var x = c.getContext("2d");
    var g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "#d3eafa");
    g.addColorStop(0.34, "#8fc3e6");
    g.addColorStop(0.78, "#5a9fcd");
    g.addColorStop(1, "#8dc0e1");
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 128);
    x.fillStyle = "rgba(255,255,255,.34)";
    x.fillRect(0, 8, 256, 10);
    x.fillStyle = "#f2f8fc";
    for (var i = 0; i < 4; i++) x.fillRect(i * 64, 0, 4, 128);
    x.fillRect(0, 0, 256, 6);
    x.fillRect(0, 122, 256, 6);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    if ("encoding" in t) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  })();
  MAT.glassBand = new THREE.MeshStandardMaterial({
    map: glassBandTex, color: 0xffffff, roughness: 0.12, metalness: 0.16
  });
  MAT.seam = new THREE.LineBasicMaterial({ color: 0xbcc7d1, transparent: true, opacity: 0.5 });

  /* ---------------- ground plate ---------------- */
  // 参考航拍图坐标系：1069 × 754 像素，按固定比例换算到三维世界（x 向右，z 向南）
  var S = 0.2, CX = 532.5, CY = 370.5;
  function WX(px) { return (px - CX) * S; }
  function WZ(py) { return (py - CY) * S; }
  function P(px, py) { return [WX(px), WZ(py)]; }
  // 场地边界（绿线外轮廓，像素坐标）
  var SITE_PX = [[49, 37], [871, 24], [982, 158], [1013, 706], [860, 719], [568, 698], [296, 648], [49, 585]];
  // 圆角多边形（像素坐标）：每个凸角用与两边相切的圆弧倒角，使场地边角圆滑过渡如岛屿
  function roundPolyPx(pts, R, seg) {
    var out = [], n = pts.length;
    for (var i = 0; i < n; i++) {
      var p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
      var v1x = p0[0] - p1[0], v1y = p0[1] - p1[1], l1 = Math.hypot(v1x, v1y);
      var v2x = p2[0] - p1[0], v2y = p2[1] - p1[1], l2 = Math.hypot(v2x, v2y);
      var u1x = v1x / l1, u1y = v1y / l1, u2x = v2x / l2, u2y = v2y / l2;
      var cosA = Math.max(-1, Math.min(1, u1x * u2x + u1y * u2y));
      var half = Math.acos(cosA) / 2;
      var t = Math.min(R / Math.tan(half), l1 * 0.45, l2 * 0.45);  // 切点距角点距离
      var rr = t * Math.tan(half);
      var bx = u1x + u2x, by = u1y + u2y, bl = Math.hypot(bx, by) || 1;
      bx /= bl; by /= bl;                                         // 角平分线（指向内部）
      var cx = p1[0] + bx * (rr / Math.sin(half)), cy = p1[1] + by * (rr / Math.sin(half));
      var a1 = Math.atan2(p1[1] + u1y * t - cy, p1[0] + u1x * t - cx);
      var a2 = Math.atan2(p1[1] + u2y * t - cy, p1[0] + u2x * t - cx);
      var da = a2 - a1;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      for (var k = 0; k <= seg; k++) {
        var ang = a1 + da * k / seg;
        out.push([cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr]);
      }
    }
    return out;
  }
  // 多边形向内等距偏移（像素坐标），用于生成与圆角边界平行的外圈街道中心线
  function insetPolyPx(pts, d) {
    var n = pts.length, out = [], area = 0;
    for (var i = 0; i < n; i++) {
      var p = pts[i], q = pts[(i + 1) % n];
      area += p[0] * q[1] - q[0] * p[1];
    }
    var dir = area > 0 ? 1 : -1;
    for (var j = 0; j < n; j++) {
      var a = pts[(j + n - 1) % n], b = pts[j], c = pts[(j + 1) % n];
      var e1x = b[0] - a[0], e1y = b[1] - a[1], l1 = Math.hypot(e1x, e1y) || 1;
      var e2x = c[0] - b[0], e2y = c[1] - b[1], l2 = Math.hypot(e2x, e2y) || 1;
      var n1x = -e1y / l1 * dir, n1y = e1x / l1 * dir;
      var n2x = -e2y / l2 * dir, n2y = e2x / l2 * dir;
      var nx = n1x + n2x, ny = n1y + n2y, nl = Math.hypot(nx, ny) || 1;
      nx /= nl; ny /= nl;
      var sc = d / Math.max(0.5, nx * n1x + ny * n1y);
      out.push([b[0] + nx * sc, b[1] + ny * sc]);
    }
    return out;
  }
  // 场地边界先向外扩 36px 再倒圆角（半径 64px）：边缘建筑全部落在环道与场景以内，轮廓更像岛屿
  var SITE_ROUND_PX = roundPolyPx(insetPolyPx(SITE_PX, -36), 64, 10);
  var SITE = SITE_ROUND_PX.map(function (p) { return P(p[0], p[1]); });
  var PLATE = 3;

  // 按色调缓存的屋面材质（深色 / 彩色屋顶），夜间主题会统一提亮
  var toneMats = {};
  function toneMat(hex) {
    if (!toneMats[hex]) {
      var m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.86, metalness: 0 });
      m.userData.day = hex;
      toneMats[hex] = m;
    }
    return toneMats[hex];
  }

  function shapeFrom(pts) {
    var s = new THREE.Shape();
    pts.forEach(function (p, i) { i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1]); });
    s.closePath();
    return s;
  }
  function shrink(pts, d) {
    var cx = 0, cz = 0;
    pts.forEach(function (p) { cx += p[0]; cz += p[1]; });
    cx /= pts.length; cz /= pts.length;
    return pts.map(function (p) {
      var dx = p[0] - cx, dz = p[1] - cz, len = Math.hypot(dx, dz) || 1;
      return [p[0] - dx / len * d, p[1] - dz / len * d];
    });
  }
  function glowTex(r, g, b) {
    var c = document.createElement("canvas");
    c.width = c.height = 256;
    var x = c.getContext("2d");
    var gr = x.createRadialGradient(128, 128, 0, 128, 128, 126);
    gr.addColorStop(0, "rgba(" + r + "," + g + "," + b + ",0.55)");
    gr.addColorStop(0.42, "rgba(" + r + "," + g + "," + b + ",0.16)");
    gr.addColorStop(1, "rgba(" + r + "," + g + "," + b + ",0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 256, 256);
    var t = new THREE.CanvasTexture(c);
    return t;
  }

  // shadow catcher under everything
  var catcher = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.ShadowMaterial({ opacity: 0.22 }));
  catcher.rotation.x = -Math.PI / 2;
  catcher.position.y = 0;
  catcher.receiveShadow = true;
  scene.add(catcher);

  var plate = new THREE.Mesh(new THREE.ExtrudeGeometry(shapeFrom(SITE), { depth: PLATE, bevelEnabled: false }), MAT.plate);
  plate.rotation.x = -Math.PI / 2;
  plate.castShadow = true;
  plate.receiveShadow = true;
  scene.add(plate);

  var groundGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(560, 430),
    new THREE.MeshBasicMaterial({ map: glowTex(236, 244, 251), transparent: true, opacity: 0.03, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.y = 0.25;
  groundGlow.material.fog = false;
  scene.add(groundGlow);

  /* ---------------- atmosphere: haze, sun glow, light shafts ---------------- */
  scene.fog = new THREE.Fog(0xf5f8fb, 900, 1800);

  var sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex(255, 255, 255), color: 0xffffff, transparent: true, opacity: 0.06,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: false
  }));
  sunGlow.scale.set(470, 470, 1);
  sunGlow.position.set(-250, 300, -130);
  sunGlow.renderOrder = -3;
  scene.add(sunGlow);

  var plateAO = new THREE.Mesh(
    new THREE.PlaneGeometry(480, 340),
    new THREE.MeshBasicMaterial({ map: glowTex(24, 30, 24), transparent: true, opacity: 0.16, depthWrite: false, fog: false })
  );
  plateAO.rotation.x = -Math.PI / 2;
  plateAO.position.y = 0.14;
  scene.add(plateAO);

  function shaftTex() {
    var c = document.createElement("canvas");
    c.width = 128; c.height = 512;
    var x = c.getContext("2d");
    var g = x.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,255,.6)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 512);
    var v = x.createLinearGradient(0, 0, 0, 512);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(0.34, "rgba(0,0,0,1)");
    v.addColorStop(0.78, "rgba(0,0,0,.55)");
    v.addColorStop(1, "rgba(0,0,0,0)");
    x.globalCompositeOperation = "destination-in";
    x.fillStyle = v; x.fillRect(0, 0, 128, 512);
    return new THREE.CanvasTexture(c);
  }
  var shaftMap = shaftTex();
  var shafts = [];
  [[-168, 150, -128, 0.36, 300, 540, 0.9],
   [-58, 178, -168, 0.28, 230, 460, 1.0],
   [52, 196, -196, 0.2, 170, 380, 0.7]].forEach(function (s) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(s[4], s[5]), new THREE.MeshBasicMaterial({
      map: shaftMap, color: 0xffffff, transparent: true, opacity: 0.08,
      depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false
    }));
    m.position.set(s[0], s[1], s[2]);
    m.rotation.z = s[3];
    m.renderOrder = -2;
    m.userData = { base: 0.08, scale: s[6], phase: Math.random() * 6.28 };
    scene.add(m);
    shafts.push(m);
  });

  // perimeter curb
  (function () {
    var pts = shrink(SITE, 0.6).map(function (p) { return new THREE.Vector3(p[0], PLATE + 0.05, p[1]); });
    pts.push(pts[0].clone());
    var lg = new THREE.BufferGeometry().setFromPoints(pts);
    scene.add(new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xaebbc6, transparent: true, opacity: 0.8 })));
  })();

  /* ---------------- streets traced from the green lines ---------------- */
  var ROADS = [];
  function roadSeg(x0, y0, x1, y1, wPx) {
    var p0 = P(x0, y0), p1 = P(x1, y1);
    var dx = p1[0] - p0[0], dz = p1[1] - p0[1];
    var len = Math.hypot(dx, dz);
    var m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.24, wPx * S), MAT.road);
    m.position.set((p0[0] + p1[0]) / 2, PLATE - 0.1, (p0[1] + p1[1]) / 2);
    m.rotation.y = -Math.atan2(dz, dx);
    m.receiveShadow = true;
    scene.add(m);
    ROADS.push({ x: m.position.x, z: m.position.z, w: len, d: wPx * S, rot: m.rotation.y });
  }
  function roadX(px, y0, y1, wPx) { roadSeg(px, y0, px, y1, wPx); }
  function roadZ(py, x0, x1, wPx) { roadSeg(x0, py, x1, py, wPx); }

  // outer boundary street (green perimeter)：沿圆角场地边界向内偏移 15px，转角自动圆弧化
  var PERIM = insetPolyPx(SITE_ROUND_PX, 15);
  // 东侧外圈环道整体向左收一点（为东侧研发楼让出足够间距）
  PERIM = PERIM.map(function (p) {
    var k = Math.max(0, Math.min(1, (p[0] - 950) / 55));
    return [p[0] - 10 * k, p[1]];
  });
  for (var pi = 0; pi < PERIM.length; pi++) {
    var pa = PERIM[pi], pb = PERIM[(pi + 1) % PERIM.length];
    var pl = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) || 1;
    var ex = Math.min(8, pl * 0.35) / pl;            // 每段两端略微延伸，填补圆弧转折处的外侧缺口
    roadSeg(pa[0] - (pb[0] - pa[0]) * ex, pa[1] - (pb[1] - pa[1]) * ex,
            pb[0] + (pb[0] - pa[0]) * ex, pb[1] + (pb[1] - pa[1]) * ex, 18);
  }
  // internal street grid (green lines)（两端延伸至外扩后的环道）
  roadX(296, 12, 670, 18);           // V1 左列街区纵街
  roadX(568, 8, 720, 20);            // V2 中右主干道
  roadX(772, 556, 734, 14);          // V3 花园东侧街
  roadZ(213, 28, 568, 18);           // H1 北横街
  roadZ(441, 28, 568, 18);           // H2 南横街
  roadSeg(568, 545, 772, 560, 14);   // H3 花园北侧街

  /* ---------------- ground patches ---------------- */
  function patchPx(x0, y0, x1, y1, mat, yy) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry((x1 - x0) * S, (y1 - y0) * S), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(WX((x0 + x1) / 2), PLATE + (yy || 0.015), WZ((y0 + y1) / 2));
    m.receiveShadow = true;
    scene.add(m);
    return m;
  }
  function polyPatchPx(pts, mat, yy) {
    var sh = new THREE.Shape();
    pts.forEach(function (p, i) { i ? sh.lineTo(WX(p[0]), -WZ(p[1])) : sh.moveTo(WX(p[0]), -WZ(p[1])); });
    sh.closePath();
    var m = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = PLATE + (yy || 0.015);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  }
  function grassPolyPx(pts, yy) {
    return polyPatchPx(pts, MAT.grass, yy || 0.019);
  }
  // 各街区铺装
  patchPx(54, 40, 290, 208, MAT.yard);        // 西北厂区院坝
  patchPx(54, 222, 290, 434, MAT.yard);       // 西侧中部厂区院坝
  patchPx(300, 44, 558, 204, MAT.grass);      // 北中林地 / 苗圃
  patchPx(198, 222, 288, 342, MAT.grass, 0.03); // 西中林地草坪（略高于院坝）
  patchPx(648, 42, 840, 92, MAT.grass);       // 东北角林地上部草坪
  patchPx(748, 104, 840, 230, MAT.grass);     // 东北林地草坪
  patchPx(840, 142, 860, 230, MAT.grass);
  patchPx(860, 142, 990, 238, MAT.grass);     // 东北角林地
  patchPx(962, 240, 990, 440, MAT.grass);     // 研发楼东侧绿地
  patchPx(198, 345, 288, 432, MAT.apron);     // 西侧中部堆场
  patchPx(302, 220, 560, 434, MAT.yard);      // 中部厂区院坝
  patchPx(332, 268, 452, 304, MAT.apron);     // C-01 停车院
  patchPx(378, 382, 450, 438, MAT.apron);     // 重点厂房 C 前院
  patchPx(452, 332, 560, 438, MAT.apron);     // 重点厂房 D 院坝
  patchPx(66, 450, 290, 543, MAT.apron);      // 重点厂房 A 前广场
  patchPx(314, 452, 558, 618, MAT.apron);     // 重点联合厂房 B 院坝
  patchPx(576, 408, 970, 548, MAT.apron, 0.018); // 东南重点区上部地坪
  patchPx(646, 463, 760, 499, MAT.lightPave, 0.03); // 服装文化展示中心前浅色广场
  polyPatchPx([[646, 499], [760, 499], [760, 551.7], [646, 543.4], [646, 538], [678, 538], [678, 524], [646, 524]], MAT.lightPave, 0.03); // 浅色广场向南延伸至行政中心东侧街沿（避让行政楼前草坪）
  patchPx(580, 408, 658, 463, MAT.grass, 0.025); // 服装文化展示中心西侧草坪
  patchPx(752, 408, 804, 499, MAT.grass, 0.025); // 服装文化展示中心与智能装配车间之间草坪
  patchPx(774, 548, 990, 704, MAT.apron);     // 东南重点区下部地坪
  patchPx(574, 548, 764, 702, MAT.grass);     // 东南花园街区
  patchPx(582, 524, 678, 538, MAT.grass, 0.025); // 行政楼前草坪
  patchPx(625, 520, 639, 542, MAT.apron, 0.03);  // 行政楼入口步道
  patchPx(58, 544, 284, 582, MAT.grass);      // A 南侧绿地
  patchPx(312, 616, 556, 646, MAT.grass);     // B 南侧绿地
  // 两处绿地南侧至环道内缘的纯绿草坪（随场地边界斜向收边）
  grassPolyPx([[58, 582], [57.4, 598.0], [62.1, 600.3], [67.9, 602.2], [284, 657.2], [284, 582]]);
  grassPolyPx([[312, 646], [312, 663.1], [556, 708.0], [556, 646]]);
  patchPx(648, 93, 744, 238, MAT.yard);       // 东北拱形顶厂房院坝
  patchPx(580, 232, 866, 430, MAT.grass);     // 东北苗圃 / 农田（两处灰地改纯草坪）
  patchPx(774, 597, 839, 632, MAT.grass, 0.025); // 东南仓储区前草坪
  patchPx(648, 244, 653, 424, MAT.apron);     // 田间小路
  patchPx(736, 236, 741, 408, MAT.apron);
  patchPx(648, 298, 862, 302, MAT.apron);
  patchPx(842, 74, 882, 142, MAT.apron);      // 东北角场地
  patchPx(864, 240, 884, 408, MAT.apron);     // 梳状楼西侧通道
  patchPx(892, 298, 962, 312, MAT.apron);     // 梳状楼内院
  patchPx(892, 346, 962, 362, MAT.apron);
  patchPx(892, 400, 962, 438, MAT.apron);

  // formal garden (bottom centre-right block): cross axes, circular plaza, four swirl beds
  var GX = WX(667), GZ = WZ(621);
  (function () {
    var axis = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 22), MAT.road);
    axis.rotation.x = -Math.PI / 2;
    axis.position.set(GX, PLATE + 0.06, GZ);
    scene.add(axis);
    var cross = new THREE.Mesh(new THREE.PlaneGeometry(22, 2.0), MAT.road);
    cross.rotation.x = -Math.PI / 2;
    cross.position.set(GX, PLATE + 0.065, GZ);
    scene.add(cross);
    var plaza = new THREE.Mesh(new THREE.CircleGeometry(3.2, 40), MAT.road);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(GX, PLATE + 0.07, GZ);
    scene.add(plaza);
    var pondG = new THREE.Mesh(new THREE.CircleGeometry(1.45, 32), MAT.water);
    pondG.rotation.x = -Math.PI / 2;
    pondG.position.set(GX, PLATE + 0.085, GZ);
    scene.add(pondG);
    [[-4.0, -4.0, 0.6, 2.1], [-4.0, 4.0, -0.5, 2.0], [4.0, -4.0, 2.3, 2.0], [4.0, 4.0, 3.1, 2.1]].forEach(function (q) {
      var a = new THREE.Mesh(new THREE.RingGeometry(q[3] * 0.36, q[3], 34, 1, q[2], Math.PI * 1.6), MAT.road);
      a.rotation.x = -Math.PI / 2;
      a.position.set(GX + q[0], PLATE + 0.075, GZ + q[1]);
      scene.add(a);
    });
    var rim = new THREE.Mesh(new THREE.RingGeometry(11.3, 12.0, 4, 1), MAT.yard);
    rim.rotation.x = -Math.PI / 2;
    rim.rotation.z = Math.PI / 4;
    rim.position.set(GX, PLATE + 0.05, GZ);
    scene.add(rim);
  })();

  // A / B 南侧花园草坪：与右侧正式花园呼应的环步道 + 十字轴线 + 圆形广场水池 + 漩涡花坛
  (function () {
    function stripGarden(cx, cz, halfLen, halfDep, pondR) {
      var hl = halfLen - 0.6, hd = halfDep - 0.6;
      function flat(geo, mat, x, z, yy) {
        var m = new THREE.Mesh(geo, mat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(cx + x, PLATE + yy, cz + z);
        scene.add(m);
        return m;
      }
      // 矩形环形步道
      flat(new THREE.PlaneGeometry(hl * 2, 0.42), MAT.road, 0, hd, 0.052);
      flat(new THREE.PlaneGeometry(hl * 2, 0.42), MAT.road, 0, -hd, 0.052);
      flat(new THREE.PlaneGeometry(0.42, hd * 2 - 0.42), MAT.road, hl, 0, 0.052);
      flat(new THREE.PlaneGeometry(0.42, hd * 2 - 0.42), MAT.road, -hl, 0, 0.052);
      // 十字轴线 + 中央圆形广场与水池
      var axisLen = Math.min(hl - 4.6, halfLen * 0.76);
      flat(new THREE.PlaneGeometry(axisLen * 2, 1.25), MAT.road, 0, 0, 0.06);
      flat(new THREE.PlaneGeometry(1.2, hd * 1.55), MAT.road, 0, 0, 0.065);
      flat(new THREE.CircleGeometry(Math.min(2.15, hd * 0.72), 36), MAT.road, 0, 0, 0.07);
      flat(new THREE.CircleGeometry(pondR, 28), MAT.water, 0, 0, 0.085);
      // 轴线两端圆形节点
      [-1, 1].forEach(function (sd) {
        flat(new THREE.RingGeometry(0.62, 1.15, 28), MAT.road, sd * axisLen, 0, 0.068);
      });
      // 两侧对称漩涡花坛
      var rr = Math.min(1.3, hd * 0.46);
      var zz = Math.min(1.15, hd * 0.38);
      var xx = Math.min(7.4, hl * 0.36);
      [[-xx, -zz, 0.55], [-xx, zz, -0.45], [xx, -zz, 2.25], [xx, zz, 3.05]].forEach(function (q) {
        flat(new THREE.RingGeometry(rr * 0.42, rr, 30, 1, q[2], Math.PI * 1.55), MAT.road, q[0], q[1], 0.058);
      });
    }
    stripGarden(WX(171), WZ(563), 22.6, 3.8, 0.95);
    stripGarden(WX(434), WZ(631), 24.4, 3.0, 0.8);
  })();

  // 东南院落圆形广场
  (function () {
    var pl = new THREE.Mesh(new THREE.CircleGeometry(2.9, 36), MAT.road);
    pl.rotation.x = -Math.PI / 2;
    pl.position.set(WX(938), PLATE + 0.06, WZ(658));
    scene.add(pl);
    var wt = new THREE.Mesh(new THREE.CircleGeometry(1.25, 28), MAT.water);
    wt.rotation.x = -Math.PI / 2;
    wt.position.set(WX(938), PLATE + 0.075, WZ(658));
    scene.add(wt);
  })();

  // transmission pylons along the north boundary
  (function () {
    var pm = new THREE.MeshStandardMaterial({ color: 0xd2d2ca, roughness: 0.85 });
    function pylon(px, pz) {
      var g = new THREE.Group();
      var h = 20;
      [[-1.8, -1.6], [1.8, -1.6], [0, 1.7]].forEach(function (o) {
        var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, h, 4), pm);
        leg.position.set(o[0], h / 2, o[1]);
        leg.rotation.z = -o[0] * 0.018;
        leg.rotation.x = o[1] * 0.02;
        leg.castShadow = true;
        g.add(leg);
      });
      for (var i = 1; i <= 3; i++) {
        var arm = new THREE.Mesh(new THREE.BoxGeometry(7.6 - i * 1.1, 0.18, 0.18), pm);
        arm.position.y = h * 0.5 + i * 3.5;
        arm.castShadow = true;
        g.add(arm);
      }
      g.position.set(px, PLATE, pz);
      scene.add(g);
    }
    [WX(120), WX(300), WX(690), WX(800)].forEach(function (px) { pylon(px, WZ(34)); });
  })();

  /* ---------------- façade / roof detail ---------------- */
  function bandPlane(wm, hm, reps) {
    var geo = new THREE.PlaneGeometry(wm, hm);
    var uv = geo.attributes.uv;
    for (var i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * reps);
    uv.needsUpdate = true;
    return new THREE.Mesh(geo, MAT.glassBand);
  }

  // 厂房屋面光伏板材质与铺板工具（深蓝电池阵 + 浅灰边框），按屋面尺寸缩放 UV
  var PV_MAT = (function () {
    var c = document.createElement("canvas");
    c.width = 384; c.height = 384;
    var x = c.getContext("2d");
    x.fillStyle = "#90aac6"; x.fillRect(0, 0, 384, 384);
    for (var r = 0; r < 6; r++) {
      for (var q = 0; q < 6; q++) {
        x.fillStyle = (r + q) % 2 ? "#a0b9d3" : "#94afc9";
        x.fillRect(q * 64 + 4, r * 64 + 4, 56, 56);
        x.fillStyle = "rgba(215,228,240,0.7)";
        x.fillRect(q * 64 + 4, r * 64 + 28, 56, 2);
      }
    }
    x.strokeStyle = "#dbe6f0"; x.lineWidth = 5;
    x.strokeRect(2.5, 2.5, 379, 379);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if ("encoding" in t) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0.25 });
  })();
  function pvPanel(g, sx, sz, x, y, z) {
    var geo = new THREE.BoxGeometry(sx, 0.1, sz);
    var uv = geo.attributes.uv;
    for (var i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * sx / 3.0, uv.getY(i) * sz / 3.0);
    }
    uv.needsUpdate = true;
    var m = new THREE.Mesh(geo, PV_MAT);
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  }

  // 工业卷帘门材质（浅灰横向帘片）
  var SLAT_MAT = (function () {
    var c = document.createElement("canvas");
    c.width = 64; c.height = 128;
    var x = c.getContext("2d");
    x.fillStyle = "#b9bdbc"; x.fillRect(0, 0, 64, 128);
    for (var yy = 0; yy < 128; yy += 8) {
      x.fillStyle = "#8f9494"; x.fillRect(0, yy, 64, 2);
      x.fillStyle = "#d3d6d5"; x.fillRect(0, yy + 2, 64, 1.5);
    }
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if ("encoding" in t) t.encoding = THREE.sRGBEncoding;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.82, metalness: 0.08 });
  })();

  // 斑驳深灰卷材屋面材质（实景老厂房屋面）
  var ROOF_FELT_MAT = (function () {
    var c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    var x = c.getContext("2d");
    x.fillStyle = "#414649"; x.fillRect(0, 0, 512, 512);
    var seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var i = 0; i < 16; i++) {
      var gx = rnd() * 512, gy = rnd() * 512, gr = 60 + rnd() * 95;
      var grd = x.createRadialGradient(gx, gy, 4, gx, gy, gr);
      grd.addColorStop(0, rnd() > 0.5 ? "rgba(158,165,168,0.20)" : "rgba(18,22,24,0.22)");
      grd.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = grd;
      x.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    for (var k = 0; k < 110; k++) {
      var px = rnd() * 512, py = rnd() * 512, ww = 24 + rnd() * 115, hh = 4 + rnd() * 16;
      x.save();
      x.translate(px, py);
      x.rotate((rnd() - 0.5) * 0.8);
      x.fillStyle = rnd() > 0.4
        ? "rgba(148,155,158," + (0.10 + rnd() * 0.18).toFixed(2) + ")"
        : "rgba(16,20,22," + (0.10 + rnd() * 0.16).toFixed(2) + ")";
      x.beginPath();
      x.ellipse(0, 0, ww / 2, hh / 2, 0, 0, Math.PI * 2);
      x.fill();
      x.restore();
    }
    var t = new THREE.CanvasTexture(c);
    if ("encoding" in t) t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, metalness: 0.02 });
  })();

  // 四角半径解析：数字表示四角同半径，数组按 [东南, 西南, 西北, 东北] 分别指定（0 为直角）
  function rrRadii(rad) {
    if (Array.isArray(rad)) return rad;
    return [rad, rad, rad, rad];
  }
  function rrClamp(r, hw, hd) { return Math.max(0, Math.min(r, Math.min(hw, hd) - 0.02)); }
  // 沿半径增减（直角角点保持直角）
  function rrOffset(rad, delta) {
    return rrRadii(rad).map(function (v) { return v > 0.02 ? Math.max(0, v + delta) : 0; });
  }

  // 圆角矩形路径写入（XY 平面；Extrude 后 rotateX(-PI/2) 竖立成建筑体）
  function rrInto(p, hw, hd, rad) {
    var a = rrRadii(rad);
    var rSE = rrClamp(a[0], hw, hd), rSW = rrClamp(a[1], hw, hd), rNW = rrClamp(a[2], hw, hd), rNE = rrClamp(a[3], hw, hd);
    p.moveTo(hw, -hd + rSE);
    p.lineTo(hw, hd - rNE);
    if (rNE > 0.02) p.absarc(hw - rNE, hd - rNE, rNE, 0, Math.PI / 2, false); else p.lineTo(hw, hd);
    p.lineTo(-hw + rNW, hd);
    if (rNW > 0.02) p.absarc(-hw + rNW, hd - rNW, rNW, Math.PI / 2, Math.PI, false); else p.lineTo(-hw, hd);
    p.lineTo(-hw, -hd + rSW);
    if (rSW > 0.02) p.absarc(-hw + rSW, -hd + rSW, rSW, Math.PI, Math.PI * 1.5, false); else p.lineTo(-hw, -hd);
    p.lineTo(hw - rSE, -hd);
    if (rSE > 0.02) p.absarc(hw - rSE, -hd + rSE, rSE, Math.PI * 1.5, Math.PI * 2, false); else p.lineTo(hw, -hd);
    p.closePath();
  }

  // 圆角矩形外圈采样（世界 XZ，含外法线），用于窗带沿圆弧转角连续环绕
  function rrPts(hw, hd, rad, seg) {
    seg = seg || 8;
    var a = rrRadii(rad);
    var rSE = rrClamp(a[0], hw, hd), rSW = rrClamp(a[1], hw, hd), rNW = rrClamp(a[2], hw, hd), rNE = rrClamp(a[3], hw, hd);
    var pts = [];
    function add(x, z, nx, nz) {
      var q = pts[pts.length - 1];
      if (q && Math.abs(q.x - x) < 1e-6 && Math.abs(q.z - z) < 1e-6 && Math.abs(q.nx - nx) < 1e-6 && Math.abs(q.nz - nz) < 1e-6) return;
      pts.push({ x: x, z: z, nx: nx, nz: nz });
    }
    function arc(cx, cz, r, a0, a1) {
      if (r <= 0.02) return;
      for (var i = 1; i < seg; i++) {
        var ang = a0 + (a1 - a0) * i / seg;
        add(cx + r * Math.cos(ang), cz + r * Math.sin(ang), Math.cos(ang), Math.sin(ang));
      }
    }
    add(hw, -(hd - rNE), 1, 0);
    add(hw, hd - rSE, 1, 0);
    arc(hw - rSE, hd - rSE, rSE, 0, Math.PI / 2);
    add(hw - rSE, hd, 0, 1);
    add(-(hw - rSW), hd, 0, 1);
    arc(-hw + rSW, hd - rSW, rSW, Math.PI / 2, Math.PI);
    add(-hw, hd - rSW, -1, 0);
    add(-hw, -(hd - rNW), -1, 0);
    arc(-hw + rNW, -hd + rNW, rNW, Math.PI, Math.PI * 1.5);
    add(-(hw - rNW), -hd, 0, -1);
    add(hw - rNE, -hd, 0, -1);
    arc(hw - rNE, -hd + rNE, rNE, Math.PI * 1.5, Math.PI * 2);
    add(hw, -(hd - rNE), 1, 0);
    return pts;
  }

  // 沿圆角矩形环绕的连续带状网格（玻璃窗带）
  function ribbonMesh(g, hw, hd, r, off, y0, y1, mat) {
    var pts = rrPts(hw, hd, r, 8);
    var pos = [], uvs = [], idx = [], s = 0;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (i > 0) s += Math.sqrt(Math.pow(p.x - pts[i - 1].x, 2) + Math.pow(p.z - pts[i - 1].z, 2));
      var px = p.x + p.nx * off, pz = p.z + p.nz * off;
      pos.push(px, y0, pz, px, y1, pz);
      var u = s / 5.2;
      uvs.push(u, 0, u, 1);
    }
    for (var j = 0; j < pts.length - 1; j++) {
      var a = j * 2, b = a + 2;
      idx.push(a, a + 1, b + 1, a, b + 1, b);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    var m = new THREE.Mesh(geo, mat);
    g.add(m);
    return m;
  }

  // 圆角矩形外挑环带（红色挑檐 / 腰线 / 檐口装饰带）
  function ringMesh(g, hw, hd, rad, proj, inner, y0, bh, mat) {
    var shape = new THREE.Shape();
    rrInto(shape, hw + proj, hd + proj, rrOffset(rad, proj));
    var hole = new THREE.Path();
    rrInto(hole, hw - inner, hd - inner, rrOffset(rad, -inner));
    shape.holes.push(hole);
    var geo = new THREE.ExtrudeGeometry(shape, { depth: bh, bevelEnabled: false, curveSegments: 14 });
    geo.rotateX(-Math.PI / 2);
    var m = new THREE.Mesh(geo, mat);
    m.position.y = y0;
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  }

  // 圆角矩形实心板（屋面板）
  function slabMesh(g, hw, hd, rad, y0, th, mat) {
    var sh = new THREE.Shape();
    rrInto(sh, hw, hd, rad);
    var geo = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false, curveSegments: 14 });
    geo.rotateX(-Math.PI / 2);
    var m = new THREE.Mesh(geo, mat);
    m.position.y = y0;
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  }

  function seamLines(w, d, h, y0, y1, step) {
    var pos = [], xx, zz;
    for (xx = -w / 2 + step; xx < w / 2 - 0.2; xx += step) {
      pos.push(xx, y0, d / 2 + 0.03, xx, y1, d / 2 + 0.03);
      pos.push(xx, y0, -d / 2 - 0.03, xx, y1, -d / 2 - 0.03);
    }
    for (zz = -d / 2 + step; zz < d / 2 - 0.2; zz += step) {
      pos.push(w / 2 + 0.03, y0, zz, w / 2 + 0.03, y1, zz);
      pos.push(-w / 2 - 0.03, y0, zz, -w / 2 - 0.03, y1, zz);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return new THREE.LineSegments(geo, MAT.seam);
  }

  function facadeDetails(g, cfg, idx) {
    var w = cfg.w, d = cfg.d, h = cfg.h;
    var long = w >= d;
    var L = long ? w : d;
    var r0 = Math.sin(idx * 12.9898 + 4.1) * 43758.5453;
    r0 -= Math.floor(r0);

    if (L >= 9 && h >= 4.4) {
      var gh = Math.min(2.5, Math.max(1.4, h * 0.34));
      var gy = Math.max(1.55, h * 0.54);
      if (gy + gh / 2 > h - 0.55) gy = h - 0.55 - gh / 2;
      var len = L * 0.9;
      var reps = Math.max(1, Math.round(len / 10.4));
      if (long) {
        var bf = bandPlane(len, gh, reps);
        bf.position.set(0, gy, d / 2 + 0.07);
        g.add(bf);
        var bb = bandPlane(len, gh, reps);
        bb.position.set(0, gy, -d / 2 - 0.07);
        bb.rotation.y = Math.PI;
        g.add(bb);
      } else {
        var br = bandPlane(len, gh, reps);
        br.position.set(w / 2 + 0.07, gy, 0);
        br.rotation.y = Math.PI / 2;
        g.add(br);
        var bl = bandPlane(len, gh, reps);
        bl.position.set(-w / 2 - 0.07, gy, 0);
        bl.rotation.y = -Math.PI / 2;
        g.add(bl);
      }
    } else if (w >= 4.5 && h >= 3.4) {
      var n = Math.max(2, Math.min(4, Math.round(w / 3.4)));
      for (var wi = 0; wi < n; wi++) {
        var pw = bandPlane(1.6, 1.35, 0.62);
        pw.position.set(-w / 2 + (wi + 0.5) * (w / n), Math.min(h - 1.15, 2.5), d / 2 + 0.06);
        g.add(pw);
      }
    }

    if (h >= 4.6) g.add(seamLines(w, d, h, 0.5, h - 0.45, 4.2));

    if (!cfg.noDoor && (cfg.door || cfg.lines > 0)) {
      var door = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 0.16), MAT.dark);
      door.position.set(w * 0.18, 1.3, d / 2 + 0.09);
      g.add(door);
      var can = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 2.0), MAT.trim);
      can.position.set(w * 0.18, 3.4, d / 2 + 0.9);
      can.castShadow = true;
      g.add(can);
      var post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.3, 8), MAT.metal);
      post1.position.set(w * 0.18 - 2.3, 1.65, d / 2 + 1.78);
      g.add(post1);
      var post2 = post1.clone();
      post2.position.x = w * 0.18 + 2.3;
      g.add(post2);
    }
  }

  /* ---------------- buildings ---------------- */
  var buildings = [];

  // 重点建筑的专属细部（局部坐标：x 沿长边，+z 为南立面）
  function keyExtras(g, cfg) {
    var w = cfg.w, d = cfg.d, h = cfg.h;
    function box(bw, bh, bd, mat, x, y, z) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      g.add(m);
      return m;
    }
    if (cfg.key === "hallA") {
      // 成衣一号厂房（按实景照片重建）：浅粉墙四层长厂房 + 中央玻璃门厅与拱形玻璃顶
      // + 两侧浅青竖条 + 全屋面光伏阵列（沿用场景光伏色，不突兀）+ 红字招牌
      var hw = w / 2, hd = d / 2;
      var whiteW = toneMat(0xf2eee6);
      var tealW = toneMat(0xb9dbe0);
      var darkG = toneMat(0x2c4a63);
      var plinthW = toneMat(0xc9b8b1);
      // 勒脚与顶部白色女儿墙
      ringMesh(g, hw, hd, [0, 0, 0, 0], 0.02, 0.08, 0, 0.55, plinthW);
      box(w + 0.12, 0.34, 0.32, whiteW, 0, h + 0.17, hd - 0.16);
      box(w + 0.12, 0.34, 0.32, whiteW, 0, h + 0.17, -hd + 0.16);
      box(0.32, 0.34, d + 0.12, whiteW, hw - 0.16, h + 0.17, 0);
      box(0.32, 0.34, d + 0.12, whiteW, -hw + 0.16, h + 0.17, 0);
      // 屋面全铺光伏阵列（分块 + 灰色检修通道，颜色与园区光伏屋面一致）
      box(w - 0.5, 0.12, d - 0.5, toneMat(0xaab8c4), 0, h + 0.08, 0);
      var nBlk = Math.max(1, Math.round(w / 8.5));
      var availW = w - 1.5;
      var gap = 0.5;
      var blkW = (availW - (nBlk - 1) * gap) / nBlk;
      for (var bi = 0; bi < nBlk; bi++) {
        pvPanel(g, blkW, d - 1.25, -availW / 2 + blkW / 2 + bi * (blkW + gap), h + 0.28, 0);
      }
      // 三层白框窗阵（中部门厅两侧自动列数，东西山墙各 2 列）
      var fY = [1.95, 4.95, 7.9];
      var winHalf = 3.55;
      var nWin = Math.max(4, Math.round((hw - 0.9 - winHalf) / 1.9));
      [1, -1].forEach(function (side) {
        var zf = side * (hd + 0.045);
        var span = hw - 0.9 - winHalf;
        var pitch = span / nWin;
        [-1, 1].forEach(function (wing) {
          for (var ci = 0; ci < nWin; ci++) {
            var wx = wing * (winHalf + pitch * (ci + 0.5));
            for (var fi = 0; fi < fY.length; fi++) {
              box(1.52, 1.72, 0.1, whiteW, wx, fY[fi], zf);
              box(1.26, 1.46, 0.14, darkG, wx, fY[fi], zf + side * 0.012);
            }
          }
        });
      });
      [1, -1].forEach(function (xw) {
        var xf = xw * (hw + 0.05);
        [-1.8, 1.8].forEach(function (zc) {
          for (var fi = 0; fi < fY.length; fi++) {
            box(0.1, 1.72, 1.52, whiteW, xf, fY[fi], zc);
            box(0.14, 1.46, 1.26, darkG, xf + xw * 0.012, fY[fi], zc);
          }
        });
      });
      // 中央玻璃门厅：暗色玻璃幕墙 + 白色竖梃横梁
      box(4.9, h - 0.9, 0.14, darkG, 0, (h - 0.9) / 2 + 0.35, hd + 0.08);
      for (var mi = -3; mi <= 3; mi++) {
        box(0.09, h - 0.9, 0.16, whiteW, mi * 0.8, (h - 0.9) / 2 + 0.35, hd + 0.1);
      }
      [2.2, 4.1, 6.0, 7.9, 9.5].forEach(function (my) {
        box(4.9, 0.1, 0.16, whiteW, 0, my, hd + 0.1);
      });
      // 两侧浅青色高大竖条（高出屋面）
      [1, -1].forEach(function (sx) {
        box(1.0, h + 0.65, 0.55, tealW, sx * 2.95, (h + 0.65) / 2 + 0.1, hd + 0.24);
        box(1.08, 0.16, 0.62, whiteW, sx * 2.95, h + 0.78, hd + 0.24);
      });
      // 顶部拱形玻璃顶（白色拱框 + 暗色玻璃）
      function mArchGeo(aw, ah) {
        var s = new THREE.Shape();
        var r = aw / 2;
        s.moveTo(-r, -ah / 2);
        s.lineTo(r, -ah / 2);
        s.lineTo(r, ah / 2 - r);
        s.absarc(0, ah / 2 - r, r, 0, Math.PI, false);
        s.lineTo(-r, -ah / 2);
        return new THREE.ShapeGeometry(s, 16);
      }
      var archFrame = new THREE.Mesh(mArchGeo(5.72, 3.1), whiteW);
      archFrame.position.set(0, h + 0.16, hd + 0.1);
      archFrame.castShadow = true; g.add(archFrame);
      var archGlass = new THREE.Mesh(mArchGeo(5.2, 2.62), darkG);
      archGlass.position.set(0, h + 0.16, hd + 0.14);
      g.add(archGlass);
      for (var am = -2; am <= 2; am++) {
        box(0.07, 0.92, 0.05, whiteW, am * 0.86, h + 1.22, hd + 0.17);
      }
      box(5.2, 0.09, 0.05, whiteW, 0, h + 0.28, hd + 0.17);
      // 门厅内红色 LED 字（“大杨集团 · 创国际名牌”）
      var millLedTex = (function () {
        var c = document.createElement("canvas");
        c.width = 512; c.height = 64;
        var x = c.getContext("2d");
        x.clearRect(0, 0, 512, 64);
        x.fillStyle = "#ff3b30";
        x.font = "bold 38px sans-serif";
        x.textAlign = "center";
        x.textBaseline = "middle";
        x.fillText("大杨集团 · 创国际名牌", 256, 34);
        var t = new THREE.CanvasTexture(c);
        if ("encoding" in t) t.encoding = THREE.sRGBEncoding;
        return t;
      })();
      var millLed = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 0.46), new THREE.MeshBasicMaterial({ map: millLedTex, transparent: true }));
      millLed.position.set(0, 6.55, hd + 0.19);
      g.add(millLed);
      // 底层玻璃门 + 白色门框 + 浅色雨棚 + 两级台阶（出挑控制在停车位前）
      box(3.5, 2.8, 0.16, toneMat(0x24313f), 0, 1.4, hd + 0.12);
      [1, -1].forEach(function (sx) {
        box(0.22, 2.9, 0.22, whiteW, sx * 1.86, 1.45, hd + 0.16);
      });
      box(0.12, 2.8, 0.18, whiteW, 0, 1.4, hd + 0.15);
      box(4.2, 0.16, 0.26, whiteW, 0, 2.95, hd + 0.16);
      box(4.0, 0.14, 0.95, whiteW, 0, 3.25, hd + 0.52);
      box(4.06, 0.07, 0.1, toneMat(0x9aa4ab), 0, 3.18, hd + 0.97);
      box(4.2, 0.14, 0.3, toneMat(0xd7d3c9), 0, 0.07, hd + 0.82);
      box(3.8, 0.14, 0.28, toneMat(0xd7d3c9), 0, 0.21, hd + 0.42);
      // 南立面入口两侧低矮绿篱
      [[-2.75, 0x8ea34c], [2.75, 0x7d9645]].forEach(function (hd2) {
        box(1.7, 0.46, 0.5, toneMat(hd2[1]), hd2[0], 0.32, hd + 0.42);
        box(1.8, 0.12, 0.6, toneMat(0x9d9a90), hd2[0], 0.06, hd + 0.42);
      });
    } else if (cfg.key === "blueHall") {
      // 服装文化展示中心（按实景照片重建）：白色高墙 + 淡蓝色平屋面
      // 屋面按照片布置：两排光伏板、通长玻璃采光顶、白色机房、末端冷却机组
      // 南立面窗带、通长玻璃门厅雨棚与白色招牌
      var hw = w / 2, hd = d / 2;
      var roofTone = toneMat(0x86c8ee);
      var darkGlass = toneMat(0x1d2a38);
      // 光伏板纹理（深蓝电池片阵列 + 浅灰边框）
      var solarTexB = (function () {
        var c = document.createElement("canvas");
        c.width = 512; c.height = 160;
        var x = c.getContext("2d");
        x.fillStyle = "#1a2c43"; x.fillRect(0, 0, 512, 160);
        for (var r = 0; r < 5; r++) {
          for (var q = 0; q < 16; q++) {
            x.fillStyle = (r + q) % 2 ? "#24405f" : "#213b58";
            x.fillRect(8 + q * 31.25, 8 + r * 29.6, 27.5, 25.6);
          }
        }
        x.strokeStyle = "#93a7bd"; x.lineWidth = 7; x.strokeRect(3, 3, 506, 154);
        var t = new THREE.CanvasTexture(c);
        if ("encoding" in t) t.encoding = THREE.sRGBEncoding;
        t.anisotropy = 4;
        return t;
      })();
      var solarMatB = new THREE.MeshStandardMaterial({ map: solarTexB, roughness: 0.45, metalness: 0.25 });

      // 白色女儿墙压顶（四面）与淡蓝色屋面
      box(w + 0.14, 0.38, 0.34, MAT.trim, 0, h + 0.17, hd - 0.17);
      box(w + 0.14, 0.38, 0.34, MAT.trim, 0, h + 0.17, -hd + 0.17);
      box(0.34, 0.38, d + 0.14, MAT.trim, hw - 0.17, h + 0.17, 0);
      box(0.34, 0.38, d + 0.14, MAT.trim, -hw + 0.17, h + 0.17, 0);
      box(w - 0.64, 0.16, d - 0.64, roofTone, 0, h + 0.1, 0);

      // 屋面南侧两排光伏板（分段铺开、朝南微倾）
      [hd - 1.15, hd - 2.35].forEach(function (pz) {
        var totalW = w * 0.84, segW = totalW / 4 - 0.18;
        for (var q = 0; q < 4; q++) {
          var sx = -totalW / 2 + totalW / 4 * (q + 0.5);
          var panel = new THREE.Mesh(new THREE.BoxGeometry(segW, 0.09, 0.92), solarMatB);
          panel.position.set(sx, h + 0.36, pz);
          panel.rotation.x = 0.22;
          panel.castShadow = true;
          g.add(panel);
        }
      });

      // 屋面中央通长玻璃采光顶（玻璃 + 金属框与竖梃）
      var skyX = 0.2, skyZ = -0.55, skyW = w * 0.5, skyH = 1.15, skyD = 2.0;
      box(skyW, skyH, skyD, toneMat(0x8fb4c8), skyX, h + 0.18 + skyH / 2, skyZ);
      var skF = bandPlane(skyW - 0.2, skyH - 0.1, 9);
      skF.position.set(skyX, h + 0.18 + skyH / 2, skyZ + skyD / 2 + 0.02); g.add(skF);
      var skB = bandPlane(skyW - 0.2, skyH - 0.1, 9);
      skB.position.set(skyX, h + 0.18 + skyH / 2, skyZ - skyD / 2 - 0.02); skB.rotation.y = Math.PI; g.add(skB);
      box(skyW + 0.14, 0.12, skyD * 0.55, MAT.metal, skyX, h + 0.18 + skyH + 0.06, skyZ);
      var mn = Math.round(skyW / 1.0);
      for (var mi = 0; mi <= mn; mi++) {
        var mx = skyX - skyW / 2 + mi * (skyW / mn);
        box(0.1, skyH, 0.12, MAT.metal, mx, h + 0.18 + skyH / 2, skyZ + skyD / 2 + 0.03);
        box(0.1, skyH, 0.12, MAT.metal, mx, h + 0.18 + skyH / 2, skyZ - skyD / 2 - 0.03);
      }
      box(0.14, skyH, skyD, MAT.metal, skyX - skyW / 2 - 0.02, h + 0.18 + skyH / 2, skyZ);
      box(0.14, skyH, skyD, MAT.metal, skyX + skyW / 2 + 0.02, h + 0.18 + skyH / 2, skyZ);

      // 屋面后部白色机房 / 楼梯间（淡蓝压顶、门洞与附属箱体）
      var phW = w * 0.3, phH = 1.85, phD = d * 0.27, phX = 2.9, phZ = -hd + 1.7;
      box(phW, phH, phD, MAT.trim, phX, h + 0.18 + phH / 2, phZ);
      box(phW + 0.14, 0.3, phD + 0.14, roofTone, phX, h + 0.18 + phH + 0.1, phZ);
      box(0.95, 1.35, 0.1, darkGlass, phX + 0.5, h + 0.18 + 0.68, phZ + phD / 2 + 0.04);
      box(1.3, 0.55, 1.1, MAT.metal, phX - 1.9, h + 0.18 + 0.28, phZ - 0.1);

      // 屋面东端冷却机组（三台：白色机箱 + 顶部风机 + 淡蓝管线）
      [[6.55, -3.5, 1.45, 0.95, 1.5], [6.55, -1.85, 1.45, 0.8, 1.3], [8.12, -3.5, 1.35, 1.1, 1.5]].forEach(function (u) {
        box(u[2], u[3], u[4], MAT.trim, u[0], h + 0.18 + u[3] / 2, u[1]);
        var fan = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.14, 12), toneMat(0x46515c));
        fan.position.set(u[0], h + 0.18 + u[3] + 0.05, u[1]);
        g.add(fan);
      });
      box(0.16, 0.16, 2.1, roofTone, 5.95, h + 0.5, -2.7);

      // 南立面：左侧 9 条竖长暗色玻璃窗
      for (var c = 0; c < 9; c++) {
        box(0.42, 5.8, 0.14, darkGlass, -7.7 + c * 0.7, 3.55, hd + 0.03);
      }
      // 南立面右上方 4 条竖向窗
      for (var c2 = 0; c2 < 4; c2++) {
        box(0.48, 3.1, 0.14, darkGlass, 4.25 + c2 * 1.22, 7.15, hd + 0.03);
      }

      // 南立面右侧通长玻璃门厅（玻璃幕墙 + 竖梃 + 深灰雨棚与白色檐口线）
      var canX0 = -1.55, canX1 = hw - 0.12, canW = canX1 - canX0, canCX = (canX0 + canX1) / 2;
      var gw = bandPlane(canW - 0.1, 2.9, 6);
      gw.position.set(canCX, 1.9, hd + 0.06); g.add(gw);
      var gn = 8;
      for (var gi = 0; gi <= gn; gi++) {
        box(0.1, 3.0, 0.14, MAT.metal, canX0 + gi * (canW / gn), 1.85, hd + 0.1);
      }
      box(canW + 0.12, 0.12, 0.18, MAT.metal, canCX, 3.36, hd + 0.1);
      box(canW + 0.2, 0.3, 1.55, toneMat(0x3d454f), canCX, 3.78, hd + 0.68);
      box(canW + 0.24, 0.1, 1.6, MAT.trim, canCX, 3.98, hd + 0.68);

      // 入口双开门与三级台阶
      var doorX = -0.15;
      box(2.5, 3.1, 0.18, MAT.trim, doorX, 1.55, hd + 0.14);
      box(1.9, 2.6, 0.1, MAT.dark, doorX, 1.36, hd + 0.25);
      box(0.07, 2.6, 0.12, MAT.metal, doorX, 1.36, hd + 0.28);
      [0.16, 0.32, 0.48].forEach(function (sh, si) {
        box(3.2, sh, 0.52, MAT.trim, doorX, sh / 2, hd + 1.52 - si * 0.5);
      });

      // 雨棚上方白色发光字招牌
      var signTex = (function () {
        var c = document.createElement("canvas");
        c.width = 1024; c.height = 128;
        var x = c.getContext("2d");
        x.clearRect(0, 0, 1024, 128);
        x.textAlign = "center";
        x.textBaseline = "middle";
        x.shadowColor = "rgba(190,220,255,0.55)";
        x.shadowBlur = 10;
        x.fillStyle = "#ffffff";
        x.font = "bold 68px 'Microsoft YaHei','SimHei','PingFang SC',sans-serif";
        x.fillText("大杨服装文化展示中心", 512, 54);
        x.shadowBlur = 0;
        x.font = "600 17px 'Segoe UI',Arial,sans-serif";
        x.fillStyle = "rgba(235,244,255,0.92)";
        x.fillText("DAYANG APPAREL CULTURE EXHIBITION CENTER", 512, 106);
        var t = new THREE.CanvasTexture(c);
        if ("encoding" in t) t.encoding = THREE.sRGBEncoding;
        t.anisotropy = 4;
        return t;
      })();
      var signMat = new THREE.MeshBasicMaterial({ map: signTex, transparent: true, depthWrite: false });
      var sign = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 1.275), signMat);
      sign.position.set(3.55, 4.76, hd + 0.07);
      g.add(sign);

      // 南立面基座绿化：低矮绿篱 + 球形灌木 + 入口两侧金色庭院灯
      box(6.4, 0.46, 0.62, toneMat(0x39623b), -5.35, 0.23, hd + 0.55);
      box(6.6, 0.46, 0.62, toneMat(0x39623b), 5.25, 0.23, hd + 0.55);
      [-8.2, -6.4, -4.6, -2.8, 2.4, 4.2, 6.0, 7.8].forEach(function (bx) {
        var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.5, 6), MAT.trunk);
        stem.position.set(bx, 0.7, hd + 0.55); g.add(stem);
        var ball = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), MAT.crown);
        ball.position.set(bx, 1.15, hd + 0.55);
        ball.castShadow = true;
        g.add(ball);
      });
      var goldMat = new THREE.MeshStandardMaterial({ color: 0xc9a253, roughness: 0.42, metalness: 0.55 });
      var bulbMat = new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffc86a, emissiveIntensity: 0.9, roughness: 0.5 });
      [-3.4, 3.6].forEach(function (lx) {
        var base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.3, 8), goldMat);
        base.position.set(lx, 0.15, hd + 1.55); g.add(base);
        var post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 2.5, 8), goldMat);
        post.position.set(lx, 1.55, hd + 1.55); g.add(post);
        var orb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), bulbMat);
        orb.position.set(lx, 2.95, hd + 1.55); g.add(orb);
      });
    } else if (cfg.key === "adminHall") {
      // 行政办公楼（按实景照片重建）：五层白色对称办公楼 + 深灰四坡屋面 + 白色檐口
      // + 规则窗阵与两端竖向楼梯窗 + 楼前绿篱球形灌木
      var hw = w / 2, hd = d / 2;
      var slate = toneMat(0x434b56);
      var winMat = toneMat(0x24313f);
      // 白色檐口板与顶部压顶
      box(w + 0.5, 0.22, d + 0.5, MAT.trim, 0, h - 0.08, 0);
      // 深灰四坡屋面（屋脊沿长边）
      var rw = hw + 0.28, rd = hd + 0.28, rh = 1.55, ridge = rw - rd;
      var rv = [
        [-rw, 0, rd], [rw, 0, rd], [rw, 0, -rd], [-rw, 0, -rd],
        [-ridge, rh, 0], [ridge, rh, 0]
      ];
      var rTri = [0, 1, 5, 0, 5, 4, 2, 3, 4, 2, 4, 5, 3, 0, 4, 1, 2, 5];
      var rPts = [];
      for (var ti = 0; ti < rTri.length; ti++) {
        var vv = rv[rTri[ti]];
        rPts.push(vv[0], vv[1], vv[2]);
      }
      var roofGeo = new THREE.BufferGeometry();
      roofGeo.setAttribute("position", new THREE.Float32BufferAttribute(rPts, 3));
      roofGeo.computeVertexNormals();
      var roofMesh = new THREE.Mesh(roofGeo, slate);
      roofMesh.position.y = h + 0.02;
      roofMesh.castShadow = true;
      roofMesh.receiveShadow = true;
      g.add(roofMesh);
      var roofEdge = new THREE.LineSegments(new THREE.EdgesGeometry(roofGeo), MAT.line);
      roofEdge.position.y = h + 0.02;
      g.add(roofEdge);
      // 南立面五层规则窗阵（避开中央门厅凸出范围）
      var rowY = [1.7, 3.45, 5.2, 6.95, 8.65];
      var colsW = [-6.85, -5.4, -3.95, 4.1, 5.45, 6.8];
      rowY.forEach(function (wy) {
        colsW.forEach(function (wx) {
          box(0.85, 1.1, 0.16, winMat, wx, wy, hd + 0.02);
        });
        // 东西山墙小窗
        [-1.25, 1.25].forEach(function (wz) {
          box(0.16, 1.02, 0.85, winMat, hw + 0.02, wy, wz);
          box(0.16, 1.02, 0.85, winMat, -hw - 0.02, wy, wz);
        });
      });
      // 两端通高竖向楼梯窗
      [-7.82, 7.82].forEach(function (sx) {
        box(0.62, 6.5, 0.16, winMat, sx, 5.75, hd + 0.02);
        box(0.76, 0.12, 0.2, MAT.trim, sx, 9.06, hd + 0.03);
        box(0.76, 0.12, 0.2, MAT.trim, sx, 2.44, hd + 0.03);
      });
      // 楼前绿篱与球形灌木
      box(3.3, 0.45, 0.75, toneMat(0x39623b), -5.5, 0.22, hd + 0.72);
      box(3.0, 0.45, 0.75, toneMat(0x39623b), 5.6, 0.22, hd + 0.72);
      [-6.7, -4.3, 4.5, 6.7].forEach(function (bx) {
        var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.4, 6), MAT.trunk);
        stem.position.set(bx, 0.6, hd + 0.72); g.add(stem);
        var ball = new THREE.Mesh(new THREE.SphereGeometry(0.33, 10, 8), MAT.crown);
        ball.position.set(bx, 1.02, hd + 0.72);
        ball.castShadow = true;
        g.add(ball);
      });
    } else if (cfg.key === "portico") {
      // 行政楼中央门厅（按实景照片重建）：通高深色玻璃幕墙 + 白色弧形山花与红金徽章
      // + 深色雨棚、白色方柱、入口平台与三级台阶
      var hw = w / 2, hd = d / 2;
      var slate = toneMat(0x434b56);
      var winMat = toneMat(0x24313f);
      // 顶部灰色屋面盖板
      box(w - 0.5, 0.28, d - 0.5, slate, 0, h + 0.08, 0);
      // 白色弧形山花（半椭圆拱顶）
      var archShape = new THREE.Shape();
      archShape.moveTo(-2.3, 0);
      archShape.lineTo(2.3, 0);
      archShape.lineTo(2.3, 0.5);
      archShape.absellipse(0, 0.5, 2.3, 1.25, 0, Math.PI, false);
      archShape.lineTo(-2.3, 0);
      var archGeo = new THREE.ExtrudeGeometry(archShape, { depth: 0.32, bevelEnabled: false, curveSegments: 18 });
      var arch = new THREE.Mesh(archGeo, MAT.trim);
      arch.position.set(0, h, hd - 0.24);
      arch.castShadow = true;
      g.add(arch);
      var archEdge = new THREE.LineSegments(new THREE.EdgesGeometry(archGeo, 30), MAT.line);
      archEdge.position.copy(arch.position);
      g.add(archEdge);
      // 红金圆形徽章
      var emblemG = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 20), toneMat(0xd2a33e));
      emblemG.rotation.x = Math.PI / 2;
      emblemG.position.set(0, h + 1.05, hd + 0.12);
      g.add(emblemG);
      var emblemR = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.12, 20), toneMat(0xb1362d));
      emblemR.rotation.x = Math.PI / 2;
      emblemR.position.set(0, h + 1.05, hd + 0.15);
      g.add(emblemR);
      // 屋顶旗杆与红旗（由东侧展示中心移来）
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 4.2, 8), MAT.metal);
      pole.position.set(0, h + 0.2 + 2.1, hd - 0.8);
      g.add(pole);
      var flagMat = new THREE.MeshStandardMaterial({ color: 0xc7332b, roughness: 0.8, side: THREE.DoubleSide });
      var flag = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.85), flagMat);
      flag.position.set(0.68, h + 0.2 + 3.55, hd - 0.8);
      g.add(flag);
      // 深色玻璃幕墙分格纹理
      var curtainTex = (function () {
        var c = document.createElement("canvas");
        c.width = 256; c.height = 512;
        var x = c.getContext("2d");
        var gr = x.createLinearGradient(0, 0, 256, 512);
        gr.addColorStop(0, "#1b2a3a");
        gr.addColorStop(0.55, "#33475c");
        gr.addColorStop(1, "#1e2f41");
        x.fillStyle = gr; x.fillRect(0, 0, 256, 512);
        for (var r = 0; r < 6; r++) {
          for (var q = 0; q < 5; q++) {
            x.fillStyle = "rgba(" + (120 + ((r * 5 + q) % 3) * 25) + ",170,205," + (0.06 + ((r + q) % 3) * 0.04) + ")";
            x.fillRect(q * 51.2 + 2, r * 85.3 + 2, 47, 81);
          }
        }
        x.strokeStyle = "#7e8b98"; x.lineWidth = 3;
        for (var vx = 0; vx <= 256; vx += 51.2) { x.beginPath(); x.moveTo(vx, 0); x.lineTo(vx, 512); x.stroke(); }
        for (var hy = 0; hy <= 512; hy += 85.3) { x.beginPath(); x.moveTo(0, hy); x.lineTo(256, hy); x.stroke(); }
        x.strokeStyle = "#d7dde2"; x.lineWidth = 7; x.strokeRect(3.5, 3.5, 249, 505);
        var t = new THREE.CanvasTexture(c);
        if ("encoding" in t) t.encoding = THREE.sRGBEncoding;
        t.anisotropy = 4;
        return t;
      })();
      var curtainMat = new THREE.MeshStandardMaterial({ map: curtainTex, roughness: 0.28, metalness: 0.25 });
      // 通高深色玻璃幕墙与白色窗框
      var cw = 3.5, ch = 6.9, cy = 7.35;
      box(cw, ch, 0.14, curtainMat, 0, cy, hd + 0.03);
      box(0.16, ch + 0.2, 0.22, MAT.trim, -cw / 2 - 0.08, cy, hd + 0.06);
      box(0.16, ch + 0.2, 0.22, MAT.trim, cw / 2 + 0.08, cy, hd + 0.06);
      box(cw + 0.32, 0.2, 0.22, MAT.trim, 0, cy + ch / 2 + 0.1, hd + 0.06);
      box(cw + 0.32, 0.18, 0.22, MAT.trim, 0, cy - ch / 2 - 0.09, hd + 0.06);
      // 入口平台与三级台阶
      box(4.8, 0.6, 1.25, MAT.trim, 0, 0.3, hd + 0.65);
      [0, 1, 2].forEach(function (si) {
        var st = 0.45 - si * 0.15;
        box(4.6, st, 0.34, MAT.trim, 0, st / 2, hd + 1.45 + si * 0.34);
      });
      // 深色雨棚与金属边线
      box(5.0, 0.32, 1.9, toneMat(0x353c46), 0, 3.95, hd + 0.95);
      box(5.04, 0.08, 1.94, MAT.metal, 0, 4.15, hd + 0.95);
      // 白色方柱（前排 4 根 + 两侧靠墙 2 根）
      [-2.1, -0.75, 0.75, 2.1].forEach(function (cx) {
        box(0.36, 3.2, 0.36, MAT.trim, cx, 2.2, hd + 1.55);
      });
      [-2.15, 2.15].forEach(function (cx) {
        box(0.32, 3.2, 0.32, MAT.trim, cx, 2.2, hd + 0.25);
      });
      // 入口深色玻璃门与白色门框
      box(3.6, 2.9, 0.14, winMat, 0, 2.05, hd + 0.06);
      [-1.8, -0.6, 0.6, 1.8].forEach(function (fx) {
        box(0.1, 2.9, 0.18, MAT.trim, fx, 2.05, hd + 0.1);
      });
      box(3.7, 0.1, 0.18, MAT.trim, 0, 3.45, hd + 0.1);
    } else if (cfg.key === "lhall") {
      // L 形沿街成品仓（拐角斜切）：女儿墙压顶、玻璃窗带、立面分缝、内院雨棚与屋面肋条设备；
      // 东南斜切拐角面朝街口设入口玻璃门、雨棚与立柱
      var LP = cfg._local;                     // 局部平面轮廓（与主体同一坐标系）
      var lspan = function (z) {               // 轮廓在 z 处的水平截面 x 区间（用于裁剪屋肋）
        var lo = Infinity, hi = -Infinity;
        for (var i = 0; i < LP.length; i++) {
          var a = LP[i], b = LP[(i + 1) % LP.length];
          if ((a[1] - z) * (b[1] - z) > 0 || a[1] === b[1]) continue;
          var t = (z - a[1]) / (b[1] - a[1]);
          var x = a[0] + (b[0] - a[0]) * t;
          if (x < lo) lo = x;
          if (x > hi) hi = x;
        }
        return hi > lo ? [lo, hi] : null;
      };
      var xs = LP.map(function (q) { return q[0]; });
      var zs = LP.map(function (q) { return q[1]; });
      var xL = Math.min.apply(null, xs), xR = Math.max.apply(null, xs);
      var zT = Math.min.apply(null, zs), zB = Math.max.apply(null, zs);
      var xW = xR, zN = zB;                    // 竖翼西边 / 横条北边
      LP.forEach(function (q) {
        if (Math.abs(q[1] - zT) < 1e-6) xW = Math.min(xW, q[0]);
        if (Math.abs(q[0] - xL) < 1e-6) zN = Math.min(zN, q[1]);
      });
      var barX = (xL + xR) / 2, barZ = (zN + zB) / 2, wingX = (xW + xR) / 2, wingZ = (zT + zN) / 2;

      // 屋面盖板（沿 L 形轮廓内缩）与沿 x 向屋肋（按轮廓裁剪）
      var roofGeo = outlineGeo(insetPolyPx(LP, 0.3), 0, 0, 0.45);
      var roofMesh = new THREE.Mesh(roofGeo, MAT.roof);
      roofMesh.position.y = h - 0.03;
      roofMesh.castShadow = true;
      roofMesh.receiveShadow = true;
      g.add(roofMesh);
      var rz, rspan;
      for (rz = zN + 0.85; rz < zB - 0.4; rz += 0.85) {
        rspan = lspan(rz);
        if (rspan) box((rspan[1] - rspan[0]) * 0.94, 0.2, 0.42, MAT.rib, (rspan[0] + rspan[1]) / 2, h + 0.5, rz);
      }
      for (rz = zT + 0.85; rz < zN - 0.4; rz += 0.85) {
        rspan = lspan(rz);
        if (rspan) box((rspan[1] - rspan[0]) * 0.78, 0.2, 0.42, MAT.rib, (rspan[0] + rspan[1]) / 2, h + 0.5, rz);
      }

      var gy = h - 2.0, gh = 1.8;             // 玻璃窗带（两层）高度
      for (var ei = 0; ei < LP.length; ei++) {
        var ea = LP[ei], eb = LP[(ei + 1) % LP.length];
        var edx = eb[0] - ea[0], edz = eb[1] - ea[1];
        var elen = Math.hypot(edx, edz);
        var ux = edx / elen, uz = edz / elen;
        var nx = -uz, nz = ux;                 // 外法线
        var midX = (ea[0] + eb[0]) / 2, midZ = (ea[1] + eb[1]) / 2;
        var rotY = Math.atan2(-uz, ux);
        // 女儿墙白色压顶（沿轮廓逐边，含两条斜切边）
        var cop = box(elen + 0.34, 0.5, 0.34, MAT.trim, midX + nx * 0.04, h - 0.28, midZ + nz * 0.04);
        cop.rotation.y = rotY;

        // 立面玻璃窗带（两层）：长边通长窗带、山墙小窗；东南斜切拐角面设入口门
        var wm;
        if (elen > 4 && Math.abs(ux) > 0.1 && Math.abs(uz) > 0.1) {
          wm = bandPlane(elen * 0.55, gh, 0.8);
          wm.position.set(midX + nx * 0.07, gy, midZ + nz * 0.07); wm.rotation.y = rotY; g.add(wm);
          var dbox = function (bw, bh, bd, mat, along, yy, out) {
            var m = box(bw, bh, bd, mat, midX + ux * along + nx * out, yy, midZ + uz * along + nz * out);
            m.rotation.y = rotY;
            return m;
          };
          dbox(3.6, 2.7, 0.14, MAT.dark, 0, 1.35, 0.07);
          dbox(0.14, 2.7, 0.18, MAT.trim, 0, 1.35, 0.1);
          dbox(0.24, 2.9, 0.22, MAT.trim, -1.92, 1.45, 0.08);
          dbox(0.24, 2.9, 0.22, MAT.trim, 1.92, 1.45, 0.08);
          dbox(4.3, 0.22, 0.24, MAT.trim, 0, 2.82, 0.08);
          dbox(4.4, 0.16, 1.2, MAT.trim, 0, 0.08, 0.56);
        } else if (elen >= 5) {
          wm = bandPlane(elen * 0.9, gh, Math.max(1, Math.round(elen * 0.9 / 9)));
          wm.position.set(midX + nx * 0.07, gy, midZ + nz * 0.07); wm.rotation.y = rotY; g.add(wm);
        } else {
          wm = bandPlane(elen * 0.78, gh, Math.max(1, Math.round(elen / 4.2)));
          wm.position.set(midX + nx * 0.07, gy, midZ + nz * 0.07); wm.rotation.y = rotY; g.add(wm);
        }
      }

      // 立面竖向分缝（直边分段，短边取中点；斜切边不分缝）
      var sp = [];
      for (var ei2 = 0; ei2 < LP.length; ei2++) {
        var sa = LP[ei2], sb = LP[(ei2 + 1) % LP.length];
        var sdx = sb[0] - sa[0], sdz = sb[1] - sa[1];
        var slen = Math.hypot(sdx, sdz);
        var sux = sdx / slen, suz = sdz / slen;
        if (Math.abs(sux) > 0.1 && Math.abs(suz) > 0.1) continue;
        var snx = -suz, snz = sux;
        if (slen < 5) {
          sp.push([sa[0] + sux * slen / 2 + snx * 0.05, sa[1] + suz * slen / 2 + snz * 0.05]);
        } else {
          for (var sd = 4.2; sd < slen - 1.2; sd += 4.2) {
            sp.push([sa[0] + sux * sd + snx * 0.05, sa[1] + suz * sd + snz * 0.05]);
          }
        }
      }
      var spos = [];
      sp.forEach(function (q) { spos.push(q[0], 0.6, q[1], q[0], h - 0.55, q[1]); });
      var sgeo = new THREE.BufferGeometry();
      sgeo.setAttribute("position", new THREE.Float32BufferAttribute(spos, 3));
      g.add(new THREE.LineSegments(sgeo, MAT.seam));

      // 内院入口雨棚
      [-6.0, 4.0].forEach(function (dx) {
        box(2.4, 2.7, 0.16, MAT.dark, dx, 1.35, zN - 0.09);
        box(5.0, 0.22, 1.9, MAT.trim, dx, 3.45, zN - 0.95);
        var p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.35, 8), MAT.metal);
        p1.position.set(dx - 2.1, 1.68, zN - 1.72); g.add(p1);
        var p2 = p1.clone(); p2.position.x = dx + 2.1; g.add(p2);
      });

      // 屋面设备：空调机组、通风筒与采光带
      box(3.2, 0.85, 1.8, MAT.metal, -8.5, h + 0.95, barZ + 0.2);
      box(2.6, 0.75, 1.6, MAT.metal, 2.5, h + 0.9, barZ - 0.2);
      box(1.6, 0.7, 1.4, MAT.metal, wingX, h + 0.9, -4.6);
      var lv = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.1, 10), MAT.metal);
      lv.position.set(wingX, h + 1.0, -1.6); g.add(lv);
      var ls = new THREE.Mesh(new THREE.BoxGeometry(11, 0.16, 1.1), MAT.glass);
      ls.position.set(barX - 2.0, h + 0.68, barZ + 0.1); g.add(ls);
    } else if (cfg.key === "solarHall") {
      // 重点联合厂房（按实景照片重建）：白色三层通长窗带厂房 + 白色壁柱 + 屋面深蓝光伏阵列
      // + 白色女儿墙压顶 / 屋面机房；K-B3 南立面中央设通高玻璃幕墙、白弧形山花、小旗与入口台阶
      var hw = w / 2, hd = d / 2, longX = w >= d;
      var L = longX ? w : d, Dp = longX ? d : w;
      var darkWin = toneMat(0x24313f);

      // 白色屋面底板与四周女儿墙压顶
      box(w + 0.04, 0.24, d + 0.04, MAT.trim, 0, h + 0.11, 0);
      box(w + 0.1, 0.3, 0.26, MAT.trim, 0, h + 0.33, hd - 0.11);
      box(w + 0.1, 0.3, 0.26, MAT.trim, 0, h + 0.33, -hd + 0.11);
      box(0.26, 0.3, d + 0.1, MAT.trim, hw - 0.11, h + 0.33, 0);
      box(0.26, 0.3, d + 0.1, MAT.trim, -hw + 0.11, h + 0.33, 0);

      // 屋面光伏阵列：沿长边分块铺设，块间留白色检修通道
      var availL = L - 1.5, availD = Dp - 1.1;
      var nBlk = Math.max(1, Math.round(L / 9));
      var gap = 0.55;
      var blkW = (availL - (nBlk - 1) * gap) / nBlk;
      for (var bi = 0; bi < nBlk; bi++) {
        var lc = -L / 2 + 0.75 + blkW / 2 + bi * (blkW + gap);
        if (longX) pvPanel(g, blkW, availD, lc, h + 0.31, 0);
        else pvPanel(g, availD, blkW, 0, h + 0.31, lc);
      }

      // 屋面楼梯机房（白墙 + 浅蓝压顶 + 小窗）
      var hut = null;
      if (cfg.id === "K-B1") hut = [0, -hd + 2.2, 2.6, 1.3, 2.2];
      else if (cfg.id === "K-B2") hut = [hw - 2.8, -hd + 1.9, 2.8, 1.3, 2.1];
      else if (cfg.id === "K-B3") hut = [hw - 3.4, -hd + 2.0, 3.0, 1.4, 2.2];
      if (hut) {
        box(hut[2], hut[3], hut[4], MAT.trim, hut[0], h + 0.23 + hut[3] / 2, hut[1]);
        box(hut[2] + 0.16, 0.16, hut[4] + 0.16, toneMat(0x8fb1c9), hut[0], h + 0.23 + hut[3] + 0.08, hut[1]);
        box(0.9, 1.0, 0.12, darkWin, hut[0], h + 0.23 + 0.52, hut[1] + hut[4] / 2 + 0.04);
      }

      // 三层通长窗带
      var rowY = [h * 0.19, h * 0.47, h * 0.74];
      var gh = Math.min(1.45, h * 0.15);
      rowY.forEach(function (wy) {
        if (longX) {
          var bs = bandPlane(w * 0.94, gh, Math.max(2, Math.round(w / 5.2)));
          bs.position.set(0, wy, hd + 0.07); g.add(bs);
          var bn = bandPlane(w * 0.94, gh, Math.max(2, Math.round(w / 5.2)));
          bn.position.set(0, wy, -hd - 0.07); bn.rotation.y = Math.PI; g.add(bn);
          var be = bandPlane(d * 0.72, gh, Math.max(1, Math.round(d / 5.2)));
          be.position.set(hw + 0.07, wy, 0); be.rotation.y = Math.PI / 2; g.add(be);
          var bw = bandPlane(d * 0.72, gh, Math.max(1, Math.round(d / 5.2)));
          bw.position.set(-hw - 0.07, wy, 0); bw.rotation.y = -Math.PI / 2; g.add(bw);
        } else {
          var e1 = bandPlane(d * 0.94, gh, Math.max(2, Math.round(d / 5.2)));
          e1.position.set(hw + 0.07, wy, 0); e1.rotation.y = Math.PI / 2; g.add(e1);
          var e2 = bandPlane(d * 0.94, gh, Math.max(2, Math.round(d / 5.2)));
          e2.position.set(-hw - 0.07, wy, 0); e2.rotation.y = -Math.PI / 2; g.add(e2);
          var e3 = bandPlane(w * 0.72, gh, Math.max(1, Math.round(w / 5.2)));
          e3.position.set(0, wy, hd + 0.07); g.add(e3);
          var e4 = bandPlane(w * 0.72, gh, Math.max(1, Math.round(w / 5.2)));
          e4.position.set(0, wy, -hd - 0.07); e4.rotation.y = Math.PI; g.add(e4);
        }
      });

      // 白色竖向壁柱（打破通长窗带，入口范围避让）
      var nPier = Math.max(2, Math.round(L / 5.8));
      for (var pi = 0; pi <= nPier; pi++) {
        var pt = -L / 2 + L * pi / nPier;
        if (longX) {
          if (!(cfg.entrance && Math.abs(pt - cfg.entX) < 2.4)) {
            box(0.34, h - 0.5, 0.22, MAT.trim, pt, h / 2 + 0.1, hd + 0.06);
          }
          box(0.34, h - 0.5, 0.22, MAT.trim, pt, h / 2 + 0.1, -hd - 0.06);
        } else {
          box(0.22, h - 0.5, 0.34, MAT.trim, hw + 0.06, h / 2 + 0.1, pt);
          box(0.22, h - 0.5, 0.34, MAT.trim, -hw - 0.06, h / 2 + 0.1, pt);
        }
      }

      if (cfg.entrance) {
        var ex = cfg.entX || 0;
        var creamP = toneMat(0xe9e2d2);
        var creamD = toneMat(0xd8cfba);
        var glassW = toneMat(0x35505e);
        var woodP = toneMat(0x8a5a3c);
        var greenP = toneMat(0x4e7c3c);
        // 中央通高玻璃幕墙（按实景：墨绿玻璃 + 白色密集窗格）
        var entTex = (function () {
          var c = document.createElement("canvas");
          c.width = 256; c.height = 512;
          var x = c.getContext("2d");
          var gr = x.createLinearGradient(0, 0, 256, 512);
          gr.addColorStop(0, "#2b4a4d"); gr.addColorStop(0.5, "#3f6668"); gr.addColorStop(1, "#274247");
          x.fillStyle = gr; x.fillRect(0, 0, 256, 512);
          x.strokeStyle = "#d9e2e0"; x.lineWidth = 2.5;
          for (var vx = 0; vx <= 256; vx += 32) { x.beginPath(); x.moveTo(vx, 0); x.lineTo(vx, 512); x.stroke(); }
          for (var hy = 0; hy <= 512; hy += 36) { x.beginPath(); x.moveTo(0, hy); x.lineTo(256, hy); x.stroke(); }
          x.strokeStyle = "#f2f5f3"; x.lineWidth = 8; x.strokeRect(4, 4, 248, 504);
          var t = new THREE.CanvasTexture(c);
          if ("encoding" in t) t.encoding = THREE.sRGBEncoding;
          t.anisotropy = 4;
          return t;
        })();
        var entMat = new THREE.MeshStandardMaterial({ map: entTex, roughness: 0.28, metalness: 0.22 });
        var hallH = 8.9;
        box(5.0, hallH, 0.24, entMat, ex, hallH / 2, hd + 0.3);
        box(0.42, 9.15, 0.72, MAT.trim, ex - 2.72, 4.575, hd + 0.46);
        box(0.42, 9.15, 0.72, MAT.trim, ex + 2.72, 4.575, hd + 0.46);
        box(6.3, 0.42, 0.78, MAT.trim, ex, 9.02, hd + 0.48);
        // 入口底层：深色玻璃门 + 白门套 + 深色玻璃雨棚
        box(3.2, 2.9, 0.16, toneMat(0x223038), ex, 1.45, hd + 0.46);
        box(3.6, 0.22, 0.5, MAT.trim, ex, 3.0, hd + 0.55);
        box(4.8, 0.24, 1.25, toneMat(0x34454e), ex, 3.35, hd + 0.95);
        box(5.0, 0.1, 0.18, MAT.trim, ex, 3.24, hd + 1.55);
        // 白色半椭圆拱形屋面（筒形出挑）+ 拱顶红旗
        var entShape = new THREE.Shape();
        entShape.moveTo(-3.35, 0);
        entShape.lineTo(3.35, 0);
        entShape.lineTo(3.35, 0.22);
        entShape.absellipse(0, 0.22, 3.35, 1.5, 0, Math.PI, false);
        entShape.lineTo(-3.35, 0);
        var entGeo = new THREE.ExtrudeGeometry(entShape, { depth: 1.25, bevelEnabled: false, curveSegments: 20 });
        var entArch = new THREE.Mesh(entGeo, MAT.trim);
        entArch.position.set(ex, 9.12, hd + 0.28);
        entArch.castShadow = true;
        g.add(entArch);
        var entEdge = new THREE.LineSegments(new THREE.EdgesGeometry(entGeo, 30), MAT.line);
        entEdge.position.copy(entArch.position);
        g.add(entEdge);
        var ep = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.9, 8), MAT.metal);
        ep.position.set(ex, 11.6, hd + 0.62);
        g.add(ep);
        var efm = new THREE.MeshStandardMaterial({ color: 0xc7332b, roughness: 0.8, side: THREE.DoubleSide });
        var ef = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.6), efm);
        ef.position.set(ex + 0.5, 12.0, hd + 0.62);
        g.add(ef);
        // 两侧对称前脸：内塔（2 层小窗）+ 凹进露台翼（2 层白框小窗 + 屋顶花园）
        [-1, 1].forEach(function (sd) {
          var tx = ex + sd * 3.55;
          box(1.7, 8.1, 0.92, creamP, tx, 4.05, hd + 0.46);
          box(1.98, 0.24, 1.12, MAT.trim, tx, 8.16, hd + 0.48);
          box(1.82, 0.26, 0.98, MAT.trim, tx, 8.42, hd + 0.46);
          box(1.7, 0.62, 0.06, creamD, tx, 0.31, hd + 0.95);
          [2.55, 5.55].forEach(function (wy) {
            [-0.4, 0.4].forEach(function (wx) {
              box(0.62, 1.06, 0.08, MAT.trim, tx + wx, wy, hd + 0.94);
              box(0.46, 0.9, 0.13, glassW, tx + wx, wy, hd + 0.95);
            });
          });
          var wxc = ex + sd * 6.35;
          box(3.9, 6.9, 0.96, creamP, wxc, 3.45, hd + 0.48);
          box(4.08, 0.24, 1.16, MAT.trim, wxc, 6.98, hd + 0.5);
          box(3.9, 0.62, 0.06, creamD, wxc, 0.31, hd + 0.99);
          // 露台白色女儿墙 / 栏杆
          box(4.02, 0.4, 0.14, MAT.trim, wxc, 7.28, hd + 1.0);
          box(4.02, 0.1, 0.2, MAT.trim, wxc, 7.52, hd + 1.0);
          [-1.94, 1.94].forEach(function (sx2) {
            box(0.14, 0.4, 0.96, MAT.trim, wxc + sx2, 7.28, hd + 0.5);
          });
          // 两层白框小窗
          [1.95, 4.85].forEach(function (wy) {
            [-1.35, -0.45, 0.45, 1.35].forEach(function (wx) {
              box(0.82, 1.3, 0.08, MAT.trim, wxc + wx, wy, hd + 0.99);
              box(0.66, 1.14, 0.13, glassW, wxc + wx, wy, hd + 1.0);
              box(0.92, 0.08, 0.18, MAT.trim, wxc + wx, wy - 0.69, hd + 1.02);
            });
          });
          // 屋顶露台：绿植花池 + 棕色廊架 + 球形灌木
          box(3.5, 0.24, 0.3, greenP, wxc, 7.15, hd + 0.82);
          var gx = wxc + sd * 0.85;
          [-0.7, 0.7].forEach(function (px2) {
            [-0.4, 0.4].forEach(function (pz2) {
              box(0.08, 1.25, 0.08, woodP, gx + px2, 7.5, hd + 0.5 + pz2);
            });
          });
          var roofP = box(1.8, 0.12, 1.2, woodP, gx, 8.18, hd + 0.5);
          roofP.rotation.z = -sd * 0.16;
          [-1.3, -0.55, 0.3].forEach(function (bx2, bi2) {
            var bush = new THREE.Mesh(new THREE.SphereGeometry(0.24 + (bi2 % 2) * 0.06, 10, 8), MAT.crown);
            bush.position.set(wxc + sd * bx2, 7.5, hd + 0.42 + (bi2 % 2) * 0.25);
            bush.castShadow = true;
            g.add(bush);
          });
        });
        // 入口平台、宽台阶与两侧对称草坪
        box(6.2, 0.9, 1.3, MAT.trim, ex, 0.45, hd + 1.62);
        [0, 1, 2, 3].forEach(function (si) {
          var st = 0.78 - si * 0.16;
          box(5.8, st, 0.4, MAT.trim, ex, st / 2, hd + 2.42 + si * 0.4);
        });
        [-1, 1].forEach(function (sd) {
          var lx = ex + sd * 5.3;
          box(4.2, 0.1, 2.0, MAT.trim, lx, 0.05, hd + 3.05);
          box(3.9, 0.14, 1.7, toneMat(0x4c7a3a), lx, 0.07, hd + 3.05);
        });
      }
    } else if (cfg.key === "redOffice") {
      // 沿街精工车间（按实景照片重建）：米黄石材四层一体楼体 + 仅西南转角为圆弧
      // + 顶部砖红挑檐 / 檐下米白装饰带 / 底层红腰线 + 四排通长窗带环绕
      // + 屋面浅灰板 / 浅钢蓝光伏阵列 / 东南侧白色楼梯间（西侧临街入口）
      var hw = w / 2, hd = d / 2;
      var rr = cfg.roundR || [0, 1.9, 0, 0];
      var red = toneMat(0x97402d);
      var cream = toneMat(0xe6dcc4);
      var roofGray = toneMat(0x9ba4ae);
      var plinth = toneMat(0x9d9482);
      var darkWin = toneMat(0x24313f);
      // 屋面板 + 顶部砖红挑檐（外挑 0.62）+ 檐下米白装饰带
      slabMesh(g, hw - 0.1, hd - 0.1, rrOffset(rr, -0.1), h + 0.02, 0.14, roofGray);
      ringMesh(g, hw, hd, rr, 0.62, 0.12, h - 0.54, 0.72, red);
      ringMesh(g, hw, hd, rr, 0.22, 0.08, h - 1.26, 0.76, cream);
      // 底层顶部砖红腰线与深米灰基座
      ringMesh(g, hw, hd, rr, 0.2, 0.08, 3.56, 0.42, red);
      ringMesh(g, hw, hd, rr, 0.06, 0.08, 0, 0.5, plinth);
      // 四排通长窗带，沿圆弧转角连续环绕
      [2.32, 5.05, 6.72, h - 1.98].forEach(function (wy) {
        var gh = wy < 3 ? 1.4 : 1.22;
        ribbonMesh(g, hw, hd, rr, 0.05, wy - gh / 2, wy + gh / 2, MAT.glassBand);
      });
      // 屋面光伏阵列：西侧三列，东侧留中灰屋面与楼梯间
      var pvX1 = -hw + 0.75, pvX2 = 0.95;
      var pvW = (pvX2 - pvX1 - 0.5) / 3;
      for (var pi = 0; pi < 3; pi++) {
        pvPanel(g, pvW, 10.2, pvX1 + pvW / 2 + pi * (pvW + 0.25), h + 0.22, 0);
      }
      // 屋顶楼梯间（东南侧）+ 设备小箱
      var phW = 2.6, phH = 1.75, phD = 2.1, phX = 2.55, phZ = 3.7;
      var phBase = h + 0.14;
      box(phW, phH, phD, MAT.trim, phX, phBase + phH / 2, phZ);
      box(phW + 0.18, 0.16, phD + 0.18, roofGray, phX, phBase + phH + 0.08, phZ);
      box(1.0, 1.15, 0.12, darkWin, phX - 0.4, phBase + 0.95, phZ + phD / 2 + 0.04);
      box(0.12, 1.15, 0.9, darkWin, phX + phW / 2 + 0.04, phBase + 0.95, phZ);
      box(1.15, 0.55, 0.85, roofGray, 2.9, h + 0.44, -4.5);
      // 西立面临街入口：深色玻璃门 + 蓝白雨棚 + 入口平台（位于西侧直边段中点）
      box(0.16, 2.55, 2.2, darkWin, -hw - 0.07, 1.55, 0);
      [-1.15, 1.15].forEach(function (dz) {
        box(0.2, 2.65, 0.16, MAT.trim, -hw - 0.11, 1.58, dz);
      });
      box(0.2, 0.16, 2.5, MAT.trim, -hw - 0.11, 2.92, 0);
      box(0.8, 0.14, 3.2, toneMat(0x2f7fd4), -hw - 0.45, 3.12, 0);
      box(0.8, 0.1, 3.2, MAT.trim, -hw - 0.45, 3.25, 0);
      box(0.9, 0.2, 3.0, MAT.trim, -hw - 0.42, 0.1, 0);
    } else if (cfg.key === "tanHall") {
      // 精密加工车间（按实景照片重建）：米黄墙面厂房 + 深灰斑驳平屋面
      // + 砖红女儿墙压顶 / 四角竖向饰条 / 基座 + 上部成组高窗 + 南立面成排工业卷帘门
      var hw = w / 2, hd = d / 2;
      var red = toneMat(0x853223);
      var roofDark = toneMat(0x3a3e40);
      var wallLight = toneMat(0xe2d5ba);
      var sill = toneMat(0xe0d7c2);
      // 屋面：深灰斑驳卷材屋面 + 砖红女儿墙压顶
      slabMesh(g, hw - 0.02, hd - 0.02, [0, 0, 0, 0], h + 0.02, 0.18, roofDark);
      ringMesh(g, hw - 0.08, hd - 0.08, [0, 0, 0, 0], 0.12, 0.3, h + 0.02, 0.46, red);
      var roofTop = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.76, d - 0.76), ROOF_FELT_MAT);
      roofTop.rotation.x = -Math.PI / 2;
      roofTop.position.set(0, h + 0.207, 0);
      roofTop.receiveShadow = true;
      g.add(roofTop);
      // 屋面设备小箱
      box(0.9, 0.42, 0.7, toneMat(0x757a7c), 4.6, h + 0.4, -4.7);
      // 砖红基座与四角砖红竖向饰条
      ringMesh(g, hw, hd, [0, 0, 0, 0], 0.05, 0.08, 0, 0.42, red);
      [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (s) {
        box(0.26, h - 0.2, 0.08, red, s[0] * (hw - 0.13), h / 2 + 0.04, s[1] * (hd + 0.04));
        box(0.08, h - 0.2, 0.26, red, s[0] * (hw + 0.04), h / 2 + 0.04, s[1] * (hd - 0.13));
      });
      // 南立面：四樘工业卷帘门 + 浅色壁柱
      [-4.65, -1.55, 1.55, 4.65].forEach(function (dx) {
        box(2.6, 3.3, 0.14, SLAT_MAT, dx, 1.85, hd + 0.07);
        box(0.16, 3.45, 0.22, sill, dx - 1.38, 1.88, hd + 0.08);
        box(0.16, 3.45, 0.22, sill, dx + 1.38, 1.88, hd + 0.08);
        box(2.92, 0.18, 0.24, sill, dx, 3.64, hd + 0.08);
      });
      [-3.1, 0, 3.1].forEach(function (px) {
        box(0.38, 3.95, 0.12, wallLight, px, 2.15, hd + 0.04);
      });
      // 南/北立面上部高窗（各五组）
      [-5.1, -2.55, 0, 2.55, 5.1].forEach(function (cx) {
        var sf = bandPlane(1.9, 0.85, 0.75);
        sf.position.set(cx, 6.9, hd + 0.06); g.add(sf);
        box(2.06, 0.09, 0.12, sill, cx, 6.44, hd + 0.05);
        var sn = bandPlane(1.9, 0.85, 0.75);
        sn.position.set(cx, 6.9, -hd - 0.06); sn.rotation.y = Math.PI; g.add(sn);
        box(2.06, 0.09, 0.12, sill, cx, 6.44, -hd - 0.05);
      });
      // 东/西立面：上部高窗 + 中部小窗 + 底层窗带
      [-3.9, -1.3, 1.3, 3.9].forEach(function (cz) {
        var wu = bandPlane(1.7, 0.85, 0.65);
        wu.position.set(-hw - 0.06, 6.9, cz); wu.rotation.y = -Math.PI / 2; g.add(wu);
        box(0.12, 0.09, 1.86, sill, -hw - 0.05, 6.44, cz);
        var eu = bandPlane(1.7, 0.85, 0.65);
        eu.position.set(hw + 0.06, 6.9, cz); eu.rotation.y = Math.PI / 2; g.add(eu);
        box(0.12, 0.09, 1.86, sill, hw + 0.05, 6.44, cz);
        var wm = bandPlane(1.55, 1.05, 0.6);
        wm.position.set(-hw - 0.06, 4.55, cz); wm.rotation.y = -Math.PI / 2; g.add(wm);
        var em = bandPlane(1.55, 1.05, 0.6);
        em.position.set(hw + 0.06, 4.55, cz); em.rotation.y = Math.PI / 2; g.add(em);
        var wg = bandPlane(1.6, 1.35, 0.65);
        wg.position.set(-hw - 0.06, 2.1, cz); wg.rotation.y = -Math.PI / 2; g.add(wg);
        var eg = bandPlane(1.6, 1.35, 0.65);
        eg.position.set(hw + 0.06, 2.1, cz); eg.rotation.y = Math.PI / 2; g.add(eg);
      });
      // 北立面底层窗带
      [-4.2, -1.4, 1.4, 4.2].forEach(function (cx) {
        var ng = bandPlane(1.7, 1.35, 0.7);
        ng.position.set(cx, 2.1, -hd - 0.06); ng.rotation.y = Math.PI; g.add(ng);
      });
      // 西立面靠南侧人员小门
      box(0.12, 2.3, 1.1, toneMat(0x596066), -hw - 0.07, 1.25, 5.35);
      box(0.16, 2.4, 0.14, sill, -hw - 0.08, 1.3, 4.73);
      box(0.16, 2.4, 0.14, sill, -hw - 0.08, 1.3, 5.97);
      box(0.16, 0.14, 1.38, sill, -hw - 0.08, 2.52, 5.35);
    } else if (cfg.key === "pvBrickHall") {
      // 智能装配车间（按实景照片重建）：橙红砖多层厂房 + 三组大面积蓝色光伏屋面
      // 南北立面四开间三层白色框带形窗 + 砖砌壁柱，东西山墙成组窗，屋顶砖红女儿墙
      var hw = w / 2, hd = d / 2;
      var brickDark = toneMat(0x8c3c2a);
      var cream = toneMat(0xe4dac7);
      var roofGray = toneMat(0x8f8b84);
      // 屋面：深灰卷材 + 砖红女儿墙 + 米白压顶
      slabMesh(g, hw - 0.05, hd - 0.05, [0, 0, 0, 0], h + 0.02, 0.14, roofGray);
      ringMesh(g, hw, hd, [0, 0, 0, 0], 0.06, 0.24, h + 0.02, 0.36, brickDark);
      ringMesh(g, hw + 0.02, hd + 0.02, [0, 0, 0, 0], 0.12, 0.32, h + 0.38, 0.12, cream);
      // 三组大面积蓝色光伏阵列，中间留检修通道
      var mgn = 0.85, gap = 0.42;
      var pvW = (w - mgn * 2 - gap * 2) / 3;
      for (var pi = 0; pi < 3; pi++) {
        pvPanel(g, pvW, d - 1.65, -hw + mgn + pvW / 2 + pi * (pvW + gap), h + 0.26, 0);
      }
      // 深灰基座
      ringMesh(g, hw, hd, [0, 0, 0, 0], 0.04, 0.08, 0, 0.55, toneMat(0x77706a));
      // 开间划分
      var nBay = 4, margin = 0.55, pilW = 0.55;
      var bayW = (w - margin * 2 - pilW * (nBay - 1)) / nBay;
      var bayX = [];
      for (var bi = 0; bi < nBay; bi++) bayX.push(-hw + margin + bayW / 2 + bi * (bayW + pilW));
      var rowY = [2.25, h - 4.35, h - 1.55];
      var rowH = [1.35, 1.15, 1.2];
      [1, -1].forEach(function (side) {
        for (var ri = 0; ri < 3; ri++) {
          for (var bj = 0; bj < nBay; bj++) {
            var wm = bandPlane(bayW - 0.55, rowH[ri], (bayW - 0.55) / 2.1);
            wm.position.set(bayX[bj], rowY[ri], side * (hd + 0.07));
            if (side < 0) wm.rotation.y = Math.PI;
            g.add(wm);
            box(bayW - 0.3, 0.1, 0.14, cream, bayX[bj], rowY[ri] - rowH[ri] / 2 - 0.06, side * (hd + 0.05));
          }
        }
        for (var pk = 0; pk < nBay - 1; pk++) {
          var ppx = -hw + margin + bayW + pilW / 2 + pk * (bayW + pilW);
          box(pilW, h - 0.35, 0.16, brickDark, ppx, (h - 0.35) / 2 + 0.25, side * (hd + 0.06));
        }
        box(0.5, h - 0.35, 0.16, brickDark, -hw + 0.25, (h - 0.35) / 2 + 0.25, side * (hd + 0.06));
        box(0.5, h - 0.35, 0.16, brickDark, hw - 0.25, (h - 0.35) / 2 + 0.25, side * (hd + 0.06));
      });
      // 东/西山墙：三层成组窗 + 砖壁柱
      [-1, 1].forEach(function (sx) {
        for (var ri2 = 0; ri2 < 3; ri2++) {
          [-2.6, 0, 2.6].forEach(function (cz) {
            var ew = bandPlane(1.55, rowH[ri2] - 0.05, 0.8);
            ew.position.set(sx * (hw + 0.07), rowY[ri2], cz);
            ew.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
            g.add(ew);
            box(0.14, 0.1, 1.75, cream, sx * (hw + 0.05), rowY[ri2] - rowH[ri2] / 2 - 0.06, cz);
          });
        }
        [-hd + 0.25, 0, hd - 0.25].forEach(function (pz) {
          box(0.16, h - 0.35, 0.45, brickDark, sx * (hw + 0.06), (h - 0.35) / 2 + 0.25, pz);
        });
      });
      // 南立面入口：第 2、4 开间底层玻璃门 + 米白小雨棚
      [bayX[1], bayX[3]].forEach(function (dx) {
        box(1.9, 2.5, 0.14, toneMat(0x394652), dx, 1.5, hd + 0.08);
        box(0.16, 2.7, 0.2, cream, dx - 1.03, 1.55, hd + 0.1);
        box(0.16, 2.7, 0.2, cream, dx + 1.03, 1.55, hd + 0.1);
        box(2.3, 0.16, 0.95, cream, dx, 2.95, hd + 0.42);
        box(2.1, 0.14, 0.7, cream, dx, 0.09, hd + 0.4);
      });
    } else if (cfg.key === "brickLab") {
      // 研发楼（按实景照片重建）：五层橙红砖主楼 + 左侧高出屋面的楼梯塔楼
      // + 白色框成排带形窗 / 深砖红通高壁柱 + 右侧深褐雨棚主入口与台阶
      // + 西侧退台的两层附房与单层小附房
      var hw = w / 2, hd = d / 2;
      var brick = toneMat(cfg.tone || 0xb55434);
      var brickDark = toneMat(0x8b3b27);
      var cream = toneMat(0xe6ddcc);
      var roofGray = toneMat(0x6d6a66);
      var maroon = toneMat(0x693733);
      var maroonDark = toneMat(0x542b29);
      var towerW = 3.6;
      // 主屋面 + 砖红女儿墙 + 米白压顶
      slabMesh(g, hw - 0.08, hd - 0.08, [0, 0, 0, 0], h + 0.02, 0.14, roofGray);
      ringMesh(g, hw, hd, [0, 0, 0, 0], 0.06, 0.24, h + 0.02, 0.4, brickDark);
      ringMesh(g, hw + 0.02, hd + 0.02, [0, 0, 0, 0], 0.13, 0.32, h + 0.42, 0.12, cream);
      // 左侧楼梯间塔楼（南立面前角局部凸出，高出主屋面）+ 米白压顶
      var towerD = Math.min(4.6, d - 3.6), towerZ = hd - towerD / 2;
      box(towerW + 0.14, 1.85, towerD, brick, -hw + towerW / 2, h + 0.55, towerZ);
      box(towerW + 0.24, 0.14, towerD + 0.24, roofGray, -hw + towerW / 2, h + 1.545, towerZ);
      box(towerW + 0.24, 0.16, 0.14, cream, -hw + towerW / 2, h + 1.56, towerZ + towerD / 2 + 0.05);
      box(towerW + 0.24, 0.16, 0.14, cream, -hw + towerW / 2, h + 1.56, towerZ - towerD / 2 - 0.05);
      box(0.14, 0.16, towerD + 0.24, cream, -hw + towerW / 2 - towerW / 2 - 0.05, h + 1.56, towerZ);
      box(0.14, 0.16, towerD + 0.24, cream, -hw + towerW / 2 + towerW / 2 + 0.05, h + 1.56, towerZ);
      box(0.14, 0.28, towerD + 0.24, brickDark, -hw - 0.01, h + 1.39, towerZ);
      // 塔楼上部东侧小窗（面向屋面一侧）
      var tuw = bandPlane(1.5, 0.8, 0.7);
      tuw.position.set(-hw + towerW + 0.1, h + 0.62, towerZ);
      tuw.rotation.y = Math.PI / 2;
      g.add(tuw);
      // 五层楼面窗位（首层较高，上部四层等分）
      var floorY = [1.95, 4.85, 7.75, 10.65, 13.55];
      var winH = [1.5, 1.28, 1.28, 1.28, 1.28];
      // 主立面分跨：左侧 3.6m 楼梯塔 + 右侧三开间
      var bayZoneL = -hw + towerW, bayZoneR = hw - 0.45;
      var pilW = 0.42, bayW = (bayZoneR - bayZoneL - pilW * 2) / 3;
      var bayX = [];
      for (var bi = 0; bi < 3; bi++) bayX.push(bayZoneL + bayW / 2 + bi * (bayW + pilW));
      // 南/北立面：五层窗（三开间通长带形窗 + 楼梯间成对小窗）
      [1, -1].forEach(function (side) {
        for (var fi = 0; fi < 5; fi++) {
          var wy = floorY[fi], wh = winH[fi];
          [-0.72, 0.72].forEach(function (ox) {
            var stw = bandPlane(0.82, wh * 0.8, 0.45);
            stw.position.set(-hw + towerW / 2 + ox, wy, side * (hd + 0.07));
            if (side < 0) stw.rotation.y = Math.PI;
            g.add(stw);
            box(0.98, 0.09, 0.13, cream, -hw + towerW / 2 + ox, wy - wh * 0.4 - 0.05, side * (hd + 0.05));
          });
          for (var bj = 0; bj < 3; bj++) {
            var bw = bayW - 0.34;
            var bwm = bandPlane(bw, wh, bw / 1.95);
            bwm.position.set(bayX[bj], wy, side * (hd + 0.07));
            if (side < 0) bwm.rotation.y = Math.PI;
            g.add(bwm);
            box(bw + 0.18, 0.1, 0.13, cream, bayX[bj], wy - wh / 2 - 0.06, side * (hd + 0.05));
          }
        }
        [-hw + 0.22, bayZoneL - 0.1, (bayX[0] + bayX[1]) / 2, (bayX[1] + bayX[2]) / 2, hw - 0.22].forEach(function (px) {
          box(0.42, h - 0.55, 0.16, brickDark, px, (h - 0.55) / 2 + 0.15, side * (hd + 0.06));
        });
      });
      // 东立面：五层双组带形窗 + 壁柱
      var ewW = Math.min(3.6, d * 0.42), ewC = hd * 0.48;
      [-ewC, ewC].forEach(function (cz) {
        for (var fe = 0; fe < 5; fe++) {
          var ew = bandPlane(ewW, winH[fe], ewW / 2.05);
          ew.position.set(hw + 0.07, floorY[fe], cz);
          ew.rotation.y = Math.PI / 2;
          g.add(ew);
          box(0.13, 0.1, ewW + 0.16, cream, hw + 0.05, floorY[fe] - winH[fe] / 2 - 0.06, cz);
        }
      });
      [-(hd - 0.22), 0, hd - 0.22].forEach(function (pz) {
        box(0.16, h - 0.55, 0.42, brickDark, hw + 0.06, (h - 0.55) / 2 + 0.15, pz);
      });
      // 西立面上部三至五层窗（下部被附房遮挡）
      [-ewC, ewC].forEach(function (cz) {
        for (var fw = 1; fw < 5; fw++) {
          var ww = bandPlane(ewW, winH[fw], ewW / 2.05);
          ww.position.set(-hw - 0.07, floorY[fw], cz);
          ww.rotation.y = -Math.PI / 2;
          g.add(ww);
          box(0.13, 0.1, ewW + 0.16, cream, -hw - 0.05, floorY[fw] - winH[fw] / 2 - 0.06, cz);
        }
      });
      // 主入口：右开间底层玻璃门墙 + 白色门框 + 深褐雨棚 + 玻璃小雨棚与门柱 + 四级台阶
      var entX = bayX[2] - 0.15;
      box(3.4, 2.65, 0.16, toneMat(0x4c5a66), entX, 1.78, hd + 0.09);
      [-1.6, -0.55, 0.55, 1.6].forEach(function (ox) {
        box(0.11, 2.65, 0.22, cream, entX + ox, 1.78, hd + 0.11);
      });
      box(3.4, 0.14, 0.22, cream, entX, 3.16, hd + 0.11);
      box(4.3, 0.78, 1.35, maroon, entX, 3.62, hd + 0.68);
      box(4.46, 0.14, 1.46, maroonDark, entX, 4.08, hd + 0.72);
      box(4.46, 0.1, 1.46, maroonDark, entX, 3.27, hd + 0.72);
      box(3.6, 0.09, 1.15, toneMat(0x879299), entX, 3.0, hd + 0.56);
      [-1.65, 1.65].forEach(function (ox) {
        box(0.1, 3.2, 0.1, MAT.metal, entX + ox, 1.6, hd + 1.08);
      });
      for (var st = 0; st < 4; st++) {
        var sh = 0.52 - st * 0.13;
        box(4.7, sh, 0.5, toneMat(0xd8d2c6), entX, sh / 2, hd + 0.45 + st * 0.48);
      }
      // 西侧两层砖砌附房（与主楼相连，形成错落体量）
      var wbX = -hw - 2.2, wbW = 4.4, wbH = 6.6;
      var wbD = Math.min(8.4, d - 1.0), wbZ = hd - wbD / 2 - 0.4;
      box(wbW, wbH, wbD, brick, wbX, wbH / 2, wbZ);
      box(wbW + 0.16, 0.16, wbD + 0.16, cream, wbX, wbH + 0.04, wbZ);
      box(wbW + 0.04, 0.1, wbD + 0.04, roofGray, wbX, wbH + 0.16, wbZ);
      box(wbW + 0.06, 0.3, 0.2, brickDark, wbX, wbH + 0.3, wbZ + wbD / 2 - 0.08);
      box(wbW + 0.06, 0.3, 0.2, brickDark, wbX, wbH + 0.3, wbZ - wbD / 2 + 0.08);
      box(0.2, 0.3, wbD - 0.2, brickDark, wbX - wbW / 2 + 0.08, wbH + 0.3, wbZ);
      [2.0, 4.7].forEach(function (wy) {
        [-1.25, 0.95].forEach(function (ox) {
          var fs = bandPlane(1.85, 1.2, 0.9);
          fs.position.set(wbX + ox, wy, wbZ + wbD / 2 + 0.07);
          g.add(fs);
          box(1.98, 0.09, 0.12, cream, wbX + ox, wy - 0.66, wbZ + wbD / 2 + 0.05);
          var fn = bandPlane(1.85, 1.2, 0.9);
          fn.position.set(wbX + ox, wy, wbZ - wbD / 2 - 0.07);
          fn.rotation.y = Math.PI;
          g.add(fn);
        });
        [-1.55, 1.55].forEach(function (oz) {
          var fw2 = bandPlane(2.5, 1.2, 1.2);
          fw2.position.set(wbX - wbW / 2 - 0.07, wy, wbZ + oz);
          fw2.rotation.y = -Math.PI / 2;
          g.add(fw2);
          box(0.12, 0.09, 2.64, cream, wbX - wbW / 2 - 0.05, wy - 0.66, wbZ + oz);
        });
      });
      box(0.36, wbH - 0.2, 0.14, brickDark, wbX + wbW / 2 - 0.12, wbH / 2 + 0.02, wbZ + wbD / 2 + 0.05);
      // 单层小附房（两层附房西侧，进一步退台）
      var anX = wbX - wbW / 2 - 1.45, anZ = wbZ + 1.2, anW = 2.9, anD = Math.min(4.8, d - 3.4), anH = 3.8;
      box(anW, anH, anD, brick, anX, anH / 2, anZ);
      box(anW + 0.16, 0.16, anD + 0.16, cream, anX, anH + 0.04, anZ);
      box(anW + 0.04, 0.1, anD + 0.04, roofGray, anX, anH + 0.16, anZ);
      var anw = bandPlane(1.9, 1.25, 0.95);
      anw.position.set(anX, 2.15, anZ + anD / 2 + 0.07);
      g.add(anw);
      box(2.02, 0.09, 0.12, cream, anX, 1.48, anZ + anD / 2 + 0.05);
      var anw2 = bandPlane(2.4, 1.25, 1.15);
      anw2.position.set(anX - anW / 2 - 0.07, 2.15, anZ);
      anw2.rotation.y = -Math.PI / 2;
      g.add(anw2);
      // 屋顶小设备箱与细天线
      box(0.8, 0.5, 0.7, roofGray, -3.0, h + 0.42, -3.4);
      box(0.07, 3.0, 0.07, MAT.metal, 1.6, h + 2.2, -1.8);
    } else if (cfg.key === "tileOffice") {
      // 模组车间（按实景照片重建）：白色瓷砖四层办公楼
      // 白色方砖墙面 + 四层白框多格带形窗 + 屋顶蓝色双腰线 / 中部凸起楼梯塔
      // + 右开间暗色玻璃门厅、红色 LED 招牌、台阶与沿墙绿篱
      var hw = w / 2, hd = d / 2;
      var tileBase = toneMat(0xdfe4e3);
      var sill = toneMat(0xcdd4d3);
      var blueStripe = toneMat(0x4f9fd4);
      var blueStripe2 = toneMat(0x7fc0e4);
      var roofGray = toneMat(0x8b8e8e);
      // 白色方砖贴图（每格 0.3m，轻微色差）
      var tileTex = (function () {
        var c = document.createElement("canvas");
        c.width = 128; c.height = 128;
        var x = c.getContext("2d");
        x.fillStyle = "#c8cece"; x.fillRect(0, 0, 128, 128);
        for (var r = 0; r < 4; r++) for (var q = 0; q < 4; q++) {
          var v = ((r * 5 + q * 3) % 4) * 3;
          x.fillStyle = "rgb(" + (220 + v) + "," + (226 + v) + "," + (225 + v) + ")";
          x.fillRect(q * 32 + 1.5, r * 32 + 1.5, 29, 29);
        }
        var t = new THREE.CanvasTexture(c);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        if ("encoding" in t) t.encoding = THREE.sRGBEncoding;
        t.anisotropy = 4;
        return t;
      })();
      function wallMat(pw, ph) {
        var tx = tileTex.clone();
        tx.needsUpdate = true;
        tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
        tx.repeat.set(pw / 1.2, ph / 1.2);
        if ("encoding" in tx) tx.encoding = THREE.sRGBEncoding;
        return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.86, metalness: 0 });
      }
      function wall(x, y, z, pw, ph, ry) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), wallMat(pw, ph));
        m.position.set(x, y, z);
        if (ry) m.rotation.y = ry;
        m.receiveShadow = true;
        g.add(m);
        return m;
      }
      // 四立面白色瓷砖
      wall(0, h / 2, hd + 0.03, w - 0.04, h, 0);
      wall(0, h / 2, -hd - 0.03, w - 0.04, h, Math.PI);
      wall(hw + 0.03, h / 2, 0, d - 0.04, h, Math.PI / 2);
      wall(-hw - 0.03, h / 2, 0, d - 0.04, h, -Math.PI / 2);
      // 深灰勒脚 + 屋面 + 女儿墙与压顶
      ringMesh(g, hw, hd, [0, 0, 0, 0], 0.02, 0.08, 0, 0.5, toneMat(0x8e9494));
      slabMesh(g, hw - 0.06, hd - 0.06, [0, 0, 0, 0], h + 0.02, 0.14, roofGray);
      ringMesh(g, hw, hd, [0, 0, 0, 0], 0.08, 0.28, h + 0.02, 0.4, tileBase);
      ringMesh(g, hw + 0.02, hd + 0.02, [0, 0, 0, 0], 0.13, 0.32, h + 0.42, 0.12, sill);
      // 女儿墙双蓝腰线（四面环绕）
      ringMesh(g, hw + 0.02, hd + 0.02, [0, 0, 0, 0], 0.05, 0.13, h - 0.28, 0.16, blueStripe);
      ringMesh(g, hw + 0.02, hd + 0.02, [0, 0, 0, 0], 0.05, 0.13, h - 0.5, 0.09, blueStripe2);
      // 中偏右楼梯塔（高出屋面，蓝腰线延伸）
      var xT = -hw + w * 0.58, towerW = 2.5, towerH = 1.15;
      box(towerW, towerH + 0.3, d + 0.16, tileBase, xT, h + towerH / 2, 0);
      box(towerW + 0.3, 0.14, d + 0.46, sill, xT, h + towerH + 0.05, 0);
      box(towerW + 0.02, 0.15, d + 0.2, blueStripe, xT, h + 0.62, 0);
      box(towerW + 0.02, 0.08, d + 0.2, blueStripe2, xT, h + 0.36, 0);
      // 四层窗位
      var floorY = [2.15, 5.35, 8.4, 11.45];
      var winH = [1.6, 1.5, 1.5, 1.5];
      // 南/北立面开间：楼梯塔左侧三组 + 右侧两组
      var xL = -hw + 0.9, xR = hw - 0.9;
      var tw2 = towerW / 2 + 0.35, gapP = 0.5;
      var leftL = xL, leftR = xT - tw2;
      var lw = (leftR - leftL - gapP * 2) / 3;
      var winX = [];
      for (var wi = 0; wi < 3; wi++) winX.push(leftL + lw / 2 + wi * (lw + gapP));
      var rzL = xT + tw2, rw = (xR - rzL - gapP) / 2;
      var r1 = rzL + rw / 2, r2 = rzL + rw + gapP + rw / 2;
      winX.push(r1, r2);
      var entX = r1, entIdx = 3;
      [1, -1].forEach(function (side) {
        // 楼梯塔竖向窄窗（各层）
        for (var fi0 = 0; fi0 < 4; fi0++) {
          var twz = bandPlane(0.92, winH[fi0] * 0.82, 0.5);
          twz.position.set(xT, floorY[fi0], side * (hd + 0.08));
          if (side < 0) twz.rotation.y = Math.PI;
          g.add(twz);
          box(1.06, 0.09, 0.13, sill, xT, floorY[fi0] - winH[fi0] * 0.41 - 0.06, side * (hd + 0.06));
        }
        for (var fi = 0; fi < 4; fi++) {
          var wy = floorY[fi], wh = winH[fi];
          for (var ci = 0; ci < winX.length; ci++) {
            if (side > 0 && fi === 0 && ci === entIdx) continue; // 南立面底层入口位置
            var bw = (ci < 3 ? lw : rw) - 0.32;
            var wm = bandPlane(bw, wh, bw / 1.7);
            wm.position.set(winX[ci], wy, side * (hd + 0.08));
            if (side < 0) wm.rotation.y = Math.PI;
            g.add(wm);
            box(bw + 0.16, 0.1, 0.16, sill, winX[ci], wy - wh / 2 - 0.07, side * (hd + 0.06));
          }
        }
      });
      // 东、西山墙：上部三层靠近两端的小窗
      [-1, 1].forEach(function (sx) {
        for (var fs = 1; fs < 4; fs++) {
          [-(hd - 2.1), hd - 2.1].forEach(function (cz) {
            var sw = bandPlane(1.15, 1.15, 0.62);
            sw.position.set(sx * (hw + 0.08), floorY[fs], cz);
            sw.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
            g.add(sw);
            box(0.14, 0.09, 1.29, sill, sx * (hw + 0.06), floorY[fs] - 0.64, cz);
          });
        }
      });
      // 南立面主入口：暗色玻璃门 + 白框 + 红色 LED 招牌 + 雨棚 + 台阶
      box(2.35, 2.65, 0.18, toneMat(0x26323a), entX, 1.72, hd + 0.13);
      [-1.2, -0.06, 0.06, 1.2].forEach(function (ox) {
        box(ox === -0.06 || ox === 0.06 ? 0.09 : 0.16, 2.65, 0.24, sill, entX + ox, 1.72, hd + 0.15);
      });
      box(2.5, 0.16, 0.26, sill, entX, 3.08, hd + 0.15);
      // 红色 LED 招牌（Canvas 文字）
      var ledTex = (function () {
        var c = document.createElement("canvas");
        c.width = 512; c.height = 72;
        var x = c.getContext("2d");
        x.fillStyle = "#a51d20"; x.fillRect(0, 0, 512, 72);
        x.fillStyle = "#ffe9a8";
        x.font = "bold 38px 'Microsoft YaHei','PingFang SC',sans-serif";
        x.textAlign = "center"; x.textBaseline = "middle";
        x.fillText("大杨集团 · 创国际名牌", 256, 38);
        var t = new THREE.CanvasTexture(c);
        if ("encoding" in t) t.encoding = THREE.sRGBEncoding;
        return t;
      })();
      box(4.0, 0.62, 0.22, toneMat(0x5e1517), entX, 3.46, hd + 0.16);
      var led = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 0.54), new THREE.MeshBasicMaterial({ map: ledTex }));
      led.position.set(entX, 3.46, hd + 0.28);
      g.add(led);
      box(4.7, 0.14, 1.2, toneMat(0x2c3439), entX, 3.94, hd + 0.52);
      // 五级台阶
      for (var st = 0; st < 5; st++) {
        var sh = 0.56 - st * 0.11;
        box(4.6, sh, 0.42, toneMat(0xd6dbda), entX, sh / 2, hd + 0.42 + st * 0.4);
      }
      // 沿墙绿篱 + 台阶两侧盆栽
      [[entX - 4.3, 3.4], [entX + 4.1, 2.6]].forEach(function (hg, hi) {
        box(hg[1], 0.52, 0.72, toneMat(hi ? 0x6f8c46 : 0x5d7d42), hg[0], 0.3, hd + 0.55);
        box(hg[1] + 0.08, 0.12, 0.8, toneMat(0x8d9694), hg[0], 0.04, hd + 0.55);
      });
      [-2.65, 2.65].forEach(function (ox) {
        box(0.62, 0.46, 0.62, toneMat(0xb9bfbd), entX + ox, 0.3, hd + 0.95);
        var bush = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), toneMat(0x4f7a3e));
        bush.position.set(entX + ox, 0.86, hd + 0.95);
        bush.castShadow = true;
        g.add(bush);
      });
    } else if (cfg.key === "linkHall") {
      // 连廊（K-E67：K-E6 精密加工车间 — K-E7 模组车间；K-E68：K-E6 — K-E8a 衬衫车间）：
      // 浅灰廊体 + 白框玻璃带 + 白色平顶压顶；玻璃带沿连廊长边两侧；
      // cfg.base > 0 为架空连廊（四角立柱撑起廊体，下方净空可通行）
      var hw = w / 2, hd = d / 2;
      var trimC = toneMat(0xf0f1ee);
      var glassC = toneMat(0x2f4356);
      var base = cfg.base || 0;
      box(w + 0.12, 0.18, d + 0.12, trimC, 0, h + 0.09, 0);
      if (base > 0) {
        box(w + 0.06, 0.24, d + 0.06, trimC, 0, base + 0.12, 0);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) {
          box(0.32, base, 0.32, trimC, q[0] * (hw - 0.24), base / 2, q[1] * (hd - 0.24));
        });
      } else {
        ringMesh(g, hw, hd, [0, 0, 0, 0], 0.02, 0.08, 0, 0.4, trimC);
      }
      var alongX = w >= d;                    // 东西向连廊玻璃带在 ±z 面，南北向在 ±x 面
      var cy = base > 0 ? (base + h) / 2 : h * 0.55;
      var gH = base > 0 ? Math.min(2.5, h - base - 0.7) : 2.5;
      var fH = gH / 2 + 0.07, len = (alongX ? w : d) - 0.5;
      [1, -1].forEach(function (side) {
        if (alongX) {
          var zf = side * (hd + 0.05);
          box(len, gH, 0.1, glassC, 0, cy, zf);
          box(len + 0.2, 0.14, 0.14, trimC, 0, cy + fH, zf);
          box(len + 0.2, 0.14, 0.14, trimC, 0, cy - fH, zf);
          box(0.12, gH + 0.16, 0.14, trimC, 0, cy, zf);
        } else {
          var xf = side * (hw + 0.05);
          box(0.1, gH, len, glassC, xf, cy, 0);
          box(0.14, 0.14, len + 0.2, trimC, xf, cy + fH, 0);
          box(0.14, 0.14, len + 0.2, trimC, xf, cy - fH, 0);
          box(0.14, gH + 0.16, 0.12, trimC, xf, cy, 0);
        }
      });
    } else if (cfg.key === "plainHall") {
      // 简化厂房：纯色体块（墙/顶同色）+ 单条简化带形窗（去掉女儿墙、门洞、多层窗带等细节）
      var hw = w / 2, hd = d / 2;
      var BY = h * 0.55;
      if (w >= d) {
        var bw = w - 1.4;
        [1, -1].forEach(function (side) {
          var bm = bandPlane(bw, 1.2, bw / 1.3);
          bm.position.set(0, BY, side * (hd + 0.07));
          if (side < 0) bm.rotation.y = Math.PI;
          g.add(bm);
        });
      } else {
        var bl = d - 1.4;
        [1, -1].forEach(function (side) {
          var bm = bandPlane(bl, 1.2, bl / 1.3);
          bm.position.set(side * (hw + 0.07), BY, 0);
          bm.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
          g.add(bm);
        });
      }
    } else if (cfg.key === "panelHall") {
      // 中央缝制车间（按实景照片改造）：乳白色大板三层厂房
      // 乳白墙板 + 三层白框窗阵 + 平屋面女儿墙蓝绿双腰线与彩旗
      // + 偏左暗色玻璃门、金属雨棚、红色 LED 招牌、台阶与矮绿篱
      var hw = w / 2, hd = d / 2;
      var creamW = toneMat(cfg.tone || 0xeee7d8);
      var trimW = toneMat(0xf4f0e6);
      var roofGray = toneMat(0x8e8c88);
      var teal1 = toneMat(0x3f97a6);
      var teal2 = toneMat(0x74bcc4);
      // 乳白色大板贴图（每块板 1.2m，细缝分格）
      var pnTileTex = (function () {
        var c = document.createElement("canvas");
        c.width = 128; c.height = 128;
        var x = c.getContext("2d");
        x.fillStyle = "#cfc6b5"; x.fillRect(0, 0, 128, 128);
        for (var r = 0; r < 2; r++) for (var q = 0; q < 2; q++) {
          var v = ((r * 3 + q * 5) % 3) * 4;
          x.fillStyle = "rgb(" + (232 + v) + "," + (225 + v) + "," + (211 + v) + ")";
          x.fillRect(q * 64 + 1.5, r * 64 + 1.5, 61, 61);
        }
        var t = new THREE.CanvasTexture(c);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        if ("encoding" in t) t.encoding = THREE.sRGBEncoding;
        t.anisotropy = 4;
        return t;
      })();
      function pnWallMat(pw, ph) {
        var tx = pnTileTex.clone();
        tx.needsUpdate = true;
        tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
        tx.repeat.set(pw / 2.4, ph / 2.4);
        if ("encoding" in tx) tx.encoding = THREE.sRGBEncoding;
        return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.88, metalness: 0 });
      }
      function pnWall(px, py, pz, pw, ph, ry) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), pnWallMat(pw, ph));
        m.position.set(px, py, pz);
        if (ry) m.rotation.y = ry;
        m.receiveShadow = true;
        g.add(m);
        return m;
      }
      // 四立面米黄大板
      pnWall(0, h / 2, hd + 0.03, w - 0.04, h, 0);
      pnWall(0, h / 2, -hd - 0.03, w - 0.04, h, Math.PI);
      pnWall(hw + 0.03, h / 2, 0, d - 0.04, h, Math.PI / 2);
      pnWall(-hw - 0.03, h / 2, 0, d - 0.04, h, -Math.PI / 2);
      // 勒脚 + 平屋面 + 女儿墙与压顶
      ringMesh(g, hw, hd, [0, 0, 0, 0], 0.02, 0.08, 0, 0.45, toneMat(0x9c9588));
      slabMesh(g, hw - 0.06, hd - 0.06, [0, 0, 0, 0], h + 0.02, 0.14, roofGray);
      ringMesh(g, hw, hd, [0, 0, 0, 0], 0.06, 0.24, h + 0.02, 0.4, creamW);
      ringMesh(g, hw + 0.02, hd + 0.02, [0, 0, 0, 0], 0.1, 0.28, h + 0.42, 0.12, trimW);
      // 蓝绿双腰线（四面环绕）
      ringMesh(g, hw + 0.02, hd + 0.02, [0, 0, 0, 0], 0.05, 0.13, h - 0.2, 0.15, teal1);
      ringMesh(g, hw + 0.02, hd + 0.02, [0, 0, 0, 0], 0.05, 0.13, h - 0.42, 0.08, teal2);
      // 屋顶彩色三角旗（沿南/北檐口）
      var flagCols = [0xd8433c, 0xe8b93a, 0xd96a9c, 0x4fa35a, 0x3f8fd0];
      [1, -1].forEach(function (side) {
        for (var fi = 0; fi < 8; fi++) {
          var fx = -hw + 1.6 + fi * ((w - 3.2) / 7);
          box(0.05, 0.62, 0.05, MAT.metal, fx, h + 0.78, side * (hd - 0.12));
          var flag = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.34, 3), toneMat(flagCols[(fi + (side > 0 ? 0 : 2)) % flagCols.length]));
          flag.position.set(fx + 0.08, h + 1.0, side * (hd - 0.12));
          flag.rotation.z = -Math.PI / 2;
          g.add(flag);
        }
      });
      // 三层窗位（首层大窗，上部两层等距）
      var fY = [2.05, 5.05, 8.05], fH = [2.2, 1.6, 1.6];
      // 正门位于右侧（右起第二、三列窗之间下方）
      var entX = 5.7;
      // 南/北立面：左右各五列窗
      [1, -1].forEach(function (side) {
        for (var fi2 = 0; fi2 < 3; fi2++) {
          for (var ci = 0; ci < 10; ci++) {
            var col = ci < 5 ? -(ci + 0.5) * 1.9 : (ci - 4.5) * 1.9;
            if (side > 0 && fi2 === 0 && (Math.abs(col - 4.75) < 0.1 || Math.abs(col - 6.65) < 0.1)) continue; // 南立面底层入口位置
            var wm = bandPlane(1.3, fH[fi2], 1.8);
            wm.position.set(col, fY[fi2], side * (hd + 0.08));
            if (side < 0) wm.rotation.y = Math.PI;
            g.add(wm);
            box(1.44, 0.1, 0.16, trimW, col, fY[fi2] - fH[fi2] / 2 - 0.07, side * (hd + 0.06));
          }
        }
      });
      // 东、西山墙：两端各一列窗
      [-1, 1].forEach(function (sx) {
        for (var fs = 0; fs < 3; fs++) {
          var sy = fs === 0 ? 2.05 : fY[fs], sh = fs === 0 ? 1.8 : 1.5;
          [-(hd - 2.0), hd - 2.0].forEach(function (cz) {
            var sw = bandPlane(1.2, sh, 1.7);
            sw.position.set(sx * (hw + 0.08), sy, cz);
            sw.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
            g.add(sw);
            box(0.14, 0.1, 1.34, trimW, sx * (hw + 0.06), sy - sh / 2 - 0.06, cz);
          });
        }
        // 山墙窗下空调外机
        box(0.34, 0.48, 0.72, toneMat(0xd6d2c8), sx * (hw + 0.2), fY[1] - 1.0, 1.2);
      });
      // 南立面入口（偏左）：暗色玻璃门 + 浅色门框 + 金属雨棚双立柱 + 红色 LED 招牌 + 台阶
      box(1.7, 2.55, 0.16, toneMat(0x2e3a44), entX, 1.35, hd + 0.11);
      [-0.88, 0, 0.88].forEach(function (ox) {
        box(ox === 0 ? 0.08 : 0.14, 2.55, 0.2, trimW, entX + ox, 1.35, hd + 0.13);
      });
      box(1.9, 0.14, 0.2, trimW, entX, 2.68, hd + 0.13);
      // 红色 LED 招牌
      var pnLedTex = (function () {
        var c = document.createElement("canvas");
        c.width = 512; c.height = 72;
        var x = c.getContext("2d");
        x.fillStyle = "#a51d20"; x.fillRect(0, 0, 512, 72);
        x.fillStyle = "#ffe9a8";
        x.font = "bold 38px 'Microsoft YaHei','PingFang SC',sans-serif";
        x.textAlign = "center"; x.textBaseline = "middle";
        x.fillText("大杨集团 · 创国际名牌", 256, 38);
        var t = new THREE.CanvasTexture(c);
        if ("encoding" in t) t.encoding = THREE.sRGBEncoding;
        return t;
      })();
      box(3.3, 0.5, 0.16, toneMat(0x671618), entX, 3.02, hd + 0.14);
      var pnLed = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.44), new THREE.MeshBasicMaterial({ map: pnLedTex }));
      pnLed.position.set(entX, 3.02, hd + 0.23);
      g.add(pnLed);
      // 金属雨棚（薄板 + 双细柱，出挑控制在停车带之前）
      box(2.9, 0.13, 1.15, toneMat(0x6e7478), entX, 3.45, hd + 0.57);
      box(2.94, 0.08, 0.12, toneMat(0x4e5458), entX, 3.39, hd + 1.09);
      [-1.3, 1.3].forEach(function (ox) {
        box(0.09, 3.35, 0.09, MAT.metal, entX + ox, 1.68, hd + 0.98);
      });
      // 三级台阶
      for (var st2 = 0; st2 < 3; st2++) {
        var sh2 = 0.44 - st2 * 0.1;
        box(3.0, sh2, 0.34, toneMat(0xd6d1c5), entX, sh2 / 2, hd + 0.42 + st2 * 0.3);
      }
      // 入口两侧矮绿篱
      [[entX - 2.05, 0x9aa84e], [entX + 2.05, 0x7d9645]].forEach(function (hg) {
        box(1.2, 0.46, 0.56, toneMat(hg[1]), hg[0], 0.27, hd + 0.48);
        box(1.28, 0.1, 0.64, toneMat(0x9a9488), hg[0], 0.03, hd + 0.48);
      });
      // 屋面小通风机组
      box(1.2, 0.5, 0.9, roofGray, -4.5, h + 0.3, -1.2);
      box(0.9, 0.4, 0.8, roofGray, 3.8, h + 0.25, 1.0);
    } else if (cfg.key === "roseHall") {
       // 后整车间（按实景照片改造）：粉色墙面门面式平顶厂房
      // 粉色墙体 + 白色墙角柱/腰线/女儿墙 + 深灰平屋面
      // 南/北立面八开间高拱窗（白框深色玻璃、腰线分格）+ 中央拱窗入口、雨棚、台阶
      var hw = w / 2, hd = d / 2;
      var white = toneMat(0xf0ece2);
      var glassDark = toneMat(0x28323c);
      var roofDark = toneMat(0x4a4d55);
      var plinth = toneMat(0xb8ada8);
      // 勒脚 + 白色腰线
      ringMesh(g, hw, hd, [0, 0, 0, 0], 0.02, 0.09, 0, 0.5, plinth);
      ringMesh(g, hw, hd, [0, 0, 0, 0], 0.04, 0.14, h - 0.9, 0.2, white);
      // 平屋面：白色女儿墙 + 压顶 + 深灰屋面板
      ringMesh(g, hw, hd, [0, 0, 0, 0], 0.08, 0.26, h + 0.02, 0.42, white);
      ringMesh(g, hw, hd, [0, 0, 0, 0], 0.04, 0.3, h + 0.45, 0.1, white);
      slabMesh(g, hw - 0.02, hd - 0.02, [0, 0, 0, 0], h + 0.03, 0.14, roofDark);
      // 四角白色壁柱
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) {
        box(0.26, h, 0.26, white, c[0] * (hw - 0.05), h / 2, c[1] * (hd - 0.05));
      });
      // 拱形窗片
      function archGeo(aw, ah) {
        var s = new THREE.Shape();
        var r = aw / 2;
        s.moveTo(-r, -ah / 2);
        s.lineTo(r, -ah / 2);
        s.lineTo(r, ah / 2 - r);
        s.absarc(0, ah / 2 - r, r, 0, Math.PI, false);
        s.lineTo(-r, -ah / 2);
        return new THREE.ShapeGeometry(s, 14);
      }
      function archAt(aw, ah, mat, x, y, z, ry) {
        var m = new THREE.Mesh(archGeo(aw, ah), mat);
        m.position.set(x, y, z);
        if (ry) m.rotation.y = ry;
        g.add(m);
        return m;
      }
      // 南/北立面：各八开间高拱窗 + 中央拱窗（开间随面宽自适应）
      var bays = [];
      var bStart = 1.38, bPitch = (hw - 0.95 - bStart) / 4;
      for (var bi = 0; bi < 4; bi++) bays.push(bStart + bPitch * (bi + 0.5));
      [1, -1].forEach(function (side) {
        var ry = side > 0 ? 0 : Math.PI;
        [-1, 1].forEach(function (sx) {
          bays.forEach(function (bx) {
            var wx = sx * bx;
            archAt(0.86, 4.55, white, wx, 4.05, side * (hd + 0.04), ry);
            archAt(0.62, 4.3, glassDark, wx, 4.05, side * (hd + 0.065), ry);
            box(0.7, 0.1, 0.08, white, wx, 3.55, side * (hd + 0.075));
            box(1.0, 0.12, 0.16, white, wx, 1.72, side * (hd + 0.06));
          });
        });
        // 中央竖向白框 + 上部大拱窗
        [-0.92, 0.92].forEach(function (px) {
          box(0.16, 6.6, 0.14, white, px, 3.3, side * (hd + 0.05));
        });
        box(2.0, 0.16, 0.16, white, 0, 6.55, side * (hd + 0.05));
        archAt(1.4, 2.6, white, 0, 5.1, side * (hd + 0.045), ry);
        archAt(1.1, 2.3, glassDark, 0, 5.1, side * (hd + 0.07), ry);
        box(1.3, 0.1, 0.08, white, 0, 4.55, side * (hd + 0.08));
      });
      // 南立面入口：白框暗色玻璃门 + 小雨棚 + 双立柱 + 台阶
      box(1.5, 2.5, 0.16, glassDark, 0, 1.3, hd + 0.12);
      [-0.78, 0.78].forEach(function (px) {
        box(0.12, 2.6, 0.2, white, px, 1.35, hd + 0.12);
      });
      box(1.8, 0.14, 0.2, white, 0, 2.68, hd + 0.12);
      box(2.1, 0.14, 1.35, white, 0, 3.1, hd + 0.68);
      [-0.9, 0.9].forEach(function (px) {
        box(0.12, 3.05, 0.12, white, px, 1.53, hd + 1.2);
      });
      for (var st = 0; st < 3; st++) {
        var sh = 0.36 - st * 0.1;
        box(2.8, sh, 0.4, toneMat(0xd9d4cc), 0, sh / 2, hd + 0.42 + st * 0.38);
      }
      box(1.0, 2.2, 0.14, toneMat(0x5a5f66), 0, 1.1, -hd - 0.07);
    } else if (cfg.key === "hq") {
      // 集团办公楼：红砖墙体 + 白色腰线 / 檐口 / 女儿墙 + 中央白色柱廊门厅 + 屋顶楼梯间与旗杆
      var hw = w / 2, hd = d / 2;
      var flagMat = new THREE.MeshStandardMaterial({ color: 0xb23a2e, roughness: 0.8, side: THREE.DoubleSide });
      // 各层白色腰线（四面环绕）
      [2.75, 5.45].forEach(function (yy) {
        box(w + 0.22, 0.3, 0.32, MAT.trim, 0, yy, hd + 0.06);
        box(w + 0.22, 0.3, 0.32, MAT.trim, 0, yy, -hd - 0.06);
        box(0.32, 0.3, d + 0.22, MAT.trim, hw + 0.06, yy, 0);
        box(0.32, 0.3, d + 0.22, MAT.trim, -hw - 0.06, yy, 0);
      });
      // 顶部白色檐口
      box(w + 0.36, 0.5, 0.44, MAT.trim, 0, h - 0.25, hd + 0.05);
      box(w + 0.36, 0.5, 0.44, MAT.trim, 0, h - 0.25, -hd - 0.05);
      box(0.44, 0.5, d + 0.36, MAT.trim, hw + 0.05, h - 0.25, 0);
      box(0.44, 0.5, d + 0.36, MAT.trim, -hw - 0.05, h - 0.25, 0);
      // 白色屋面与女儿墙
      box(w * 0.95, 0.22, d * 0.95, MAT.roof, 0, h + 0.2, 0);
      box(w * 0.99, 0.55, 0.34, MAT.trim, 0, h + 0.28, hd - 0.17);
      box(w * 0.99, 0.55, 0.34, MAT.trim, 0, h + 0.28, -hd + 0.17);
      box(0.34, 0.55, d * 0.99, MAT.trim, hw - 0.17, h + 0.28, 0);
      box(0.34, 0.55, d * 0.99, MAT.trim, -hw + 0.17, h + 0.28, 0);
      // 三层窗带（四面）
      [1.85, 4.45, 7.0].forEach(function (wy) {
        var s1 = bandPlane(w * 0.8, 1.45, 3);
        s1.position.set(0, wy, hd + 0.07); g.add(s1);
        var s2 = bandPlane(w * 0.8, 1.45, 3);
        s2.position.set(0, wy, -hd - 0.07); s2.rotation.y = Math.PI; g.add(s2);
        var s3 = bandPlane(d * 0.72, 1.45, 2);
        s3.position.set(hw + 0.07, wy, 0); s3.rotation.y = Math.PI / 2; g.add(s3);
        var s4 = bandPlane(d * 0.72, 1.45, 2);
        s4.position.set(-hw - 0.07, wy, 0); s4.rotation.y = -Math.PI / 2; g.add(s4);
      });
      // 中央白色门厅立面（略前凸并向上升出女儿墙）
      var bayW = 4.2, bz = hd + 0.16;
      box(bayW, h + 0.55, 0.4, MAT.trim, 0, (h + 0.55) / 2, bz);
      [1.95, 4.55, 7.15].forEach(function (wy) {
        var cw = bandPlane(bayW * 0.68, 1.5, 2);
        cw.position.set(0, wy, bz + 0.21); g.add(cw);
      });
      // 白色竖向壁柱
      [-1.9, -0.64, 0.64, 1.9].forEach(function (px) {
        box(0.4, h + 0.55, 0.32, MAT.trim, px, (h + 0.55) / 2, bz + 0.27);
      });
      // 入口深色雨棚 + 白色门柱 + 门洞
      box(bayW + 0.2, 0.3, 1.6, toneMat(0x2b2e34), 0, 3.55, hd + 0.85);
      [-1.72, -0.58, 0.58, 1.72].forEach(function (px) {
        box(0.28, 3.4, 0.28, MAT.trim, px, 1.7, hd + 1.5);
      });
      box(2.5, 2.6, 0.12, MAT.dark, 0, 1.3, hd + 0.4);
      // 屋顶楼梯间与旗杆
      box(2.4, 1.5, 1.7, toneMat(0xa9533c), 0.5, h + 0.3 + 0.75, -1.3);
      box(2.8, 0.22, 2.1, MAT.roof, 0.5, h + 0.3 + 1.58, -1.3);
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.4, 8), MAT.metal);
      pole.position.set(0.5, h + 0.3 + 1.5 + 1.7, -1.3); g.add(pole);
      var flag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), flagMat);
      flag.position.set(1.28, h + 0.3 + 1.5 + 2.75, -1.3); g.add(flag);
      // 屋顶正面白色招牌墙：红字“大杨集团”与左侧 D 标志 / DAYANG
      box(6.2, 1.25, 0.3, MAT.trim, 0, h + 0.98, hd + 0.5);
      var hqSignTex = (function () {
        var c = document.createElement("canvas");
        c.width = 1024; c.height = 200;
        var x = c.getContext("2d");
        x.clearRect(0, 0, 1024, 200);
        var red = "#c1272d";
        // 左侧圆形 D 标志与 DAYANG 字样
        x.strokeStyle = red; x.lineWidth = 13;
        x.beginPath(); x.arc(205, 80, 44, 0, Math.PI * 2); x.stroke();
        x.fillStyle = red;
        x.textAlign = "center"; x.textBaseline = "middle";
        x.font = "bold 66px 'Segoe UI',Arial,sans-serif";
        x.fillText("D", 205, 82);
        x.font = "bold 25px 'Segoe UI',Arial,sans-serif";
        x.fillText("DAYANG", 205, 152);
        // 红色大字“大杨集团”
        x.font = "bold 138px 'Microsoft YaHei','SimHei','PingFang SC',sans-serif";
        x.shadowColor = "rgba(80,10,10,0.35)"; x.shadowBlur = 5; x.shadowOffsetY = 3;
        var chars = ["大", "杨", "集", "团"];
        for (var ci = 0; ci < 4; ci++) x.fillText(chars[ci], 445 + ci * 150, 92);
        var t = new THREE.CanvasTexture(c);
        if ("encoding" in t) t.encoding = THREE.sRGBEncoding;
        t.anisotropy = 4;
        return t;
      })();
      var hqSignMat = new THREE.MeshBasicMaterial({ map: hqSignTex, transparent: true, depthWrite: false });
      var hqSign = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 5.9 * 200 / 1024), hqSignMat);
      hqSign.position.set(0, h + 0.98, hd + 0.67);
      g.add(hqSign);
    }
  }

  /* soft contact shadow blobs */
  function blobTex() {
    var c = document.createElement("canvas");
    c.width = c.height = 128;
    var x = c.getContext("2d");
    var g = x.createRadialGradient(64, 64, 3, 64, 64, 62);
    g.addColorStop(0, "rgba(0,0,0,0.72)");
    g.addColorStop(0.5, "rgba(0,0,0,0.30)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    var t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }
  var BLOB = blobTex();
  var BLOB_MAT = new THREE.MeshBasicMaterial({ map: BLOB, transparent: true, depthWrite: false, opacity: 0.72 });
  function contactShadow(w, d, x, z, rot) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, d * 1.5), BLOB_MAT);
    m.rotation.x = -Math.PI / 2;
    if (rot) m.rotation.z = rot;
    m.position.set(x + w * 0.14, PLATE + 0.07, z - d * 0.14);
    scene.add(m);
    return m;
  }

  /* 组合平面轮廓（如 L 形）拉伸为单一墙体，保证无缝整体 */
  function outlineGeo(pts, cx, cz, h) {
    var sh = new THREE.Shape();
    pts.forEach(function (q, i) {
      var px = q[0] - cx, pz = q[1] - cz;
      if (i === 0) sh.moveTo(px, -pz); else sh.lineTo(px, -pz);
    });
    sh.closePath();
    var geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }

  function addBuilding(cfg) {
    contactShadow(cfg.w, cfg.d, cfg.x, cfg.z, cfg.rot || 0);
    var g = new THREE.Group();
    var tone = cfg.tone || 0xf1f0eb;
    var mat = new THREE.MeshStandardMaterial({ color: tone, roughness: 0.92, metalness: 0 });
    var bodyGeo;
    var base = cfg.base || 0;                 // 底部抬升高度（架空连廊等，下方留空）
    if (cfg.outline) bodyGeo = outlineGeo(cfg.outline, cfg.x, cfg.z, cfg.h);
    else if (cfg.roundR) {
      var rsh = new THREE.Shape();
      rrInto(rsh, cfg.w / 2, cfg.d / 2, cfg.roundR);
      bodyGeo = new THREE.ExtrudeGeometry(rsh, { depth: cfg.h, bevelEnabled: false, curveSegments: 14 });
      bodyGeo.rotateX(-Math.PI / 2);
    } else bodyGeo = new THREE.BoxGeometry(cfg.w, cfg.h - base, cfg.d);
    if (cfg.outline) {
      cfg._local = cfg.outline.map(function (q) { return [q[0] - cfg.x, q[1] - cfg.z]; });
    }
    var body = new THREE.Mesh(bodyGeo, mat);
    body.position.y = (cfg.outline || cfg.roundR) ? 0 : base + (cfg.h - base) / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    var edges = new THREE.LineSegments(new THREE.EdgesGeometry(bodyGeo, cfg.roundR ? 24 : 1), MAT.line);
    edges.position.copy(body.position);
    g.add(edges);

    if (cfg.roof === "ribsX") {
      // 横向条纹屋面：屋脊沿 x 方向，沿进深方向重复
      var xSlabMat = cfg.roofTone ? toneMat(cfg.roofTone) : MAT.roof;
      var xRibMat = cfg.ribTone ? toneMat(cfg.ribTone) : MAT.rib;
      var xSlab = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.99, 0.9, cfg.d * 0.99), xSlabMat);
      xSlab.position.y = cfg.h - 0.45;
      xSlab.castShadow = true;
      g.add(xSlab);
      var xnr = Math.max(3, Math.round(cfg.d / 0.95));
      for (var xi = 0; xi < xnr; xi++) {
        var xrib = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.94, 0.2, 0.42), xRibMat);
        xrib.position.set(0, cfg.h + 0.15, -cfg.d / 2 + 0.65 + xi * ((cfg.d - 1.3) / (xnr - 1)));
        xrib.castShadow = true;
        g.add(xrib);
      }
    } else if (cfg.roof === "glassBlue") {
      // 屋面在 keyExtras 中单独搭建
    } else if (cfg.roof === "lshape") {
      // 屋面在 keyExtras(lhall) 中按 L 形平面单独搭建
    } else if (cfg.roof === "custom") {
      // 屋面与立面在 keyExtras 中单独搭建
    } else if (!cfg.simple) {
      var capMat = cfg.roofTone ? toneMat(cfg.roofTone) : MAT.roof;
      var cap = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.94, 0.5, cfg.d * 0.94), capMat);
      cap.position.y = cfg.h + 0.25;
      cap.castShadow = true;
      g.add(cap);
    }

    if (!cfg.simple && !cfg.outline && !cfg.noFacade) facadeDetails(g, cfg, buildings.length);
    if (cfg.key) keyExtras(g, cfg);

    if (cfg.rot) g.rotation.y = cfg.rot;
    g.position.set(cfg.x, PLATE, cfg.z);
    g.traverse(function (o) { if (o.isMesh) o.userData.buildingId = cfg.factoryId || ""; });
    g.userData.id = cfg.id;
    g.userData.tag = cfg.tag;
    scene.add(g);

    cfg._mat = mat;
    cfg._tone = tone;
    buildings.push(cfg);
  }

  /* Layout traced from the aerial reference (px in the 1069×754 frame).
     px: [x0, y0, x1, y1] in image pixels → converted to world coordinates below.
     tag: 建筑标记名称（与建筑标记名称示意图一致；同一工厂的多个体块共用同一 tag），供后续接入数据绑定。
     id:  内部唯一编号（几何定位 / 数据定位用）。 */
  var LAYOUT = [
    // ===== 西北街区（左上）：其他2（简化几何体） =====
    { px: [62, 54, 240, 176], h: 8.4, roof: "simple", simple: true, keepTone: true, tone: 0xc4c8ce, id: "OT-2", tag: "其他2" },

    // ===== 西北偏中街区：林地与苗圃（无建筑） =====

    // ===== 西侧中部街区：其他1（简化几何体） + 动力站 =====
    { px: [62, 224, 164, 392], h: 8.6, roof: "simple", simple: true, keepTone: true, tone: 0xc4c8ce, id: "OT-1", tag: "其他1" },
    { px: [196, 398, 216, 420], h: 6.0, roof: "plain", roofTone: 0x4a4f57, tone: 0xdcdbd5, id: "W-28", tag: "动力站" },

    // ===== 中部街区：格尔特工厂 + 其他5 + 其他3 =====
    { px: [344, 224, 447, 266], h: 10.0, roof: "custom", key: "panelHall", noFacade: true, keepTone: true, tone: 0xeee7d8, id: "C-01", tag: "格尔特工厂", lines: 10, door: true },
    { px: [462, 226, 550, 251], h: 8.8, roof: "custom", key: "plainHall", noFacade: true, keepTone: true, tone: 0xd8d9d5, id: "OT-5a", tag: "其他5", lines: 6 },
    { px: [462, 248, 487, 314], h: 8.8, roof: "custom", key: "plainHall", noFacade: true, keepTone: true, tone: 0xd8d9d5, id: "OT-5b", tag: "其他5", lines: 4 },
    { px: [487, 251, 514, 272], h: 7.4, roof: "simple", simple: true, keepTone: true, tone: 0xd8d9d5, id: "OT-5c", tag: "其他5", lines: 2 },
    { px: [488, 300, 514, 317], h: 6.0, roof: "simple", simple: true, keepTone: true, tone: 0xd8d9d5, id: "OT-5d", tag: "其他5", lines: 2 },
    { px: [310, 330, 355, 428], h: 6.8, roof: "simple", simple: true, keepTone: true, tone: 0xc4c8ce, id: "OT-3", tag: "其他3", lines: 3 },

    // ----- 食堂（粉墙拱窗） -----
    { px: [377, 342, 455, 380], h: 8.4, roof: "custom", key: "roseHall", noFacade: true, keepTone: true, tone: 0xd6a8a0, id: "K-C1", tag: "食堂", lines: 6, door: true },
    // ----- 其他4（围合内院） -----
    { px: [470, 338, 500, 414], h: 8.8, roof: "custom", key: "plainHall", noFacade: true, keepTone: true, tone: 0xd8d9d5, id: "OT-4a", tag: "其他4", lines: 12, door: true },
    { px: [510, 338, 544, 404], h: 8.2, roof: "custom", key: "plainHall", noFacade: true, keepTone: true, tone: 0xd8d9d5, id: "OT-4b", tag: "其他4", lines: 10 },
    { px: [500, 338, 510, 356], h: 7.6, roof: "simple", simple: true, keepTone: true, tone: 0xd8d9d5, id: "OT-4c", tag: "其他4" },
    { px: [500, 396, 510, 414], h: 7.6, roof: "simple", simple: true, keepTone: true, tone: 0xd8d9d5, id: "OT-4d", tag: "其他4" },
    { px: [503, 372, 510, 395], h: 5.2, roof: "simple", simple: true, keepTone: true, tone: 0xd8d9d5, id: "OT-4e", tag: "其他4" },

    // ===== 东北街区：其他6 + 其他7 + 配套小房 + 耐尔特工厂（东楼） =====
    { px: [580, 46, 738, 210], h: 8.4, roof: "simple", simple: true, keepTone: true, tone: 0xc4c8ce, id: "OT-6", tag: "其他6" },
    { px: [866, 278, 947, 406], h: 8.8, roof: "simple", simple: true, keepTone: true, tone: 0xc4c8ce, id: "OT-7", tag: "其他7" },
    { px: [846, 84, 864, 102], h: 3.4, roof: "plain", tone: 0xf2f1ec, id: "E-05", tag: "工地用房" },
    { px: [848, 110, 870, 132], h: 3.0, roof: "plain", tone: 0xe9e8e2, id: "E-06", tag: "工地料棚" },
    { px: [878, 405, 990, 449], h: 15.0, roof: "custom", key: "brickLab", noFacade: true, keepTone: true, tone: 0xb55434, id: "E-11", tag: "耐尔特工厂" },

    // ===== 西侧下部街区：德尔特工厂 =====
    { px: [58, 461, 258, 503], h: 10.2, roof: "custom", key: "hallA", tone: 0xe7d4cd, noFacade: true, keepTone: true, id: "K-A", tag: "德尔特工厂", lines: 16 },

    // ===== 中部下部街区：洋尔特工厂（西翼 / 北厅 / 南厅） =====
    { px: [327, 462, 362, 600], h: 10.8, roof: "custom", key: "solarHall", noFacade: true, tone: 0xeef0f3, id: "K-B1", tag: "洋尔特工厂", lines: 8 },
    { px: [364, 462, 534, 500], h: 9.6, roof: "custom", key: "solarHall", noFacade: true, tone: 0xf0efea, id: "K-B2", tag: "洋尔特工厂", lines: 12 },
    { px: [362, 552, 538, 594], h: 9.6, roof: "custom", key: "solarHall", noFacade: true, entrance: true, entX: 0, tone: 0xf0efea, id: "K-B3", tag: "洋尔特工厂", lines: 12 },

    // ===== 东南街区：文化中心 / 行政中心 / 耐尔特工厂 / 贸大工厂 / 格尔特衬衫工厂 / 大杨中心 =====
    { px: [658, 412, 750, 462], h: 11.0, roof: "glassBlue", key: "blueHall", tone: 0xf2f1ec, noFacade: true, id: "K-E1", tag: "文化中心", lines: 10 },
    { px: [588, 470, 662, 488], h: 4.4, roof: "plain", roofTone: 0xf7f6f1, tone: 0xf6f5f1, id: "K-E2", tag: "成品展示廊" },
    { px: [590, 490, 672, 520], h: 10.0, roof: "custom", key: "adminHall", noFacade: true, tone: 0xf1f0ec, id: "K-E3", tag: "行政中心" },
    { px: [618, 500, 646, 528], h: 11.4, roof: "custom", key: "portico", noFacade: true, tone: 0xf3f2ed, id: "K-E4", tag: "行政中心" },
    { px: [806, 450, 894, 499], h: 11.2, roof: "custom", key: "pvBrickHall", noFacade: true, keepTone: true, tone: 0xb05236, id: "K-E5", tag: "耐尔特工厂", lines: 8, door: true },
    { px: [808, 504, 872, 566], h: 8.4, roof: "custom", key: "tanHall", noFacade: true, keepTone: true, tone: 0xd9c7a2, id: "K-E6", tag: "贸大工厂", lines: 6, door: true },
    { px: [880, 504, 990, 552], h: 12.8, roof: "custom", key: "tileOffice", noFacade: true, keepTone: true, tone: 0xdfe4e3, id: "K-E7", tag: "贸大工厂", lines: 8, door: true },
    { px: [866, 520, 886, 540], h: 6.8, roof: "custom", key: "linkHall", noFacade: true, keepTone: true, tone: 0xd9dcda, id: "K-E67", tag: "贸大工厂" },
    { px: [852, 566, 868, 597], h: 4.8, base: 2.7, roof: "custom", key: "linkHall", noFacade: true, keepTone: true, tone: 0xd9dcda, id: "K-E68", tag: "贸大工厂" },
    { px: [840, 597, 884, 622], h: 6.4, roof: "ribsX", id: "K-E8a", tag: "格尔特衬衫工厂", lines: 2 },
    { px: [884, 590, 980, 622], h: 8.0, roof: "ribsX", id: "K-E8b", tag: "格尔特衬衫工厂", lines: 4 },
    { px: [793, 636, 842, 700], h: 10.4, roundR: [0, 1.9, 0, 0], roof: "custom", key: "redOffice", noFacade: true, keepTone: true, tone: 0xd9c7a4, id: "K-E10", tag: "格尔特衬衫工厂", lines: 4 },
    { px: [738, 500, 792, 540], h: 8.4, roof: "custom", key: "hq", noFacade: true, keepTone: true, tone: 0xa9533c, id: "K-E14", tag: "大杨中心" },
    { px: [842, 634, 994, 700], outline: [[842, 700], [972, 700], [994, 678], [994, 634], [972, 634], [972, 667], [961, 678], [842, 678]], h: 6.0, roof: "lshape", key: "lhall", id: "K-E12", tag: "格尔特衬衫工厂" },
  ];
  // 业务工厂 id 对应（蓝色卡片 / 点击进入 Production 均按 Y-01~Y-06 识别）；
  // 一个工厂在场景里可能由多栋体块组成，统一映射到同一 factoryId 以便任意体块都可拾取。
  var FACTORY_TAG_TO_ID = {
    "洋尔特工厂": "Y-01",
    "格尔特工厂": "Y-02",
    "格尔特衬衫工厂": "Y-06",
    "德尔特工厂": "Y-03",
    "耐尔特工厂": "Y-04",
    "贸大工厂": "Y-05"
  };
  // 每个工厂的主楼 id：作为标签锚点与自动轮播的视角目标（蓝色数据卡片后续按需再对应）
  var FACTORY_MAIN_BUILDING = { "Y-01": "K-B2", "Y-02": "C-01", "Y-03": "K-A", "Y-04": "E-11", "Y-05": "K-E7", "Y-06": "K-E10" };
  LAYOUT.forEach(function (b) {
    var x0 = b.px[0], y0 = b.px[1], x1 = b.px[2], y1 = b.px[3];
    b.x = WX((x0 + x1) / 2);
    b.z = WZ((y0 + y1) / 2);
    b.w = (x1 - x0) * S;
    b.d = (y1 - y0) * S;
    b.factoryId = FACTORY_TAG_TO_ID[b.tag] || "";
    if (b.outline) {
      b.outline = b.outline.map(function (q) { return [WX(q[0]), WZ(q[1])]; });
    }
  });
  LAYOUT.forEach(addBuilding);

  /* ---------------- trees ---------------- */
  function inBuilding(x, z, pad) {
    pad = pad || 2.5;
    for (var i = 0; i < LAYOUT.length; i++) {
      var b = LAYOUT[i];
      var hw = b.w / 2, hd = b.d / 2;
      if (b.rot) {
        var c = Math.cos(b.rot), s = Math.sin(b.rot);
        var dx = x - b.x, dz = z - b.z;
        if (Math.abs(dx * c - dz * s) < hw + pad && Math.abs(dx * s + dz * c) < hd + pad) return true;
      } else if (Math.abs(x - b.x) < hw + pad && Math.abs(z - b.z) < hd + pad) return true;
    }
    return false;
  }
  function inRoad(x, z, pad) {
    pad = pad || 1.5;
    for (var i = 0; i < ROADS.length; i++) {
      var r = ROADS[i];
      var dx = x - r.x, dz = z - r.z;
      if (r.rot) {
        var c = Math.cos(r.rot), s = Math.sin(r.rot);
        var lx = dx * c - dz * s, lz = dx * s + dz * c;
        if (Math.abs(lx) < r.w / 2 + pad && Math.abs(lz) < r.d / 2 + pad) return true;
      } else if (Math.abs(dx) < r.w / 2 + pad && Math.abs(dz) < r.d / 2 + pad) return true;
    }
    return false;
  }
  function inSite(x, z) {
    var c = false;
    for (var i = 0, j = SITE.length - 1; i < SITE.length; j = i++) {
      var xi = SITE[i][0], zi = SITE[i][1], xj = SITE[j][0], zj = SITE[j][1];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  }

  var spots = [];
  function treeRow(px0, py0, px1, py1, stepPx) {
    var len = Math.hypot(px1 - px0, py1 - py0);
    var step = (stepPx || 12) * 1.4;                 // 加大株距，整体更稀疏
    var n = Math.max(1, Math.round(len / step));
    var ux = (px1 - px0) / len, uy = (py1 - py0) / len;
    for (var i = 0; i <= n; i++) {
      var h = Math.sin(i * 12.9898 + px0 * 0.37 + py0 * 0.71 + len * 0.013) * 43758.5453;
      var h2 = Math.sin(i * 39.346 + px1 * 0.19 + py1 * 0.53 + len * 0.027) * 24634.6345;
      h -= Math.floor(h); h2 -= Math.floor(h2);
      if (i > 0 && i < n && h < 0.28) continue;      // 随机缺株
      var t = i / n;
      var off = (h - 0.5) * step * 0.8;              // 沿街方向随机偏移，打破等距
      var lat = (h2 - 0.5) * 5;                      // 垂直方向轻微错位
      spots.push(P(px0 + (px1 - px0) * t + ux * off - uy * lat,
                   py0 + (py1 - py0) * t + uy * off + ux * lat));
    }
  }
  // 场界内圈行道树（沿外圈街道内侧）
  (function () {
    var cx = 0, cy = 0;
    PERIM.forEach(function (p) { cx += p[0]; cy += p[1]; });
    cx /= PERIM.length; cy /= PERIM.length;
    for (var e = 0; e < PERIM.length; e++) {
      var a = PERIM[e], b = PERIM[(e + 1) % PERIM.length];
      var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 60) continue;                        // 跳过圆弧短段，避免转角处密集种树
      var n = Math.max(2, Math.round(len / 72));
      var ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
      for (var i = 1; i < n; i++) {
        var h = Math.sin(i * 23.17 + e * 7.31 + a[0] * 0.21) * 43758.5453;
        h -= Math.floor(h);
        if (h < 0.25) continue;                      // 随机缺株
        var t = i / n;
        var off = (h - 0.5) * 56;                    // 沿边随机偏移
        var px = a[0] + (b[0] - a[0]) * t + ux * off, py = a[1] + (b[1] - a[1]) * t + uy * off;
        var dx = cx - px, dy = cy - py, dl = Math.hypot(dx, dy) || 1;
        spots.push(P(px + dx / dl * 17, py + dy / dl * 17));
      }
    }
  })();

  // 内部街道行道树
  treeRow(283, 76, 283, 430, 40); treeRow(309, 76, 309, 430, 40);            // V1
  treeRow(552, 76, 552, 420, 42); treeRow(584, 210, 584, 420, 42);            // V2
  treeRow(552, 470, 552, 536, 42); treeRow(584, 470, 584, 660, 42);
  treeRow(110, 200, 550, 200, 44); treeRow(110, 226, 550, 226, 44);           // H1
  treeRow(110, 428, 550, 428, 44); treeRow(110, 454, 550, 454, 44);           // H2
  treeRow(600, 523, 744, 534, 36);                                           // H3 北侧
  treeRow(759, 578, 759, 686, 40); treeRow(786, 578, 786, 686, 40);           // V3

  // 绿化地块不再种植树林：其余街区只保留草坪，树木仅限场界与街道两侧行道树

  spots = spots.filter(function (p) {
    var x = p[0], z = p[1];
    if (!inSite(x, z) || inBuilding(x, z, 1.1) || inRoad(x, z, 0.5)) return false;
    if (Math.abs(x - GX) + Math.abs(z - GZ) < 13.6) return false;                // 花园内部（菱形）
    if (x > WX(58) && x < WX(284) && z > WZ(544) && z < WZ(582)) return false;   // A 南侧花园草坪
    if (x > WX(312) && x < WX(556) && z > WZ(616) && z < WZ(646)) return false; // B 南侧花园草坪
    if (Math.abs(x - WX(632)) < 4.6 && Math.abs(z - WZ(540)) < 4.2) return false; // 行政楼前庭
    if (Math.hypot(x - WX(693.9), z - WZ(531.3)) < 4) return false;               // 文化展示中心前广场东侧单株移除
    if (Math.abs(x - WX(436)) < 2.8 && z > WZ(590) && z < WZ(618)) return false; // 联合车间入口台阶前通道
    if (Math.hypot(x - WX(938), z - WZ(658)) < 3.6) return false;               // 东南圆广场
    if (x > WX(956) && z > WZ(362) && z < WZ(472)) return false;                // 研发楼东侧留空
    return true;
  });

  var crownGeo = new THREE.SphereGeometry(1, 14, 10);
  var crown = new THREE.InstancedMesh(crownGeo, MAT.crown, spots.length);
  var trunkGeo = new THREE.CylinderGeometry(0.16, 0.22, 1, 5);
  var trunk = new THREE.InstancedMesh(trunkGeo, MAT.trunk, spots.length);
  crown.castShadow = trunk.castShadow = true;
  var dummy = new THREE.Object3D();
  spots.forEach(function (p, i) {
    var s = 1.55 + ((i * 37) % 11) / 12;
    dummy.position.set(p[0], PLATE + s * 0.9 + 1.3, p[1]);
    dummy.scale.set(s, s * 0.9, s);
    dummy.rotation.y = i * 1.7;
    dummy.updateMatrix();
    crown.setMatrixAt(i, dummy.matrix);
    dummy.position.set(p[0], PLATE + 0.9, p[1]);
    dummy.scale.set(1, 1.7, 1);
    dummy.updateMatrix();
    trunk.setMatrixAt(i, dummy.matrix);
  });
  scene.add(crown, trunk);

  /* ---------------- parking aprons / markings ---------------- */
  var markGeo = new THREE.PlaneGeometry(1, 1);
  markGeo.rotateX(-Math.PI / 2);
  var STALLS = [];
  // 沿像素行布置的一排车位分隔线（竖向细线，depthPx 为车位深度）
  function stallRowPx(px0, px1, py, depthPx, stepPx) {
    var n = Math.max(1, Math.round((px1 - px0) / stepPx));
    for (var i = 0; i <= n; i++) STALLS.push([WX(px0 + (px1 - px0) * i / n), WZ(py), 0.13, depthPx * S]);
  }
  function stallH(px0, px1, py, widW) { STALLS.push([WX((px0 + px1) / 2), WZ(py), (px1 - px0) * S, widW || 0.13]); }
  // 重点厂房 A 前停车场（随 K-A 左移对齐建筑）
  stallRowPx(68, 248, 519, 26, 16);
  stallH(68, 248, 506, 0.15); stallH(68, 248, 532, 0.15);
  // C-01 前院停车
  stallRowPx(350, 444, 284, 24, 16);
  stallH(350, 444, 272, 0.13); stallH(350, 444, 296, 0.13);
  // 西中堆场停车
  stallRowPx(210, 270, 370, 30, 16);
  stallRowPx(210, 270, 404, 30, 16);
  stallH(210, 270, 355, 0.13); stallH(210, 270, 419, 0.13);
  // 东南 K-E 区停车带（建筑右移后改为总部楼北侧路边车位）
  stallH(744, 786, 484, 0.12); stallH(744, 786, 498, 0.12);
  var stallMesh = new THREE.InstancedMesh(markGeo, MAT.mark, STALLS.length);
  STALLS.forEach(function (q, i) {
    dummy.position.set(q[0], PLATE + 0.055, q[1]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(q[2], 1, q[3]);
    dummy.updateMatrix();
    stallMesh.setMatrixAt(i, dummy.matrix);
  });
  scene.add(stallMesh);

  /* ---------------- road lane dashes ---------------- */
  var DASHES = [];
  function dashSegPx(x0, y0, x1, y1, stepPx, lenPx) {
    var a = P(x0, y0), b = P(x1, y1);
    var dx = b[0] - a[0], dz = b[1] - a[1];
    var len = Math.hypot(dx, dz);
    if (len < 1) return;
    var rot = -Math.atan2(dz, dx);
    var n = Math.max(1, Math.round(len / (stepPx * S)));
    for (var i = 0; i < n; i++) {
      var t = (i + 0.5) / n;
      DASHES.push([a[0] + dx * t, a[1] + dz * t, lenPx * S, 0.26, rot]);
    }
  }
  // 外圈街道
  for (var pe = 0; pe < PERIM.length; pe++) {
    var ea = PERIM[pe], eb = PERIM[(pe + 1) % PERIM.length];
    var el = Math.hypot(eb[0] - ea[0], eb[1] - ea[1]);
    if (el < 80) continue;
    var ux = (eb[0] - ea[0]) / el, uy = (eb[1] - ea[1]) / el;
    dashSegPx(ea[0] + ux * 30, ea[1] + uy * 30, eb[0] - ux * 30, eb[1] - uy * 30, 34, 14);
  }
  // 内部街道
  dashSegPx(296, 58, 296, 624, 34, 14);    // V1
  dashSegPx(568, 46, 568, 676, 34, 14);    // V2
  dashSegPx(772, 566, 772, 690, 28, 11);   // V3
  dashSegPx(74, 213, 560, 213, 34, 14);    // H1
  dashSegPx(74, 441, 560, 441, 34, 14);    // H2
  dashSegPx(574, 546, 766, 561, 28, 11);   // H3
  var dashMesh = new THREE.InstancedMesh(markGeo, MAT.roadMark, DASHES.length);
  DASHES.forEach(function (q, i) {
    dummy.position.set(q[0], PLATE + 0.05, q[1]);
    dummy.rotation.set(0, q[4], 0);
    dummy.scale.set(q[2], 1, q[3]);
    dummy.updateMatrix();
    dashMesh.setMatrixAt(i, dummy.matrix);
  });
  scene.add(dashMesh);

  /* ---------------- cars ---------------- */
  var CARPOS = [];
  function carAt(px, py, rot) { CARPOS.push([WX(px), WZ(py), rot]); }
  for (var cc = 0; cc < 6; cc++) carAt(78 + cc * 32, 519, 0);                 // 重点厂房 A 前
  for (var cd = 0; cd < 3; cd++) carAt(358 + cd * 32, 284, Math.PI);           // C-01 前院
  for (var ce = 0; ce < 2; ce++) { carAt(226 + ce * 32, 370, Math.PI / 2); carAt(226 + ce * 32, 404, Math.PI / 2); } // 西中堆场
  carAt(752, 491, Math.PI / 2); carAt(773, 491, Math.PI / 2);              // 总部楼北侧车位
  for (var cg = 0; cg < 3; cg++) carAt(388 + cg * 24, 530, Math.PI / 2);       // 联合厂房中庭
  var bodyGeo = new THREE.BoxGeometry(1.86, 0.58, 4.3);
  var cabinGeo = new THREE.BoxGeometry(1.7, 0.5, 2.2);
  var wheelGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.24, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  var carBodies = new THREE.InstancedMesh(bodyGeo, MAT.car, CARPOS.length);
  var carCabins = new THREE.InstancedMesh(cabinGeo, MAT.glassDark, CARPOS.length);
  var carWheels = new THREE.InstancedMesh(wheelGeo, MAT.dark, CARPOS.length * 4);
  carBodies.castShadow = carWheels.castShadow = true;
  var CAR_COL = new THREE.Color();
  CARPOS.forEach(function (q, i) {
    var rot = q[2] || 0, c = Math.cos(rot), sn = Math.sin(rot);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(q[0], PLATE + 0.62, q[1]);
    dummy.updateMatrix();
    carBodies.setMatrixAt(i, dummy.matrix);
    CAR_COL.setHex(i % 5 === 2 ? 0x7fa8cd : (i % 7 === 3 ? 0xa9c6dc : 0xffffff));
    carBodies.setColorAt(i, CAR_COL);
    dummy.position.set(q[0] - sn * 0.28, PLATE + 1.16, q[1] - c * 0.28);
    dummy.updateMatrix();
    carCabins.setMatrixAt(i, dummy.matrix);
    for (var w = 0; w < 4; w++) {
      var lx = w % 2 ? 0.83 : -0.83, lz = w < 2 ? 1.34 : -1.34;
      dummy.position.set(q[0] + lx * c + lz * sn, PLATE + 0.31, q[1] - lx * sn + lz * c);
      dummy.updateMatrix();
      carWheels.setMatrixAt(i * 4 + w, dummy.matrix);
    }
  });
  if (carBodies.instanceColor) carBodies.instanceColor.needsUpdate = true;
  scene.add(carBodies, carCabins, carWheels);

  /* ---------------- 厂区院坝新增停放车辆（共 7 辆：小汽车 5 + 货车 2） ---------------- */
  var VEH_MATS = {
    white: new THREE.MeshStandardMaterial({ color: 0xe9ebee, roughness: 0.55, metalness: 0.08 }),
    silver: new THREE.MeshStandardMaterial({ color: 0xb9c1c9, roughness: 0.5, metalness: 0.18 }),
    blue: new THREE.MeshStandardMaterial({ color: 0x6f8fb0, roughness: 0.55, metalness: 0.1 }),
    navy: new THREE.MeshStandardMaterial({ color: 0x4e6178, roughness: 0.55, metalness: 0.1 }),
    cargo: new THREE.MeshStandardMaterial({ color: 0xdfe2e4, roughness: 0.75 }),
    cargo2: new THREE.MeshStandardMaterial({ color: 0xc7d0d8, roughness: 0.75 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x23272d, roughness: 0.9 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x2c3a46, roughness: 0.3, metalness: 0.25 })
  };
  var wheelGeoV = new THREE.CylinderGeometry(1, 1, 1, 12);
  wheelGeoV.rotateZ(Math.PI / 2);
  function addWheelV(g, r, w, x, z) {
    var wh = new THREE.Mesh(wheelGeoV, VEH_MATS.tire);
    wh.scale.set(w, r, r);
    wh.position.set(x, r, z);
    g.add(wh);
  }
  function vbox(g, w, h, d, mat, x, y, z) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  }
  // 小汽车（车头朝 +z）
  function makeCar(mat) {
    var g = new THREE.Group();
    vbox(g, 1.86, 0.62, 4.3, mat, 0, 0.62, 0);
    vbox(g, 1.72, 0.52, 2.2, VEH_MATS.glass, 0, 1.16, -0.28);
    vbox(g, 1.74, 0.14, 2.1, mat, 0, 1.44, -0.28);
    addWheelV(g, 0.31, 0.22, 0.84, 1.34); addWheelV(g, 0.31, 0.22, -0.84, 1.34);
    addWheelV(g, 0.31, 0.22, 0.84, -1.34); addWheelV(g, 0.31, 0.22, -0.84, -1.34);
    return g;
  }
  // 厢式货车（车头朝 +z）
  function makeTruck(cabMat, cargoMat) {
    var g = new THREE.Group();
    vbox(g, 2.1, 2.2, 3.5, cargoMat, 0, 1.65, -0.85);          // 货厢
    vbox(g, 2.0, 1.55, 1.45, cabMat, 0, 1.32, 1.85);            // 驾驶室
    vbox(g, 1.72, 0.6, 0.1, VEH_MATS.glass, 0, 1.72, 2.58);     // 前挡风
    vbox(g, 2.06, 0.42, 5.2, VEH_MATS.tire, 0, 0.5, 0.15);      // 底盘
    addWheelV(g, 0.37, 0.26, 0.95, 1.85); addWheelV(g, 0.37, 0.26, -0.95, 1.85);
    addWheelV(g, 0.37, 0.26, 0.95, -0.75); addWheelV(g, 0.37, 0.26, -0.95, -0.75);
    addWheelV(g, 0.37, 0.26, 0.95, -1.85); addWheelV(g, 0.37, 0.26, -0.95, -1.85);
    return g;
  }
  function placeVehicle(obj, px, py, rot) {
    obj.position.set(WX(px), PLATE + 0.02, WZ(py));
    obj.rotation.y = rot;
    scene.add(obj);
  }
  // 院坝内停放的 7 辆车：货车 2 辆 + 小汽车 5 辆
  placeVehicle(makeTruck(VEH_MATS.white, VEH_MATS.cargo2), 700, 224, Math.PI / 2); // 东北仓储南侧院坝
  placeVehicle(makeTruck(VEH_MATS.navy, VEH_MATS.cargo), 840, 428, Math.PI / 2);   // 智能装配车间北侧地坪
  placeVehicle(makeCar(VEH_MATS.white), 190, 386, 0);                              // 西中堆场西侧
  placeVehicle(makeCar(VEH_MATS.silver), 338, 286, 0);                             // 中央缝制车间前院
  placeVehicle(makeCar(VEH_MATS.white), 498, 528, Math.PI / 2);                    // 联合车间中庭
  placeVehicle(makeCar(VEH_MATS.silver), 880, 650, Math.PI / 2);                   // 沿街成品仓内院

  /* ---------------- 道路行驶车辆（4 辆：路线、方向、车速各不相同） ---------------- */
  var MOVERS = [];
  function addMover(obj, routePx, baseSpeed, phase) {
    var pts = routePx.map(function (q) { return P(q[0], q[1]); });
    var seg = [], total = 0;
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      var l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      seg.push({ a: a, l: l, ux: l ? (b[0] - a[0]) / l : 0, uz: l ? (b[1] - a[1]) / l : 0 });
      total += l;
    }
    obj.position.y = PLATE + 0.02;
    obj.traverse(function (o) { o.castShadow = false; });    // 阴影贴图首帧烘焙，行驶车辆不参与避免静态残影
    scene.add(obj);
    MOVERS.push({
      obj: obj, seg: seg, total: total, s: phase * total, base: baseSpeed, head: null,
      ph: phase * 6.283, w1: 0.31 + phase * 0.47, w2: 0.73 + phase * 0.33
    });
  }
  // 1) 小汽车：沿外圈环道绕岛行驶
  addMover(makeCar(VEH_MATS.white), PERIM, 62, 0.12);
  // 2) 货车：中央街区（V2 → H2 → V1 → H1）环线
  addMover(makeTruck(VEH_MATS.white, VEH_MATS.cargo2), [[574, 217], [574, 437], [292, 437], [292, 217]], 27, 0.38);
  // 3) 小汽车：南部联合厂房街区（V2 → 南环道 → V1 → H2）环线
  addMover(makeCar(VEH_MATS.blue), [[574, 447], [574, 718], [300, 668], [300, 447]], 45, 0.63);
  // 4) 小汽车：东南花园区（H3 → V3 → 南环道 → V2）环线
  addMover(makeCar(VEH_MATS.silver), [[564, 549], [768, 563], [768, 732], [564, 719]], 52, 0.85);

  /* ---------------- lamp posts / bollards / signs ---------------- */
  var LAMPS = [];
  function lampPx(px, py, rot) { LAMPS.push([WX(px), WZ(py), rot]); }
  [82, 166, 250, 336, 404, 514, 590].forEach(function (py) { lampPx(283, py, 0); });                     // V1 西
  [112, 250, 360, 470, 560].forEach(function (py) { lampPx(309, py, Math.PI); });                         // V1 东
  [80, 176, 270, 360, 460, 536, 648].forEach(function (py) { lampPx(552, py, 0); });                      // V2 西
  [250, 330, 420, 480, 560].forEach(function (py) { lampPx(584, py, Math.PI); });                         // V2 东
  [110, 200, 330, 430, 500].forEach(function (px) { lampPx(px, 200, -Math.PI / 2); });                    // H1 北
  [180, 320, 455].forEach(function (px) { lampPx(px, 226, Math.PI / 2); });                                // H1 南
  [100, 190, 360, 460].forEach(function (px) { lampPx(px, 428, -Math.PI / 2); });                         // H2 北
  [110, 200, 330, 430, 510].forEach(function (px) { lampPx(px, 454, Math.PI / 2); });                     // H2 南
  [596, 640, 700, 740].forEach(function (px) { lampPx(px, 532 + (px - 568) * 15 / 204, -0.0734); });     // H3 北
  [580, 620, 660].forEach(function (py) { lampPx(759, py, 0); });                                         // V3 西
  [600, 650].forEach(function (py) { lampPx(786, py, Math.PI); });                                        // V3 东
  var poleMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.1, 5.4, 8), MAT.metal, LAMPS.length);
  var baseMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.21, 0.5, 8), MAT.frame, LAMPS.length);
  var armMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.25, 0.09, 0.13), MAT.metal, LAMPS.length);
  var headMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.52, 0.14, 0.3), MAT.trim, LAMPS.length);
  poleMesh.castShadow = true;
  LAMPS.forEach(function (q, i) {
    var c = Math.cos(q[2]), sn = Math.sin(q[2]);
    function put(mesh, ox, oy, oz) {
      dummy.position.set(q[0] + ox * c + oz * sn, PLATE + oy, q[1] - ox * sn + oz * c);
      dummy.rotation.set(0, q[2], 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    put(poleMesh, 0, 2.7, 0);
    put(baseMesh, 0, 0.26, 0);
    put(armMesh, 0.62, 5.32, 0);
    put(headMesh, 1.18, 5.2, 0);
  });
  scene.add(poleMesh, baseMesh, armMesh, headMesh);

  var BOL = [];
  for (var bx = 0; bx < 13; bx++) BOL.push(P(108 + bx * 14, 542));
  var bolMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.13, 0.72, 10), MAT.metal, BOL.length);
  BOL.forEach(function (q, i) {
    dummy.position.set(q[0], PLATE + 0.36, q[1]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bolMesh.setMatrixAt(i, dummy.matrix);
  });
  scene.add(bolMesh);

  function signboard(x, z, rot, w) {
    var bw = w || 2.6;
    var g = new THREE.Group();
    var board = new THREE.Mesh(new THREE.BoxGeometry(bw, 1.5, 0.14), MAT.trim);
    board.position.y = PLATE + 2.05;
    board.castShadow = true;
    g.add(board);
    var strip = new THREE.Mesh(new THREE.PlaneGeometry(bw - 0.36, 0.6), MAT.frame);
    strip.position.set(0, PLATE + 2.28, 0.078);
    g.add(strip);
    [-1, 1].forEach(function (sd) {
      var post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 8), MAT.metal);
      post.position.set(sd * (bw / 2 - 0.3), PLATE + 0.7, 0);
      g.add(post);
    });
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    scene.add(g);
  }
  signboard(WX(318), WZ(454), 0.18, 2.6);
  signboard(WX(556), WZ(230), -0.2, 2.2);

  /* ---------------- 文化中心广场雕塑：银色巨型缝衣针 + 老式工业缝纫机（简化造型） ---------------- */
  (function () {
    var silver = new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.24, metalness: 0.85 });
    var steel = new THREE.MeshStandardMaterial({ color: 0xd6dbe0, roughness: 0.26, metalness: 0.82 });
    var copper = new THREE.MeshStandardMaterial({ color: 0xa8583a, roughness: 0.48, metalness: 0.5 });
    var stoneMat = new THREE.MeshStandardMaterial({ color: 0x8c8d88, roughness: 0.9, metalness: 0.04 });
    function mk(geo, mat, x, y, z) {
      var m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      return m;
    }

    // 1) 巨型缝衣针（银色）：石基座 + 圆针身 + 顶部扁长针眼，位于广场中部、缝纫机正南侧
    (function () {
      var g = new THREE.Group();
      g.add(mk(new THREE.BoxGeometry(1.25, 0.85, 1.25), stoneMat, 0, 0.425, 0));
      g.add(mk(new THREE.CylinderGeometry(0.17, 0.22, 3.2, 18), silver, 0, 2.45, 0));
      var eyeSh = new THREE.Shape();
      eyeSh.absellipse(0, 0, 0.42, 0.85, 0, Math.PI * 2, false, 0);
      var eyeHole = new THREE.Path();
      eyeHole.absellipse(0, 0.1, 0.17, 0.55, 0, Math.PI * 2, true, 0);
      eyeSh.holes.push(eyeHole);
      g.add(mk(new THREE.ExtrudeGeometry(eyeSh, {
        depth: 0.24, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 20
      }), silver, 0, 4.5, -0.12));
      g.scale.set(0.86, 0.86, 0.86);
      g.position.set(WX(713), PLATE, WZ(519));
      scene.add(g);
    })();

    // 2) 老式工业缝纫机（简化）：铜色钟形底座 + 横臂 + 机头 + 银色前饰板 + 右侧四辐手轮
    (function () {
      var g = new THREE.Group();
      g.add(mk(new THREE.CylinderGeometry(1.42, 1.52, 0.16, 24), copper, 1.15, 0.08, 0));
      g.add(mk(new THREE.CylinderGeometry(0.72, 1.3, 2.88, 20), copper, 1.15, 1.58, 0));
      var arm = mk(new THREE.CylinderGeometry(0.68, 0.68, 3.9, 18), copper, 0.1, 3.4, 0);
      arm.rotation.z = Math.PI / 2; g.add(arm);
      g.add(mk(new THREE.SphereGeometry(0.87, 16, 12), copper, 1.15, 3.34, 0));
      // 机头：上宽下窄的倒圆锥台圆柱 + 贴在前侧的弧形银色饰板
      g.add(mk(new THREE.CylinderGeometry(0.62, 0.42, 3.95, 20), copper, -2.25, 2.62, 0));
      g.add(mk(new THREE.CylinderGeometry(0.66, 0.46, 3.45, 14, 1, true, -0.55, 1.1), steel, -2.25, 2.72, 0));
      g.add(mk(new THREE.CylinderGeometry(0.15, 0.15, 0.62, 12), steel, 0.55, 4.38, 0));
      g.add(mk(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), steel, -2.25, 0.52, 0.18));
      var wx = 2.78, wy = 3.4;
      var axle = mk(new THREE.CylinderGeometry(0.24, 0.24, 0.8, 12), copper, 2.35, wy, 0);
      axle.rotation.z = Math.PI / 2; g.add(axle);
      g.add(mk(new THREE.TorusGeometry(1.08, 0.13, 10, 32), steel, wx, wy, 0));
      var hub = mk(new THREE.CylinderGeometry(0.3, 0.3, 0.56, 14), copper, wx, wy, 0);
      hub.rotation.x = Math.PI / 2; g.add(hub);
      for (var si = 0; si < 4; si++) {
        var sa = si * Math.PI / 2;
        var sp = mk(new THREE.BoxGeometry(0.09, 1.0, 0.09), steel, wx - Math.sin(sa) * 0.66, wy + Math.cos(sa) * 0.66, 0);
        sp.rotation.z = sa;
        g.add(sp);
      }
      g.scale.set(0.60, 0.60, 0.60);
      g.position.set(WX(713), PLATE, WZ(503));
      scene.add(g);
    })();
  })();

  /* ---------------- event listeners（统一登记，dispose 时统一移除） ---------------- */
  var LISTENERS = [];
  function listen(target, type, fn, opt) {
    target.addEventListener(type, fn, opt);
    LISTENERS.push([target, type, fn, opt]);
  }

  /* ---------------- building labels & hover card ---------------- */
  var el = renderer.domElement;
  var LABELS = [
    { target: "Y-05", text: "Moda Factory Workshop", theta: 0.12 },
    { target: "Y-04", text: "Naierte Factory Workshop", theta: 0.5 },
    { target: "Y-03", text: "Deerte Factory Workshop", theta: -0.18 },
    { target: "Y-01", text: "Yangerte Factory Workshop", theta: 0.356 },
    { target: "Y-02", text: "Gert Factory Workshop", theta: 0.32 },
    { target: "Y-06", text: "Gert Shirt Factory Workshop", theta: 0.2 }
  ];
  var buildingById = {};
  buildings.forEach(function (b) { buildingById[b.id] = b; });
  var factoryBuilding = {};
  Object.keys(FACTORY_MAIN_BUILDING).forEach(function (fid) {
    var mb = buildingById[FACTORY_MAIN_BUILDING[fid]];
    if (mb) factoryBuilding[fid] = mb;
  });
  var targetToLabel = {};
  var defaultLabel = 0;
  LABELS.forEach(function (item, i) {
    var b = factoryBuilding[item.target];
    if (b) {
      item.x = b.x;
      item.y = PLATE + b.h + 2.5;
      item.z = b.z;
    } else {
      item.x = 0; item.y = 12; item.z = 0;
    }
    targetToLabel[item.target] = i;
    if (item.target === "Y-01") defaultLabel = i;
  });

  var labelLayer = document.createElement("div");
  labelLayer.className = "factory-labels";
  host.appendChild(labelLayer);
  var labelNodes = LABELS.map(function (item) {
    var node = document.createElement("div");
    node.className = "factory-label";
    node.textContent = item.text;
    node.style.visibility = "hidden";
    // 可点击建筑的悬浮标签也支持直接点击
    if (isClickable(item.target)) {
      node.classList.add("is-clickable");
      node.addEventListener("click", function () {
        if (onBuildingClick) onBuildingClick(item.target);
      });
    }
    labelLayer.appendChild(node);
    return node;
  });
  // 建筑上方固定标签：文字由外部按当前语言传入，切换语言时刷新
  function setLabels(textById) {
    if (!textById) return;
    LABELS.forEach(function (item, i) {
      var node = labelNodes[i];
      var text = textById[item.target];
      if (node && text) node.textContent = text;
    });
  }

  var card = document.createElement("div");
  card.className = "factory-card";
  card.style.visibility = "hidden";
  labelLayer.appendChild(card);
  var cardW = 300;
  var activeLabel = defaultLabel;
  var focusLabel = defaultLabel;
  // 鼠标悬停建筑时卡片跟随指针：followIdx 为悬停建筑对应的标签索引（-1 表示未悬停，卡片回到默认锚点）
  var followIdx = -1;
  var followX = 0, followY = 0;
  // 卡片数据由外部传入（data.js），按建筑 id 对应；支持后续接口刷新
  var cardById = {};
  function esc(v) {
    return String(v === undefined || v === null || v === "" ? "-" : v).replace(/[&<>"']/g, function (s) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[s];
    });
  }
  function setCards(list) {
    cardById = {};
    (Array.isArray(list) ? list : []).forEach(function (c) {
      if (c && c.id) cardById[c.id] = c;
    });
    renderCard(activeLabel);
  }
  // 行前缀与值拼接：前缀以冒号结尾（中英文）时不再额外加空格，避免出现「今日产量： 1,281 件」
  function joinCardRow(label, value) {
    var text = label === undefined || label === null ? "" : String(label);
    if (!text) return esc(value);
    var sep = /[:：]\s*$/.test(text) ? "" : " ";
    return esc(text) + sep + esc(value);
  }
  function renderCard(idx) {
    var item = LABELS[idx];
    var c = cardById[item.target] || {};
    card.innerHTML =
      '<div class="factory-card-head">' +
      '<span class="factory-card-id">' + esc(c.id || item.target) + '</span>' +
      '<span class="factory-card-name">' + esc(c.name) + '</span>' +
      '<span class="factory-card-status">' + esc(c.status) + '</span>' +
      '</div>' +
      '<div class="factory-card-row">' + joinCardRow(c.outputLabel, c.output) + '</div>' +
      '<div class="factory-card-row is-strong">' + joinCardRow(c.saturationLabel, c.saturation) + '</div>' +
      '<div class="factory-card-row">' + joinCardRow(c.linesLabel, c.lines) + '</div>';
    cardW = card.offsetWidth || cardW;
  }
  setCards(factoryCards);

  /* hover pick: 经过对应建筑切换卡片，其余情况显示当前轮播工厂 */
  var pickMeshes = [];
  scene.traverse(function (o) { if (o.isMesh && o.userData.buildingId) pickMeshes.push(o); });
  var raycaster = new THREE.Raycaster();
  var hoverNdc = new THREE.Vector2();
  var hoverOnCanvas = false;
  var hoverDirty = false;
  function pickHover() {
    var idx = focusLabel;
    var hitIdx = -1;
    var clickable = false;
    if (hoverOnCanvas && pickMeshes.length) {
      raycaster.setFromCamera(hoverNdc, camera);
      var hits = raycaster.intersectObjects(pickMeshes, false);
      if (hits.length) {
        var bid = hits[0].object.userData.buildingId;
        if (targetToLabel.hasOwnProperty(bid)) hitIdx = targetToLabel[bid];
        clickable = isClickable(bid);
      }
    }
    // 悬停到建筑时卡片跟随鼠标；离开建筑则回到当前轮播工厂的标签锚点（默认 Yangerte）
    followIdx = hitIdx;
    if (hitIdx >= 0) idx = hitIdx;
    // 悬停到可点击建筑时鼠标变为手型，离开恢复 grab
    var cursor = clickable ? "pointer" : "";
    if (el.style.cursor !== cursor) el.style.cursor = cursor;
    if (idx !== activeLabel) { activeLabel = idx; renderCard(idx); }
  }
  // 点击拾取：射线打到楼体后，只有可点击建筑才回调
  function tryPickBuilding(e) {
    if (!onBuildingClick || !pickMeshes.length) return;
    var rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    hoverNdc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(hoverNdc, camera);
    var hits = raycaster.intersectObjects(pickMeshes, false);
    if (!hits.length) return;
    var bid = hits[0].object.userData.buildingId;
    if (isClickable(bid)) onBuildingClick(bid);
  }
  listen(el, "pointermove", function (e) {
    var rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    hoverNdc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    hoverOnCanvas = true;
    // 记录鼠标相对场景的位置，悬停建筑时卡片据此跟随指针
    if (!dragging) {
      followX = e.clientX - rect.left;
      followY = e.clientY - rect.top;
      hoverDirty = true;
    }
  });
  listen(el, "pointerleave", function () {
    hoverOnCanvas = false;
    hoverDirty = true;
  });

  var labelVec = new THREE.Vector3();
  var labelSX = [], labelSY = [], labelVis = [];
  function rectHit(a, b) {
    return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  }
  function hitAnyLabel(rect, rects) {
    for (var i = 0; i < rects.length; i++) {
      if (rectHit(rect, rects[i])) return true;
    }
    return false;
  }
  function updateLabels() {
    var w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    for (var i = 0; i < LABELS.length; i++) {
      var item = LABELS[i];
      labelVec.set(item.x, item.y, item.z).project(camera);
      var sx = (labelVec.x + 1) / 2 * w;
      var sy = (1 - labelVec.y) / 2 * h;
      var show = labelVec.z > -1 && labelVec.z < 1 && sx > -160 && sx < w + 160 && sy > -50 && sy < h + 50;
      labelSX[i] = sx; labelSY[i] = sy; labelVis[i] = show;
      var node = labelNodes[i];
      node.style.visibility = show ? "visible" : "hidden";
      if (show) node.style.transform = "translate3d(" + sx.toFixed(1) + "px," + sy.toFixed(1) + "px,0) translate(-50%,-50%)";
    }
    var ai = activeLabel;
    var activeShow = labelVis[ai];
    card.style.visibility = activeShow ? "visible" : "hidden";
    if (!activeShow) return;
    if (followIdx === ai) {
      // 悬停建筑：卡片跟随鼠标，右移 14px 并垂直居中（与车间场景悬浮卡片一致）
      card.style.transform = "translate3d(" + (followX + 14).toFixed(1) + "px," + followY.toFixed(1) + "px,0) translate(0,-50%)";
      return;
    }
    var sx0 = labelSX[ai], sy0 = labelSY[ai];
    var cardH = card.offsetHeight || 122;
    // 默认工厂（Y-01）卡片固定在标签圆点右侧略偏下（按截图位置标定），避免遮挡上方其他工厂标签
    if (ai === defaultLabel) {
      var defNode = labelNodes[ai];
      var defW = defNode.offsetWidth || 120;
      var dotX = sx0 - defW / 2 + 14.5;
      var defLeft = Math.max(12, Math.min(w - cardW - 12, dotX + 29));
      var defTop = Math.max(12, Math.min(h - cardH - 12, sy0 + 20 - cardH / 2));
      card.style.transform = "translate3d(" + defLeft.toFixed(1) + "px," + defTop.toFixed(1) + "px,0)";
      return;
    }
    // 收集其他可见标签的占位矩形（含少量外扩），用于默认卡片位置避让
    var otherRects = [];
    for (var j = 0; j < LABELS.length; j++) {
      if (j === ai || !labelVis[j]) continue;
      var ln = labelNodes[j];
      var lw = (ln.offsetWidth || 120) / 2 + 6;
      var lh = (ln.offsetHeight || 32) / 2 + 6;
      otherRects.push({ x0: labelSX[j] - lw, x1: labelSX[j] + lw, y0: labelSY[j] - lh, y1: labelSY[j] + lh });
    }
    // 优先放在标签正上方居中（原默认位置）
    var cx = Math.max(cardW / 2 + 12, Math.min(w - cardW / 2 - 12, sx0));
    var above = { x0: cx - cardW / 2, x1: cx + cardW / 2, y0: sy0 - 36 - cardH, y1: sy0 - 36 };
    if (!hitAnyLabel(above, otherRects)) {
      card.style.transform = "translate3d(" + cx.toFixed(1) + "px," + (sy0 - 36).toFixed(1) + "px,0) translate(-50%,-100%)";
      return;
    }
    // 正上方会挡住其他标签时，改放标签右侧垂直居中（默认 Y-01 卡片由此避开上方格尔特工厂标签）
    var selfHw = (labelNodes[ai].offsetWidth || 120) / 2 + 14;
    var ry = Math.max(12, Math.min(h - cardH - 12, sy0 - cardH / 2));
    var rx = Math.max(12, Math.min(w - cardW - 12, sx0 + selfHw));
    var right = { x0: rx, x1: rx + cardW, y0: ry, y1: ry + cardH };
    if (!hitAnyLabel(right, otherRects)) {
      card.style.transform = "translate3d(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px,0)";
      return;
    }
    // 右侧也挡时放左侧，仍不行则回退原上方居中
    var lx = Math.max(12, Math.min(w - cardW - 12, sx0 - selfHw - cardW));
    var left = { x0: lx, x1: lx + cardW, y0: ry, y1: ry + cardH };
    if (!hitAnyLabel(left, otherRects)) {
      card.style.transform = "translate3d(" + lx.toFixed(1) + "px," + ry.toFixed(1) + "px,0)";
      return;
    }
    card.style.transform = "translate3d(" + cx.toFixed(1) + "px," + (sy0 - 36).toFixed(1) + "px,0) translate(-50%,-100%)";
  }

  /* ---------------- auto camera tour ---------------- */
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function viewForLabel(idx) {
    var item = LABELS[idx];
    var b = factoryBuilding[item.target];
    return {
      theta: item.theta,
      phi: HOME.phi,
      tx: b ? b.x : item.x,
      ty: b ? PLATE + b.h * 0.5 : 0,
      tz: b ? b.z : item.z
    };
  }
  function focusFactory(idx) {
    focusLabel = idx;
    // 鼠标悬停在建筑上时卡片跟随悬停建筑，不被轮播切换覆盖
    if (followIdx < 0 && idx !== activeLabel) { activeLabel = idx; renderCard(idx); }
    var to = viewForLabel(idx);
    dst.theta = to.theta;
    dst.phi = to.phi;
    dst.tx = to.tx;
    dst.ty = to.ty;
    dst.tz = to.tz;
    // 保持 dst.r 不变：只平移/旋转视角，不放大镜头
    autoTween = {
      from: { theta: cam.theta, phi: cam.phi, tx: cam.tx, ty: cam.ty, tz: cam.tz },
      to: to,
      start: performance.now(),
      dur: AUTO_MOVE
    };
  }
  /* 控制按钮 API：还原默认视角 / 缩放 / 开关自动轮播 */
  function resetView() {
    cancelAutoTween();
    focusLabel = defaultLabel;
    if (followIdx < 0 && activeLabel !== defaultLabel) { activeLabel = defaultLabel; renderCard(defaultLabel); }
    userZoomed = false;
    dst.theta = VIEW0.theta;
    dst.phi = VIEW0.phi;
    dst.tx = VIEW0.tx;
    dst.ty = VIEW0.ty;
    dst.tz = VIEW0.tz;
    dst.r = HOME.r;
    autoNextAt = performance.now() + AUTO_MS;
    clampDst();
  }
  function zoomBy(factor) {
    dst.r = Math.max(minZoomR(), Math.min(620, dst.r * factor));
    userZoomed = true;
    autoNextAt = performance.now() + AUTO_MS;
  }
  function toggleAuto() {
    autoOn = !autoOn;
    if (autoOn) autoNextAt = performance.now() + AUTO_MS;
    return autoOn;
  }

  /* ---------------- camera control ---------------- */
  var VIEW0 = { theta: 0.143, phi: 0.621, tx: 20.3, ty: 0, tz: 15.2 };
  var cam = { theta: 0.143, phi: 0.621, r: 306, tx: 20.3, ty: 0, tz: 15.2 };
  var dst = { theta: 0.143, phi: 0.621, r: 306, tx: 20.3, ty: 0, tz: 15.2 };
  var HOME = { theta: 0.143, phi: 0.621, r: 306 };
  var dragging = false, btn = 0, lx = 0, ly = 0;
  var downX = 0, downY = 0;
  var userZoomed = false;
  var AUTO_MS = 8000, AUTO_MOVE = 1600;
  var autoNextAt = performance.now() + AUTO_MS;
  var autoTween = null;
  var autoOn = true;
  var FS_SCALE = 0.88;
  // 交互放大上限：相机有效距离下限（按标定的最大放大比例限制滚轮/加减按钮）
  var MIN_R = 190;
  function minZoomR() {
    return MIN_R / (fsOn ? FS_SCALE : 1);
  }
  var fsOn = false;
  var viewScale = 1;
  // 画面右移参数：世界坐标单位，正数=画面内容右移，负数=左移（1 单位 ≈ 6.8 设计像素）
  var FS_SHIFT_X = 8;   // 全屏时使用的右移量（约 120px）
  var SHIFT_X = 0;       // 非全屏常驻右移量，需要非全屏也右移时改成同值
  var shiftCur = 0;      // 平滑过渡当前值

  // 入场镜头：从更远、略偏的角度推近到默认视角（每次挂载即播放，切页面/刷新都会触发）
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var INTRO_MS = 2000;
  var INTRO_ZOOM = 1.65;   // 起始距离倍率：越大推近感越强
  var INTRO_THETA = -0.16; // 起始水平偏移（弧度），推近时顺势转正
  var INTRO_PHI = -0.05;   // 起始俯仰偏移（弧度）
  var intro = { active: !reduceMotion, start: performance.now(), mul: 1, theta: 0, phi: 0 };
  function setFullscreen(on) {
    fsOn = !!on;
    clampDst();
    autoNextAt = performance.now() + AUTO_MS;
  }

  function cancelAutoTween() {
    if (!autoTween) return;
    dst.theta = cam.theta;
    dst.phi = cam.phi;
    dst.tx = cam.tx;
    dst.ty = cam.ty;
    dst.tz = cam.tz;
    autoTween = null;
  }

  function clampDst() {
    dst.phi = Math.max(0.26, Math.min(1.24, dst.phi));
    dst.r = Math.max(minZoomR(), Math.min(620, dst.r));
    dst.tx = Math.max(-100, Math.min(100, dst.tx));
    dst.tz = Math.max(-85, Math.min(85, dst.tz));
  }

  listen(el, "contextmenu", function (e) { e.preventDefault(); });
  listen(el, "pointerdown", function (e) {
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    cancelAutoTween();
    autoNextAt = performance.now() + AUTO_MS;
    dragging = true; btn = e.button; lx = e.clientX; ly = e.clientY;
    downX = e.clientX; downY = e.clientY;
  });
  listen(el, "pointermove", function (e) {
    if (!dragging) return;
    var dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    if (btn === 2 || e.shiftKey) {
      var k = dst.r * 0.0016;
      dst.tx -= (Math.cos(dst.theta) * dx - Math.sin(dst.theta) * -dy) * k;
      dst.tz -= (Math.sin(dst.theta) * -dx - Math.cos(dst.theta) * -dy) * k;
      clampDst();
    } else {
      dst.theta -= dx * 0.006;
      dst.phi += dy * 0.005;
      clampDst();
    }
  });
  function endDrag(e) {
    dragging = false; hoverDirty = true; autoNextAt = performance.now() + AUTO_MS;
    // 按下到抬起位移极小才算点击（避免拖拽旋转后松手误触发进入页面）
    if (e && e.type === "pointerup" && btn === 0 && Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY) < 6) {
      tryPickBuilding(e);
    }
  }
  listen(el, "pointerup", endDrag);
  listen(el, "pointercancel", endDrag);
  listen(el, "wheel", function (e) {
    e.preventDefault();
    dst.r *= Math.exp(e.deltaY * 0.0012);
    userZoomed = true;
    autoNextAt = performance.now() + AUTO_MS;
    clampDst();
  }, { passive: false });

  /* ---------------- resize ---------------- */
  function fitDistance() {
    var r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var aspect = r.width / r.height;
    var k = Math.max(1, Math.min(1.46, 1.26 / Math.max(aspect, 0.72)));
    HOME.r = 320 * k;
    if (!userZoomed) dst.r = HOME.r;
  }
  function resize() {
    var r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
    fitDistance();
  }
  var ro = null;
  if (window.ResizeObserver) { ro = new ResizeObserver(resize); ro.observe(host); }
  listen(window, "resize", resize);
  resize();

  /* ---------------- 夜景主题（启动时统一应用） ---------------- */
  var PAL = {
    plate: 0x232a33, road: 0x39424e, yard: 0x272e38, grass: 0x1c2923, water: 0x13303e,
    roof: 0xeeeeea, roofBlue: 0x93a7c0, blueGlass: 0x46708f, trim: 0xe6e7e4, body: 0xd4d4d1, rib: 0xb2b5bb, crown: 0x2c4636, trunk: 0x322f29, car: 0xd5d8dd,
    glass: 0x4d7fa3, glassDark: 0x27343f, frame: 0x6a7684, mark: 0xcfd8e6,
    edge: 0x67717f, edgeOp: 0.5,
    hemiSky: 0x4d5f7a, hemiGround: 0x090b0f, hemi: 0.7,
    sunColor: 0xdee7ff, sun: 0.95, fillColor: 0x3b5cff, fill: 0.15, rimColor: 0x6d7cff, rim: 0.32,
    catchShadow: 0.44, aoOp: 0.46, blob: 0.85, glowColor: 0x4a63ff, glowOp: 0.5,
    fog: 0x090e15, fogNear: 240, fogFar: 660,
    sunGlow: 0x6d7eff, sunGlowOp: 0.42, shaft: 0x8ea0ff, shaftOp: 0.12
  };

  function applyNightTheme() {
    var p = PAL;
    MAT.plate.color.setHex(p.plate);
    MAT.road.color.setHex(p.road);
    MAT.yard.color.setHex(p.yard);
    MAT.grass.color.setHex(p.grass);
    MAT.water.color.setHex(p.water);
    MAT.roof.color.setHex(p.roof);
    MAT.roofBlue.color.setHex(p.roofBlue);
    MAT.blueGlass.color.setHex(p.blueGlass);
    MAT.trim.color.setHex(p.trim);
    MAT.rib.color.setHex(p.rib);
    MAT.crown.color.setHex(p.crown);
    MAT.trunk.color.setHex(p.trunk);
    MAT.car.color.setHex(p.car);
    MAT.roadMark.color.setHex(p.mark);
    MAT.glassDark.color.setHex(p.glassDark);
    MAT.apron.color.setHex(0x2b333d);
    MAT.glass.color.setHex(p.glass);
    MAT.frame.color.setHex(p.frame);
    MAT.mark.color.setHex(p.mark);
    MAT.glassBand.color.setHex(0x516779);
    MAT.seam.color.setHex(p.frame);
    MAT.seam.opacity = 0.35;
    MAT.line.color.setHex(p.edge);
    MAT.line.opacity = p.edgeOp;
    hemi.color.setHex(p.hemiSky);
    hemi.groundColor.setHex(p.hemiGround);
    hemi.intensity = p.hemi;
    sun.color.setHex(p.sunColor);
    sun.intensity = p.sun;
    fill.color.setHex(p.fillColor);
    fill.intensity = p.fill;
    rim.color.setHex(p.rimColor);
    rim.intensity = p.rim;
    catcher.material.opacity = p.catchShadow;
    BLOB_MAT.opacity = p.blob;
    groundGlow.material.opacity = p.glowOp;
    groundGlow.material.color.setHex(p.glowColor);
    scene.fog.color.setHex(p.fog);
    scene.fog.near = p.fogNear;
    scene.fog.far = p.fogFar;
    sunGlow.material.color.setHex(p.sunGlow);
    sunGlow.material.opacity = p.sunGlowOp;
    sunGlow.userData.base = p.sunGlowOp;
    plateAO.material.opacity = p.aoOp;
    shafts.forEach(function (m) {
      m.material.color.setHex(p.shaft);
      m.userData.base = p.shaftOp * m.userData.scale;
      m.material.opacity = m.userData.base;
    });
    MAT.roof.roughness = 0.8;
    MAT.roofBlue.roughness = 0.82;
    MAT.blueGlass.roughness = 0.28;
    MAT.trim.roughness = 0.85;
    MAT.car.roughness = 0.6;
    MAT.water.roughness = 0.45;
    MAT.road.roughness = 0.98;
    MAT.plate.roughness = 0.95;
    MAT.glass.roughness = 0.28;
    MAT.glassBand.roughness = 0.3;
    MAT.mark.opacity = 0.5;
    MAT.roadMark.opacity = 0.3;
    MAT.glassDark.roughness = 0.3;
    var nightRoof = new THREE.Color(0x3a4450);
    Object.keys(toneMats).forEach(function (k) {
      var tm = toneMats[k];
      tm.color.setHex(tm.userData.day).lerp(nightRoof, 0.32);
      tm.roughness = 0.82;
    });
    buildings.forEach(function (b) {
      if (b.keepTone) {
        b._mat.color.setHex(b._tone).lerp(nightRoof, 0.32);
        return;
      }
      b._tone = p.body;
      b._mat.color.setHex(b._tone);
    });
    scene.environment = null;
    scene.traverse(function (o) {
      var m = o.material;
      if (!m) return;
      var list = m.length !== undefined ? m : [m];
      for (var i = 0; i < list.length; i++) {
        if (list[i].isMeshStandardMaterial) list[i].envMapIntensity = 0;
      }
    });
  }

  /* ---------------- loop ---------------- */
  var clock = new THREE.Clock();

  function frame() {
    var dt = Math.min(clock.getDelta(), 0.05);
    var now = performance.now();

    if (autoOn && !autoTween && !dragging && now >= autoNextAt) {
      focusFactory((focusLabel + 1) % LABELS.length);
      autoNextAt = now + AUTO_MS;
    }

    var k = Math.min(1, dt * 7);
    if (autoTween) {
      var tp = Math.min(1, (now - autoTween.start) / autoTween.dur);
      var te = easeInOutCubic(tp);
      var f = autoTween.from, to = autoTween.to;
      cam.theta = f.theta + (to.theta - f.theta) * te;
      cam.phi = f.phi + (to.phi - f.phi) * te;
      cam.tx = f.tx + (to.tx - f.tx) * te;
      cam.ty = f.ty + (to.ty - f.ty) * te;
      cam.tz = f.tz + (to.tz - f.tz) * te;
      cam.r += (dst.r - cam.r) * k;
      if (tp >= 1) autoTween = null;
    } else {
      cam.theta += (dst.theta - cam.theta) * k;
      cam.phi += (dst.phi - cam.phi) * k;
      cam.r += (dst.r - cam.r) * k;
      cam.tx += (dst.tx - cam.tx) * k;
      cam.ty += (dst.ty - cam.ty) * k;
      cam.tz += (dst.tz - cam.tz) * k;
    }

    if (intro.active) {
      var ip = Math.min(1, (now - intro.start) / INTRO_MS);
      var ie = 1 - Math.pow(1 - ip, 3); // easeOutCubic：起步快、收尾缓，放大感更自然
      intro.mul = 1 + (INTRO_ZOOM - 1) * (1 - ie);
      intro.theta = INTRO_THETA * (1 - ie);
      intro.phi = INTRO_PHI * (1 - ie);
      if (ip >= 1) { intro.active = false; intro.mul = 1; intro.theta = 0; intro.phi = 0; }
    }

    var phi = cam.phi + intro.phi;
    var theta = cam.theta + intro.theta;
    var cp = Math.cos(phi);
    viewScale += ((fsOn ? FS_SCALE : 1) - viewScale) * k;
    // 全屏切换时右移量与 viewScale 一样用 k 平滑，避免瞬跳；只叠加到相机坐标，不改 cam/dst
    var shiftTarget = SHIFT_X + (fsOn ? FS_SHIFT_X : 0);
    shiftCur += (shiftTarget - shiftCur) * k;
    var rr = cam.r * viewScale * intro.mul;
    camera.position.set(
      cam.tx + rr * cp * Math.sin(theta) - shiftCur,
      cam.ty + rr * Math.sin(phi),
      cam.tz + rr * cp * Math.cos(theta)
    );
    camera.lookAt(cam.tx - shiftCur, cam.ty, cam.tz);

    var tt = performance.now() / 1000;
    if (sunGlow.userData.base) sunGlow.material.opacity = sunGlow.userData.base * (0.9 + Math.sin(tt * 0.23) * 0.1);
    for (var si = 0; si < shafts.length; si++) {
      var sm = shafts[si];
      sm.material.opacity = sm.userData.base * (0.8 + Math.sin(tt * 0.45 + sm.userData.phase) * 0.2);
      sm.rotation.z += Math.sin(tt * 0.12 + si) * 0.0002;
    }

    // 道路行驶车辆：沿各自环线前进，速度随时间不规则变化
    for (var mi = 0; mi < MOVERS.length; mi++) {
      var mv = MOVERS[mi];
      var v = mv.base * (0.74 + 0.34 * Math.sin(tt * mv.w1 + mv.ph) + 0.18 * Math.sin(tt * mv.w2 + mv.ph * 1.7));
      if (v < mv.base * 0.35) v = mv.base * 0.35;
      mv.s = (mv.s + v * S * dt) % mv.total;
      var s = mv.s, j = 0, segs = mv.seg;
      while (j < segs.length - 1 && s > segs[j].l) { s -= segs[j].l; j++; }
      var sg = segs[j];
      mv.obj.position.x = sg.a[0] + sg.ux * s;
      mv.obj.position.z = sg.a[1] + sg.uz * s;
      var tgt = Math.atan2(sg.ux, sg.uz);
      if (mv.head === null) mv.head = tgt;
      var dh = tgt - mv.head;
      while (dh > Math.PI) dh -= Math.PI * 2;
      while (dh < -Math.PI) dh += Math.PI * 2;
      mv.head += dh * Math.min(1, dt * 5.5);
      mv.obj.rotation.y = mv.head;
    }

    if (hoverDirty && !dragging) { hoverDirty = false; pickHover(); }

    renderer.render(scene, camera);
    updateLabels();
  }
  applyNightTheme();
  // 场景与光源静态：阴影贴图仅首帧烘焙一次，相机移动时不再每帧重算阴影
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  /* ---------------- 生命周期：启动 / 暂停 / 销毁 ---------------- */
  var disposed = false, running = false;

  function start() {
    if (disposed || running) return;
    running = true;
    clock.getDelta();   // 丢弃暂停期间累积的时间，避免恢复后首帧跳变
    renderer.setAnimationLoop(frame);
  }
  function pause() {
    if (!running) return;
    running = false;
    renderer.setAnimationLoop(null);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    pause();
    if (ro) { ro.disconnect(); ro = null; }
    LISTENERS.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
    LISTENERS.length = 0;
    var seenGeo = new Set(), seenMat = new Set(), seenTex = new Set();
    scene.traverse(function (o) {
      if (o.geometry && !seenGeo.has(o.geometry)) { seenGeo.add(o.geometry); o.geometry.dispose(); }
      if (!o.material) return;
      var list = Array.isArray(o.material) ? o.material : [o.material];
      list.forEach(function (m) {
        if (seenMat.has(m)) return;
        seenMat.add(m);
        Object.keys(m).forEach(function (k) {
          var v = m[k];
          if (v && v.isTexture && !seenTex.has(v)) { seenTex.add(v); v.dispose(); }
        });
        m.dispose();
      });
    });
    try { renderer.forceContextLoss(); } catch (err) {}
    renderer.dispose();
    if (el.parentNode) el.parentNode.removeChild(el);
    if (labelLayer.parentNode) labelLayer.parentNode.removeChild(labelLayer);
  }

  /* ---------------- 对外实例 API ---------------- */
  var api = {
    dispose: dispose,
    pause: pause,
    resume: start,
    resize: resize,
    resetView: resetView,
    zoomBy: zoomBy,
    toggleAuto: toggleAuto,
    setFullscreen: setFullscreen,
    setCards: setCards,
    setLabels: setLabels,
    getBuildings: function () {
      return buildings
        .filter(function (b) { return !!b.id; })
        .map(function (b) { return { id: b.id, tag: b.tag, factoryId: b.factoryId, x: b.x, z: b.z, w: b.w, d: b.d, h: b.h }; });
    },
    scene: scene,
    camera: camera,
    renderer: renderer
  };

  if (opts.autoStart !== false) start();
  return api;
}
