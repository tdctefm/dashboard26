import * as THREE from "three";

// 车间内景 3D 场景（仅夜间/暗色一套配色，场景外部 UI 全部剥离到 Vue 层）
// options 可选：
//   onSelect(stationInfo | null)  点击 / 自动巡览选中 / 取消选中工位时回调
//   onHalted(stationInfo, halted) 停线状态变化时回调
//   stations { [工位id]: { todayDone, product } }  各工位展示数据（由外层从 data.js 注入）
//   texts { stations, tip, zones }  场景内 DOM 文案（由外层按当前语言注入）
export function createWorkshopScene(host, options) {
  "use strict";

  var opts = options || {};
  var onSelect = typeof opts.onSelect === "function" ? opts.onSelect : null;
  var onHalted = typeof opts.onHalted === "function" ? opts.onHalted : null;
  var stationData = opts.stations || {};
  var texts = opts.texts || {};

  // 本场景暗色配色按 ColorManagement 启用状态调校。注意该开关是 THREE 的模块级全局状态，
  // 会影响其他场景；factoryScene.js / earthScene.js 在挂载时会各自显式复位为 false。
  if (THREE.ColorManagement) THREE.ColorManagement.enabled = true;

  /* ---------------- 渲染器 / 场景 ---------------- */
  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  if ("outputEncoding" in renderer) renderer.outputEncoding = THREE.sRGBEncoding;
  host.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x080d13, 210, 560);
  var camera = new THREE.PerspectiveCamera(30, 1.5, 0.5, 900);

  var hemi = new THREE.HemisphereLight(0x506482, 0x070a0e, 0.68);
  scene.add(hemi);

  var sun = new THREE.DirectionalLight(0xdfe8ff, 0.9);
  sun.position.set(-142, 118, 96);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -120;
  sun.shadow.camera.right = 120;
  sun.shadow.camera.top = 96;
  sun.shadow.camera.bottom = -96;
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 420;
  sun.shadow.bias = -0.0009;
  sun.shadow.normalBias = 0.35;
  scene.add(sun);
  scene.add(sun.target);

  var fill = new THREE.DirectionalLight(0x3358ff, 0.18);
  fill.position.set(110, 82, -96);
  scene.add(fill);

  var rim = new THREE.DirectionalLight(0x6d7cff, 0.5);
  rim.position.set(70, 58, -130);
  scene.add(rim);

  /* ---------------- materials（暗色固定配色） ---------------- */
  function M0(color, o) {
    o = o || {};
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: o.roughness === undefined ? 0.85 : o.roughness,
      metalness: o.metalness || 0,
      flatShading: !!o.flat
    });
  }

  var M = {
    plate: M0(0x121820, { roughness: 0.96 }),
    floor: M0(0x1f262f, { roughness: 0.8, metalness: 0.04 }),
    lane: new THREE.LineDashedMaterial({ color: 0xdde6f2, dashSize: 2.3, gapSize: 1.8, transparent: true, opacity: 0.75 }),
    joint: new THREE.LineBasicMaterial({ color: 0x39475a, transparent: true, opacity: 0.4 }),
    steel: M0(0x4a6280, { roughness: 0.55, metalness: 0.28 }),
    steelDark: M0(0x2f4155, { roughness: 0.6, metalness: 0.25 }),
    body: M0(0x2f3e52, { roughness: 0.78 }),
    body2: M0(0x3a4f68, { roughness: 0.82 }),
    accent: M0(0x517093, { roughness: 0.68, metalness: 0.05 }),
    accent2: M0(0x3d5878, { roughness: 0.62, metalness: 0.08 }),
    belt: M0(0x1a1f26, { roughness: 0.92 }),
    rail: M0(0xaeb9c7, { roughness: 0.36, metalness: 0.5 }),
    box: M0(0xcf9140, { roughness: 0.88 }),
    box2: M0(0xdc9f4c, { roughness: 0.88 }),
    garmentA: M0(0xd6a45f, { roughness: 0.92 }),
    garmentB: M0(0x8b93a8, { roughness: 0.92 }),
    suitA: M0(0x33445c, { roughness: 0.9 }),
    suitB: M0(0x3a3f4a, { roughness: 0.9 }),
    hanger: M0(0xb2bdcb, { roughness: 0.38, metalness: 0.48 }),
    truckBody: M0(0x2c3a4c, { roughness: 0.74 }),
    cab: M0(0x3b5470, { roughness: 0.58, metalness: 0.16 }),
    glass: M0(0x3c5a78, { roughness: 0.22, metalness: 0.42 }),
    tire: M0(0x0e1116, { roughness: 0.96 }),
    mannequin: M0(0x394656, { roughness: 0.92 }),
    monitor: M0(0x0c1015, { roughness: 0.5, metalness: 0.2 }),
    screen: new THREE.MeshBasicMaterial({ color: 0x6d90b6 }),
    led: new THREE.MeshBasicMaterial({ color: 0x57c78b }),
    ledWarn: new THREE.MeshBasicMaterial({ color: 0xd79a3a }),
    ledStop: new THREE.MeshBasicMaterial({ color: 0xdd4b3e }),
    scan: new THREE.MeshBasicMaterial({ color: 0x8b95ff, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }),
    paper: M0(0xd8dbe0, { roughness: 1 }),
    darkPart: M0(0x070a0e, { roughness: 0.9 }),
    edge: new THREE.LineBasicMaterial({ color: 0x6b788a, transparent: true, opacity: 0.4 })
  };

  // 面料卷低饱和多色材质（以深色为主）
  var FABRIC_COLORS = [
    0x3d4c5c, 0x4b525a, 0x8a9478, 0x445253, 0x574b42,
    0x55464b, 0x8fa3b8, 0x69737e, 0xb3a184, 0xa58a92
  ];
  var FABRIC_MATS = FABRIC_COLORS.map(function (c) { return M0(c, { roughness: 0.92 }); });

  // 工位高亮配色（暗色主题）
  var ACC_ACCENT = 0x517093;
  var ACC_HOVER = 0xcfd8ee;
  var ACC_SEL = 0xaebfe0;
  var ACC_HALT = 0xcaa9a4;
  var RING_COLOR = 0x8b95ff;

  var pickMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

  /* ---------------- 几何体辅助函数（带缓存） ---------------- */
  var geoCache = {};
  function boxGeo(w, h, d) {
    var k = "b" + w + "_" + h + "_" + d;
    return geoCache[k] || (geoCache[k] = new THREE.BoxGeometry(w, h, d));
  }
  function cylGeo(r, h, seg) {
    var k = "c" + r + "_" + h + "_" + seg;
    return geoCache[k] || (geoCache[k] = new THREE.CylinderGeometry(r, r, h, seg));
  }
  function coneGeo(rt, rb, h, seg) {
    var k = "k" + rt + "_" + rb + "_" + h + "_" + seg;
    return geoCache[k] || (geoCache[k] = new THREE.CylinderGeometry(rt, rb, h, seg));
  }
  function sphereGeo(r, seg) {
    var k = "s" + r + "_" + seg;
    return geoCache[k] || (geoCache[k] = new THREE.SphereGeometry(r, seg, Math.max(6, seg >> 1)));
  }
  function edgesOf(geo) {
    if (!geo.userData.eg) geo.userData.eg = new THREE.EdgesGeometry(geo, 32);
    return geo.userData.eg;
  }
  function mk(parent, geo, mat, x, y, z) {
    var m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function bx(parent, w, h, d, mat, x, y, z, o) {
    var m = mk(parent, boxGeo(w, h, d), mat, x, y, z);
    if (o) {
      if (o.rx) m.rotation.x = o.rx;
      if (o.ry) m.rotation.y = o.ry;
      if (o.rz) m.rotation.z = o.rz;
      if (o.nocast) m.castShadow = false;
      if (o.norecv) m.receiveShadow = false;
    }
    if (o && o.edge) {
      var e = new THREE.LineSegments(edgesOf(m.geometry), M.edge);
      e.position.copy(m.position);
      e.rotation.copy(m.rotation);
      parent.add(e);
    }
    return m;
  }
  function cyl(parent, r, h, mat, x, y, z, o) {
    o = o || {};
    var m = mk(parent, cylGeo(r, h, o.seg || 16), mat, x, y, z);
    if (o.rx) m.rotation.x = o.rx;
    if (o.ry) m.rotation.y = o.ry;
    if (o.rz) m.rotation.z = o.rz;
    if (o.nocast) m.castShadow = false;
    return m;
  }
  function cone(parent, rt, rb, h, mat, x, y, z, o) {
    o = o || {};
    var m = mk(parent, coneGeo(rt, rb, h, o.seg || 14), mat, x, y, z);
    if (o.rx) m.rotation.x = o.rx;
    if (o.ry) m.rotation.y = o.ry;
    if (o.rz) m.rotation.z = o.rz;
    return m;
  }
  function ball(parent, r, mat, x, y, z, seg) {
    return mk(parent, sphereGeo(r, seg || 14), mat, x, y, z);
  }
  function group(parent, x, y, z, ry) {
    var g = new THREE.Group();
    g.position.set(x || 0, y || 0, z || 0);
    if (ry) g.rotation.y = ry;
    (parent || scene).add(g);
    return g;
  }

  /* ================= 硅藻土质感地面 ================= */
  var FW = 84, FD = 50, PLATE = 2.8;

  function roundRect(w, d, r) {
    var s = new THREE.Shape();
    var x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + d - r);
    s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d);
    s.quadraticCurveTo(x, y + d, x, y + d - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  var slab = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundRect(FW * 2 + 0.8, FD * 2 + 0.8, 8), { depth: PLATE, bevelEnabled: false, curveSegments: 8 }),
    M.plate
  );
  slab.rotation.x = -Math.PI / 2;
  slab.position.y = -PLATE;
  slab.castShadow = true;
  slab.receiveShadow = true;
  scene.add(slab);

  var floorMesh = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(FW * 2 - 0.8, FD * 2 - 0.8, 7.4), 20), M.floor);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0.03;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  (function floorRim() {
    var pts = roundRect(FW * 2 - 0.7, FD * 2 - 0.7, 7.4).getPoints(120).map(function (p) {
      return new THREE.Vector3(p.x, 0.05, -p.y);
    });
    scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), M.edge));
  })();

  (function joints() {
    var pts = [];
    for (var gx = -70; gx <= 70; gx += 14) {
      pts.push(new THREE.Vector3(gx, 0.06, -44), new THREE.Vector3(gx, 0.06, 44));
    }
    for (var gz = -42; gz <= 42; gz += 14) {
      pts.push(new THREE.Vector3(-72, 0.06, gz), new THREE.Vector3(72, 0.06, gz));
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), M.joint));
  })();

  /* ---------------- AGV 虚线通道 ---------------- */
  var LANES = [];
  function lane(pts, closed) {
    var v = pts.map(function (p) { return new THREE.Vector3(p[0], 0.1, p[1]); });
    var curve = new THREE.CatmullRomCurve3(v, !!closed, "catmullrom", 0.04);
    var geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(closed ? 460 : 260));
    var line = new THREE.Line(geo, M.lane);
    line.computeLineDistances();
    scene.add(line);
    LANES.push({ curve: curve, line: line });
    return curve;
  }

  var laneMain = lane([[-46, -8], [-46, 12], [-46, 30], [-20, 30], [10, 30], [34, 30], [34, 10], [34, -8], [10, -8], [-20, -8]], true);
  lane([[-54, -47.5], [-20, -47.5], [10, -47.5], [44, -47.5]], false);

  function stud(x, z) {
    var g = group(scene, x, 0, z);
    cyl(g, 1.2, 0.36, M.steelDark, 0, 0.18, 0, { seg: 22 });
    cyl(g, 0.92, 0.08, M.rail, 0, 0.4, 0, { seg: 22, nocast: true });
  }
  [[-46, -8], [-46, 30], [34, 30], [34, -8], [10, 30], [10, -8], [-54, -47.5], [44, -47.5]].forEach(function (p) { stud(p[0], p[1]); });

  /* ---------------- 氛围光效 ---------------- */
  function glowTex(r, g, b) {
    var c = document.createElement("canvas");
    c.width = c.height = 256;
    var x = c.getContext("2d");
    var gr = x.createRadialGradient(128, 128, 0, 128, 128, 126);
    gr.addColorStop(0, "rgba(" + r + "," + g + "," + b + ",0.5)");
    gr.addColorStop(0.42, "rgba(" + r + "," + g + "," + b + ",0.14)");
    gr.addColorStop(1, "rgba(" + r + "," + g + "," + b + ",0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  var sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex(255, 255, 255), color: 0x3350e6, transparent: true, opacity: 0.17,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: false
  }));
  sunGlow.scale.set(300, 300, 1);
  sunGlow.position.set(-210, 190, -120);
  sunGlow.renderOrder = -3;
  sunGlow.userData.base = 0.17;
  scene.add(sunGlow);

  var groundGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(300, 220),
    new THREE.MeshBasicMaterial({ map: glowTex(255, 243, 224), color: 0x3350e6, transparent: true, opacity: 0.119, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.y = 0.07;
  groundGlow.material.fog = false;
  scene.add(groundGlow);

  /* ---------------- 柔和接触阴影 ---------------- */
  function blobTex() {
    var c = document.createElement("canvas");
    c.width = c.height = 128;
    var x = c.getContext("2d");
    var g = x.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, "rgba(0,0,0,0.7)");
    g.addColorStop(0.52, "rgba(0,0,0,0.26)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    var t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }
  var blobMat = new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.8 });
  function blob(x, z, w, d, rot) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), blobMat);
    m.rotation.x = -Math.PI / 2;
    if (rot) m.rotation.z = rot;
    m.position.set(x + w * 0.05, 0.08, z - d * 0.05);
    scene.add(m);
    return m;
  }

  /* ---------------- 场景内叠加层：区域标签 + 悬浮提示 ---------------- */
  var overlay = document.createElement("div");
  overlay.className = "workshop-overlay";
  host.appendChild(overlay);

  var ZONES = [
    { key: "controlRoom", t: "CONTROL ROOM", p: [-66, -35], y: 9 },
    { key: "fabricStorage", t: "FABRIC STORAGE", p: [-63, 25], y: 1.4 },
    { key: "hangingSewing", t: "HANGING SEWING", p: [0, -29], y: 1.2 },
    { key: "smartCutting", t: "SMART CUTTING", p: [-2, 19.5], y: 1.2 },
    { key: "finishedBuffer", t: "FINISHED BUFFER", p: [57, -37], y: 16.4 },
    { key: "packing", t: "PACKING", p: [46, 43], y: 1.2 }
  ];
  ZONES.forEach(function (z) {
    var d = document.createElement("div");
    d.className = "workshop-zlabel";
    d.textContent = (texts.zones && texts.zones[z.key]) || z.t;
    d.style.opacity = "0";
    overlay.appendChild(d);
    z.el = d;
    z.v = new THREE.Vector3(z.p[0], z.y, z.p[1]);
  });

  var tip = document.createElement("div");
  tip.className = "workshop-tip";
  overlay.appendChild(tip);

  /* ---------------- 选中高亮环 / 光晕 ---------------- */
  var ring = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1, 72),
    new THREE.MeshBasicMaterial({ color: RING_COLOR, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  ring.position.y = 0.16;
  scene.add(ring);

  var halo = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: glowTex(120, 134, 255), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.12;
  halo.material.fog = false;
  scene.add(halo);

  /* ================= 道具建模函数 ================= */

  // 西装衣身轮廓（正面剪影：肩线、袖身、袖口、收腰、下摆），挤出并倒角成体量
  var suitGeo = null;
  function suitGeoOnce() {
    if (suitGeo) return suitGeo;
    var P = [
      [-1.06, -3.10], [1.06, -3.10], [1.16, -2.55], [1.00, -1.20], [1.16, -0.92],
      [1.50, -2.78], [2.02, -2.70], [1.96, -2.25], [1.70, -0.72], [1.52, -0.26],
      [0.50, -0.02], [0.34, 0.16], [-0.34, 0.16], [-0.50, -0.02], [-1.52, -0.26],
      [-1.70, -0.72], [-1.96, -2.25], [-2.02, -2.70], [-1.50, -2.78], [-1.16, -0.92],
      [-1.00, -1.20], [-1.16, -2.55]
    ];
    var sh = new THREE.Shape();
    P.forEach(function (p, i) { if (i === 0) sh.moveTo(p[0], p[1]); else sh.lineTo(p[0], p[1]); });
    sh.closePath();
    suitGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.56, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 2, curveSegments: 2 });
    suitGeo.translate(0, 0, -0.28);
    return suitGeo;
  }

  function garment(parent, mat, x, top, z, s, ry) {
    var g = group(parent, x, top, z, ry);
    var hook = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 5, 12, Math.PI), M.hanger);
    hook.position.y = -0.02;
    g.add(hook);
    bx(g, 3.0, 0.09, 0.09, M.hanger, 0, -0.34, 0, { nocast: true });

    var body = new THREE.Mesh(suitGeoOnce(), mat);
    body.position.set(0, -0.42, 0.02);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    bx(g, 0.46, 0.86, 0.08, M.paper, 0, -0.84, 0.4, { nocast: true });
    bx(g, 0.16, 0.78, 0.06, M.darkPart, 0, -0.98, 0.44, { nocast: true });
    bx(g, 0.44, 1.22, 0.12, mat, -0.34, -0.9, 0.42, { rz: 0.3, edge: true });
    bx(g, 0.44, 1.22, 0.12, mat, 0.34, -0.9, 0.42, { rz: -0.3, edge: true });
    cyl(g, 0.08, 0.08, M.hanger, 0.14, -1.74, 0.42, { rx: Math.PI / 2, seg: 12, nocast: true });
    cyl(g, 0.08, 0.08, M.hanger, 0.14, -2.24, 0.42, { rx: Math.PI / 2, seg: 12, nocast: true });
    bx(g, 0.62, 0.12, 0.1, mat, -0.62, -2.5, 0.4, { edge: true, nocast: true });
    bx(g, 0.62, 0.12, 0.1, mat, 0.62, -2.5, 0.4, { edge: true, nocast: true });
    bx(g, 0.4, 0.1, 0.08, mat, 0.6, -1.62, 0.4, { edge: true, nocast: true });

    if (s) g.scale.setScalar(s);
    return g;
  }

  function stationPad(parent, w, d, accMat) {
    bx(parent, w, 0.36, d, M.steelDark, 0, 0.18, 0, { edge: true });
    bx(parent, w - 0.9, 0.1, d - 0.9, accMat, 0, 0.4, 0);
  }

  /* ---------------- 面料卷货架 ---------------- */
  function fabricRack(cx, cz, accMat) {
    var g = group(scene, cx, 0, cz);
    var fc = 0;
    function fm() { return FABRIC_MATS[(fc++ * 7) % FABRIC_MATS.length]; }
    if (accMat) bx(g, 27, 0.14, 43, accMat, -1.5, 0.07, 3.5);
    [-6.25, 13.25].forEach(function (mz) {
      [-1, 1].forEach(function (sx) {
        [-1, 1].forEach(function (sz) {
          bx(g, 0.46, 13.5, 0.46, M.accent2, sx * 6.2, 6.75, mz + sz * 9.3, { edge: true });
        });
      });
      bx(g, 12.8, 0.4, 0.4, M.accent2, 0, 13.2, mz - 9.3);
      bx(g, 12.8, 0.4, 0.4, M.accent2, 0, 13.2, mz + 9.3);
      bx(g, 0.4, 0.4, 19.0, M.accent2, -6.2, 13.2, mz);
      bx(g, 0.4, 0.4, 19.0, M.accent2, 6.2, 13.2, mz);
      for (var lvl = 0; lvl < 4; lvl++) {
        var y = 2.8 + lvl * 2.95;
        bx(g, 0.32, 0.32, 18.0, M.steel, -5.85, y - 1.65, mz, { nocast: true });
        bx(g, 0.32, 0.32, 18.0, M.steel, 5.85, y - 1.65, mz, { nocast: true });
        for (var k = -2; k <= 2; k++) {
          cyl(g, 1.45, 11.5, fm(), 0, y, mz + k * 3.8, { rz: Math.PI / 2, seg: 18 });
        }
      }
    });
    var loose = group(g, 9.0, 0, -12.5, 0.45);
    cyl(loose, 1.45, 5.0, fm(), 0, 1.45, 0, { rz: Math.PI / 2, seg: 16 });
    cyl(loose, 1.45, 5.0, fm(), 0, 1.45, 3.4, { rz: Math.PI / 2, seg: 16 });
    var pile = group(g, -10.2, 0, 20.5);
    bx(pile, 5.2, 0.85, 4.0, fm(), 0, 0.425, 0);
    bx(pile, 4.8, 0.75, 3.6, fm(), 0.2, 1.2, 0.1);
    bx(pile, 4.2, 0.65, 3.1, fm(), -0.1, 1.9, 0);
    return g;
  }

  /* ---------------- 吊挂缝制线 ---------------- */
  function loopPoints(w, d, y) {
    var x = w / 2, z = d / 2, r = Math.min(w, d) * 0.2;
    return [
      new THREE.Vector3(-x + r, y, -z), new THREE.Vector3(x - r, y, -z),
      new THREE.Vector3(x, y, -z + r), new THREE.Vector3(x, y, z - r),
      new THREE.Vector3(x - r, y, z), new THREE.Vector3(-x + r, y, z),
      new THREE.Vector3(-x, y, z - r), new THREE.Vector3(-x, y, -z + r)
    ];
  }

  function sewingLine(cx, cz, accMat) {
    var g = group(scene, cx, 0, cz);
    var needles = [], hangers = [];
    bx(g, 58.4, 0.5, 13.8, M.steelDark, 0, 0.25, 0, { edge: true });
    bx(g, 57.4, 0.12, 12.8, accMat, 0, 0.53, 0);

    for (var i = 0; i < 6; i++) {
      var sg = group(g, -20 + i * 8, 0, 0);
      [-1, 1].forEach(function (lx) {
        [-1, 1].forEach(function (lz) {
          bx(sg, 0.34, 3.0, 0.34, M.steel, lx * 2.8, 1.5, lz * 1.45);
        });
      });
      bx(sg, 6.4, 0.42, 3.6, M.body, 0, 3.12, 0, { edge: true });
      bx(sg, 5.4, 0.1, 2.8, M.body2, 0, 3.38, 0);
      bx(sg, 2.0, 1.15, 2.4, M.body, -0.7, 4.24, -0.15, { edge: true });
      bx(sg, 0.55, 0.55, 1.05, M.accent, 0.85, 4.36, -0.15);
      var nd = bx(sg, 0.12, 0.9, 0.12, M.rail, 0.5, 3.66, 0.55);
      needles.push({ m: nd, y0: 3.66, phase: i * 1.7 });
      cyl(sg, 0.5, 0.16, M.accent2, -1.78, 4.24, 0.2, { rz: Math.PI / 2, seg: 14 });
      cyl(sg, 0.2, 0.62, M.box, -0.25, 5.08, -0.72, { seg: 10 });
      cyl(sg, 0.2, 0.62, M.garmentB, 0.42, 5.08, -0.72, { seg: 10 });
      bx(sg, 2.3, 0.09, 1.5, M.paper, 1.15, 3.46, 0.55);
      bx(sg, 0.22, 0.22, 0.22, M.led, -0.7, 4.92, -0.35);

      if (i % 2 === 1) {
        var st = group(sg, 1.6, 0, -3.1);
        bx(st, 0.16, 6.3, 0.16, M.steel, 0, 3.15, 0);
        bx(st, 2.2, 0.14, 0.14, M.steel, 0.85, 6.2, 0);
        garment(st, i === 3 ? M.suitB : M.suitA, 1.6, 6.1, 0, 0.9, 0);
      }
    }

    var railY = 10.7;
    var railCurve = new THREE.CatmullRomCurve3(loopPoints(50, 11.6, railY), true, "catmullrom", 0.06);
    var tube = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 200, 0.17, 6, true), M.rail);
    tube.castShadow = true;
    g.add(tube);

    [-1, 1].forEach(function (px) {
      [-1, 1].forEach(function (pz) {
        bx(g, 0.36, 12.2, 0.36, M.steel, px * 25.8, 6.1, pz * 6.2, { edge: true });
      });
    });
    bx(g, 0.42, 0.42, 13.0, M.steel, -25.8, 12.0, 0);
    bx(g, 0.42, 0.42, 13.0, M.steel, 25.8, 12.0, 0);
    bx(g, 52.2, 0.42, 0.42, M.steel, 0, 12.0, 6.2);
    bx(g, 52.2, 0.42, 0.42, M.steel, 0, 12.0, -6.2);
    for (var rx = -20; rx <= 20; rx += 10) {
      bx(g, 0.12, 1.1, 0.12, M.rail, rx, 11.25, 5.55, { nocast: true });
      bx(g, 0.12, 1.1, 0.12, M.rail, rx, 11.25, -5.55, { nocast: true });
    }

    for (var h = 0; h < 6; h++) {
      var hg = group(g, 0, 0, 0);
      garment(hg, h % 3 === 1 ? M.suitB : M.suitA, 0, 0, 0, 0.92, 0);
      hangers.push({ g: hg, t: h / 6, speed: 0.006 });
    }

    return { g: g, needles: needles, hangers: hangers, railCurve: railCurve };
  }

  /* ---------------- 裁剪台 + 机械臂 ---------------- */
  function buildRobot(parent, x, y, z) {
    var g = group(parent, x, y, z);
    cyl(g, 1.5, 0.5, M.steelDark, 0, 0.25, 0, { seg: 20 });
    var base = group(g, 0, 0.5, 0);
    cyl(base, 1.15, 1.0, M.body, 0, 0.5, 0, { seg: 18 });
    var armA = group(base, 0, 1.0, 0);
    bx(armA, 0.9, 3.6, 0.9, M.accent, 0, 1.7, 0, { edge: true });
    var armB = group(armA, 0, 3.3, 0);
    armB.rotation.x = 0.9;
    bx(armB, 0.7, 3.2, 0.7, M.body, 0, 1.4, 0, { edge: true });
    var head = group(armB, 0, 2.9, 0);
    bx(head, 0.9, 0.8, 0.9, M.accent2, 0, 0.2, 0, { edge: true });
    bx(head, 0.14, 0.9, 0.14, M.rail, -0.35, -0.35, 0);
    bx(head, 0.14, 0.9, 0.14, M.rail, 0.35, -0.35, 0);
    return { g: g, base: base, armA: armA, armB: armB };
  }

  /* ---------------- 裁床布片图案（五台裁床各 2-3 片整齐摆放的裁片，形状尺寸各不相同） ---------------- */
  var CUT_LAY_SHAPES = [
    [[-0.55, -0.95], [0.15, -1.0], [0.6, -0.72], [0.68, 0.1], [0.6, 0.88], [0.3, 0.98], [-0.45, 0.95], [-0.68, 0.55], [-0.62, -0.3]],
    [[-0.32, -1.0], [0.3, -0.98], [0.48, -0.55], [0.38, 0.5], [0.46, 0.92], [-0.06, 1.0], [-0.4, 0.85], [-0.36, -0.1]],
    [[-0.5, -0.9], [0.1, -1.0], [0.55, -0.8], [0.62, -0.1], [0.48, 0.15], [0.65, 0.55], [0.45, 0.95], [-0.35, 0.92], [-0.62, 0.4], [-0.55, -0.4]],
    [[-0.7, -0.62], [0.02, -0.8], [0.72, -0.6], [0.78, 0.05], [0.55, 0.68], [0.0, 0.82], [-0.58, 0.62], [-0.76, 0.1]],
    [[-0.62, -0.5], [0.05, -0.66], [0.66, -0.45], [0.7, 0.25], [0.42, 0.66], [-0.2, 0.7], [-0.66, 0.42], [-0.7, -0.1]]
  ];
  var CUT_LAY_COLORS = ["#333b45", "#3a3732", "#343b37", "#3a3437", "#373540"];
  // 每台裁床的裁片摆放：[形状序号, 中心 x, 中心 y, 旋转角(°), 半长(px)]，像素坐标对应 256×640 台面贴图
  var CUT_LAY_PIECES = [
    [[0, 128, 215, 0, 76], [1, 128, 455, 0, 60]],
    [[3, 128, 120, 0, 52], [2, 128, 315, 0, 62], [0, 128, 520, 0, 70]],
    [[1, 128, 195, 0, 74], [3, 128, 445, 0, 66]],
    [[4, 128, 125, 0, 56], [0, 128, 310, 0, 60], [2, 128, 505, 0, 66]],
    [[2, 128, 205, 0, 80], [1, 128, 465, 0, 64]]
  ];

  function cutLayTex(variant) {
    var c = document.createElement("canvas");
    c.width = 256;
    c.height = 640;
    var x = c.getContext("2d");
    var vi = variant % CUT_LAY_PIECES.length;
    var pieces = CUT_LAY_PIECES[vi];

    x.lineJoin = "round";
    x.lineCap = "round";
    for (var k = 0; k < pieces.length; k++) {
      var p = pieces[k];
      var pts = CUT_LAY_SHAPES[p[0] % CUT_LAY_SHAPES.length];
      x.save();
      x.translate(p[1], p[2]);
      x.rotate(p[3] * Math.PI / 180);
      x.beginPath();
      for (var i = 0; i < pts.length; i++) {
        var px = pts[i][0] * p[4], py = pts[i][1] * p[4];
        if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
      }
      x.closePath();
      x.fillStyle = CUT_LAY_COLORS[(vi + k) % CUT_LAY_COLORS.length];
      x.fill();
      x.restore();
    }

    var t = new THREE.CanvasTexture(c);
    if ("encoding" in t) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function cutTable(cx, cz, accMat, withRobot, variant) {
    var g = group(scene, cx, 0, cz);
    bx(g, 10.4, 0.14, 24.6, accMat, 0, 0.07, 0);
    [-1, 1].forEach(function (lx) {
      [-1, 1].forEach(function (lz) {
        bx(g, 0.6, 3.2, 0.6, M.steel, lx * 4.35, 1.6, lz * 10.6, { edge: true });
      });
      bx(g, 0.42, 0.42, 22.4, M.steel, lx * 4.35, 0.85, 0);
      bx(g, 1.1, 0.5, 22.6, M.steelDark, lx * 4.35, 3.1, 0);
    });
    bx(g, 9.5, 0.7, 23.0, M.body, 0, 3.42, 0, { edge: true });
    bx(g, 8.7, 0.1, 21.8, M.belt, 0, 3.82, 0);
    bx(g, 0.5, 0.5, 22.6, M.rail, -4.7, 6.9, 0);
    bx(g, 0.5, 0.5, 22.6, M.rail, 4.7, 6.9, 0);

    var bridge = group(g, 0, 0, 0);
    bx(bridge, 10.4, 0.9, 1.5, M.accent2, 0, 7.3, 0, { edge: true });
    bx(bridge, 1.2, 1.3, 1.7, M.steel, -4.7, 7.3, 0);
    bx(bridge, 1.2, 1.3, 1.7, M.steel, 4.7, 7.3, 0);
    bx(bridge, 2.2, 1.7, 2.0, M.body, 0, 6.3, 0, { edge: true });
    bx(bridge, 0.16, 1.1, 0.6, M.rail, 0, 5.05, 0);
    bx(bridge, 0.6, 0.16, 2.2, M.scan, 0, 5.25, 0);

    var mark = new THREE.Mesh(
      new THREE.PlaneGeometry(8.7, 21.8),
      new THREE.MeshBasicMaterial({ map: cutLayTex(variant || 0), transparent: true, depthWrite: false })
    );
    mark.rotation.x = -Math.PI / 2;
    mark.position.y = 3.89;
    g.add(mark);

    var cb = group(g, 6.2, 0, 7.8);
    bx(cb, 1.5, 3.6, 1.5, M.body, 0, 1.8, 0, { edge: true });
    bx(cb, 0.1, 1.2, 1.0, M.screen, -0.78, 2.9, 0);
    bx(cb, 0.24, 0.24, 0.24, M.led, 0.35, 3.72, 0.4);

    var robot = withRobot ? buildRobot(g, 0, 3.8, -8.6) : null;
    return { g: g, bridge: bridge, robot: robot };
  }

  /* ---------------- 输送线 + 包装隧道 ---------------- */
  function slatTex() {
    var c = document.createElement("canvas");
    c.width = 64;
    c.height = 8;
    var x = c.getContext("2d");
    x.fillStyle = "#262a30";
    x.fillRect(0, 0, 64, 8);
    x.fillStyle = "#4d545c";
    x.fillRect(2, 0, 3, 8);
    x.fillRect(34, 0, 3, 8);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if ("encoding" in t) t.encoding = THREE.sRGBEncoding;
    return t;
  }
  var SLAT = slatTex();

  function conveyor(cx, cz, len, accMat) {
    var g = group(scene, cx, 0, cz);
    var legs = Math.max(2, Math.round(len / 6));
    for (var i = 0; i <= legs; i++) {
      var x = -len / 2 + (i / legs) * len;
      [-1, 1].forEach(function (s) {
        bx(g, 0.3, 2.2, 0.3, M.steel, x, 1.1, s * 1.95);
      });
    }
    bx(g, len, 0.3, 4.9, M.steelDark, 0, 2.35, 0, { edge: true });
    var bt = SLAT.clone();
    bt.needsUpdate = true;
    bt.wrapS = bt.wrapT = THREE.RepeatWrapping;
    bt.repeat.set(len / 2.4, 1);
    var bm = new THREE.MeshStandardMaterial({ map: bt, color: 0xffffff, roughness: 0.9 });
    bx(g, len - 0.6, 0.16, 3.8, bm, 0, 2.58, 0);
    bx(g, len, 0.34, 0.24, M.rail, 0, 2.86, -2.1);
    bx(g, len, 0.34, 0.24, M.rail, 0, 2.86, 2.1);
    bx(g, len, 0.2, 0.2, accMat, 0, 2.3, 2.62);

    var boxes = [];
    for (var b = 0; b < 6; b++) {
      var bg = group(g, 0, 2.7, 0);
      bx(bg, 3.4, 3.0, 3.4, b % 2 ? M.box2 : M.box, 0, 1.5, 0, { edge: true });
      bx(bg, 0.56, 0.05, 3.44, M.paper, 0, 3.03, 0, { nocast: true });
      boxes.push({ g: bg, off: b / 6 });
    }
    return { g: g, tex: bt, boxes: boxes, len: len, speed: 4.2 };
  }

  function tunnel(cx, cz) {
    var g = group(scene, cx, 0, cz);
    bx(g, 14.4, 0.6, 10.2, M.steelDark, 0, 0.3, 0, { edge: true });
    bx(g, 13.2, 8.0, 9.2, M.body, 0, 4.4, 0, { edge: true });
    bx(g, 13.4, 0.7, 9.3, M.accent, 0, 8.15, 0);
    bx(g, 1.3, 5.6, 9.26, M.accent2, -5.4, 4.0, 0);
    bx(g, 1.3, 5.6, 9.26, M.accent2, 5.4, 4.0, 0);
    bx(g, 0.14, 5.0, 5.2, M.darkPart, -6.62, 3.5, 0);
    bx(g, 0.14, 5.0, 5.2, M.darkPart, 6.62, 3.5, 0);
    bx(g, 2.4, 4.6, 2.6, M.body2, 3.4, 10.6, 0, { edge: true });
    for (var i = 0; i < 4; i++) bx(g, 2.5, 0.14, 0.1, M.steelDark, 3.4, 9.3 + i * 0.9, 1.34);
    bx(g, 11.4, 0.12, 0.12, M.led, 0, 8.6, 4.66);
    bx(g, 1.9, 1.2, 0.1, M.screen, -2.4, 5.6, 4.64);
    return g;
  }

  /* ---------------- 货车 ---------------- */
  function truck(cx, cz, rotY) {
    var g = group(scene, cx, 0, cz, rotY || 0);
    [-7.2, 1.6, 5.8].forEach(function (x) {
      [-1, 1].forEach(function (s) {
        cyl(g, 1.35, 0.95, M.tire, x, 1.35, s * 3.3, { rx: Math.PI / 2, seg: 18 });
        cyl(g, 0.5, 1.02, M.steelDark, x, 1.35, s * 3.3, { rx: Math.PI / 2, seg: 12 });
      });
    });
    bx(g, 24, 0.7, 5.2, M.steelDark, 0.5, 2.45, 0, { edge: true });
    bx(g, 6.4, 5.8, 6.6, M.cab, -8.4, 5.7, 0, { edge: true });
    bx(g, 0.2, 3.0, 5.4, M.glass, -11.65, 7.2, 0);
    bx(g, 4.4, 2.2, 0.2, M.glass, -8.2, 7.3, 3.36);
    bx(g, 6.6, 0.8, 6.8, M.body2, -8.4, 8.9, 0);
    bx(g, 2.0, 1.2, 6.8, M.cab, -11.2, 2.9, 0);
    bx(g, 17.4, 8.0, 7.2, M.truckBody, 2.6, 7.0, 0, { edge: true });
    bx(g, 17.6, 0.5, 7.4, M.body2, 2.6, 11.25, 0);
    bx(g, 0.12, 6.6, 6.4, M.darkPart, 11.32, 6.2, 0);

    var d1 = group(g, 11.4, 6.5, 3.2);
    d1.rotation.y = 1.25;
    bx(d1, 0.24, 7.2, 3.5, M.truckBody, 0, 0, 1.75, { edge: true });
    var d2 = group(g, 11.4, 6.5, -3.2);
    d2.rotation.y = -1.25;
    bx(d2, 0.24, 7.2, 3.5, M.truckBody, 0, 0, -1.75, { edge: true });

    bx(g, 3.2, 2.8, 3.6, M.box, 7.6, 4.2, -1.2);
    bx(g, 3.2, 2.8, 3.6, M.box2, 7.6, 4.2, 2.0);

    var st = group(g, 14.0, 0, 2.0);
    bx(st, 3.0, 2.6, 3.0, M.box, 0, 1.3, 0, { edge: true });
    bx(st, 3.0, 2.6, 3.0, M.box2, 0.2, 3.9, 0.1, { edge: true });
    bx(st, 2.6, 2.2, 2.6, M.box, -0.1, 6.3, 0);
    return g;
  }

  /* ---------------- AGV 小车 ---------------- */
  function agv(cx, cz) {
    var g = group(scene, cx, 0, cz);
    [-1.85, 1.85].forEach(function (wx) {
      [-1.45, 1.45].forEach(function (wz) {
        cyl(g, 0.34, 0.3, M.tire, wx, 0.34, wz, { rz: Math.PI / 2, seg: 12, nocast: true });
      });
    });
    bx(g, 5.2, 0.62, 4.1, M.steelDark, 0, 0.66, 0);
    bx(g, 5.4, 1.0, 4.2, M.paper, 0, 1.5, 0, { edge: true });
    bx(g, 4.8, 0.16, 3.6, M.accent, 0, 2.05, 0);
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        bx(g, 0.34, 0.2, 0.34, M.led, sx * 2.2, 1.68, sz * 1.75, { nocast: true });
      });
    });
    cyl(g, 0.16, 1.6, M.steel, -2.0, 2.75, 1.3, { seg: 8 });
    bx(g, 0.4, 0.3, 0.4, M.ledWarn, -2.0, 3.6, 1.3, { nocast: true });
    bx(g, 1.6, 0.7, 1.2, M.box, 2.2, 2.42, -1.2);
    return g;
  }

  /* ---------------- 成品货架 ---------------- */
  function finishedRack(cx, cz, accMat) {
    var g = group(scene, cx, 0, cz);
    bx(g, 37, 0.14, 24, accMat, 5, 0.07, 1);
    bx(g, 35, 11.9, 0.4, M.accent2, 5, 6.1, -10, { edge: true });
    [-13, 3, 23].forEach(function (x) {
      [-10, 12].forEach(function (z) {
        bx(g, 0.42, 12.2, 0.42, M.accent2, x, 6.1, z, { edge: true });
      });
    });
    bx(g, 35.6, 0.4, 0.4, M.accent2, 5, 12.0, -10);
    bx(g, 35.6, 0.4, 0.4, M.accent2, 5, 12.0, 12);
    [-13, 3, 23].forEach(function (x) {
      bx(g, 0.4, 0.4, 22.4, M.accent2, x, 12.0, 1);
    });
    for (var lvl = 0; lvl < 3; lvl++) {
      var y = 2.0 + lvl * 2.95;
      bx(g, 16, 0.18, 20, M.body2, -5, y, 0);
      for (var cx1 = 0; cx1 < 4; cx1++) {
        for (var cz1 = 0; cz1 < 3; cz1++) {
          bx(g, 3.2, 2.6, 3.4, (lvl + cx1 + cz1) % 2 ? M.box2 : M.box, -10.4 + cx1 * 3.6, y + 1.39, -6.2 + cz1 * 6.2, { edge: true });
        }
      }
    }
    [6.6, 9.9].forEach(function (ry) {
      [-5.5, 0.5, 6.5].forEach(function (rz, row) {
        bx(g, 16.8, 0.14, 0.14, M.rail, 12, ry, rz);
        for (var i = 0; i < 5; i++) {
          garment(g, (i + row) % 2 ? M.suitB : M.suitA, 4.9 + i * 3.6, ry - 0.05, rz, 0.94, 0);
        }
      });
    });
    return g;
  }

  /* ---------------- 中控室 ---------------- */
  function controlDesk(cx, cz, accMat) {
    var g = group(scene, cx, 0, cz);
    bx(g, 18, 0.5, 11, M.steelDark, 0, 0.25, 0, { edge: true });
    bx(g, 17.2, 0.12, 10.2, accMat, 0, 0.53, 0);
    bx(g, 13.0, 0.4, 3.2, M.body, -1, 2.4, -1.8, { edge: true });
    bx(g, 13.0, 1.6, 0.3, M.body2, -1, 1.2, -3.2);
    bx(g, 0.4, 2.2, 2.6, M.steel, -7, 1.1, -1.8);
    bx(g, 0.4, 2.2, 2.6, M.steel, 5, 1.1, -1.8);
    for (var i = 0; i < 4; i++) {
      var mg = group(g, -6 + i * 3.1, 0, 0);
      bx(mg, 0.3, 0.7, 0.3, M.steelDark, 0, 3.0, -2.2);
      bx(mg, 2.3, 1.5, 0.14, M.monitor, 0, 3.8, -2.2, { edge: true });
      bx(mg, 2.1, 1.3, 0.04, M.screen, 0, 3.8, -2.11, { nocast: true });
      bx(mg, 1.4, 0.07, 0.7, M.paper, 0, 2.64, -0.8);
    }
    for (var c = 0; c < 3; c++) {
      var ch = group(g, -5 + c * 4, 0, -0.2);
      bx(ch, 1.3, 0.24, 1.3, M.accent, 0, 1.6, 0);
      bx(ch, 1.3, 1.4, 0.2, M.accent, 0, 2.35, 0.62);
      cyl(ch, 0.16, 1.5, M.steelDark, 0, 0.85, 0, { seg: 8 });
      cyl(ch, 0.7, 0.1, M.steelDark, 0, 0.12, 0, { seg: 14 });
    }
    return g;
  }

  function cabinets(cx, cz) {
    var g = group(scene, cx, 0, cz);
    bx(g, 11.4, 0.4, 6.0, M.steelDark, 0, 0.2, 0, { edge: true });
    for (var i = 0; i < 3; i++) {
      var cg = group(g, -3.7 + i * 3.7, 0.4, 0);
      bx(cg, 2.8, 6.6, 3.4, M.body, 0, 3.3, 0, { edge: true });
      for (var v = 0; v < 4; v++) bx(cg, 2.0, 0.12, 0.06, M.steelDark, 0, 5.5 - v * 0.5, 1.72, { nocast: true });
      bx(cg, 0.2, 0.2, 0.2, M.led, 0.9, 5.95, 1.72, { nocast: true });
      bx(cg, 0.16, 1.2, 0.08, M.steelDark, 0.9, 3.4, 1.72, { nocast: true });
    }
    return g;
  }

  /* ---------------- 人台转台 ---------------- */
  function turntable(cx, cz) {
    var g = group(scene, cx, 0, cz);
    cyl(g, 5.4, 0.5, M.steelDark, 0, 0.25, 0, { seg: 40 });
    cyl(g, 4.9, 0.12, M.body, 0, 0.56, 0, { seg: 40 });
    cyl(g, 4.2, 0.1, M.accent, 0, 0.63, 0, { seg: 40 });
    var rot = group(g, 0, 0.6, 0);
    for (var i = 0; i < 3; i++) {
      var a = i * Math.PI * 2 / 3 + 0.4;
      var mat = i % 2 ? M.garmentB : M.garmentA;
      var mg = group(rot, Math.cos(a) * 2.3, 0, Math.sin(a) * 2.3, -a + Math.PI / 2);
      cyl(mg, 1.1, 0.14, M.accent2, 0, 0.07, 0, { seg: 22 });
      cyl(mg, 0.12, 1.5, M.steel, 0, 0.85, 0, { seg: 8 });
      cone(mg, 0.74, 1.42, 3.4, mat, 0, 2.85, 0, { seg: 16, nocast: true });
      bx(mg, 2.5, 0.44, 0.85, mat, 0, 4.75, 0, { edge: true });
      cyl(mg, 0.3, 0.44, M.mannequin, 0, 5.18, 0, { seg: 12 });
      ball(mg, 0.48, M.mannequin, 0, 5.58, 0, 14);
    }
    return { g: g, rot: rot };
  }

  /* ---------------- 静态人台展台（不旋转） ---------------- */
  function mannequin(parent, x, z, mat, s, ry) {
    var mg = group(parent, x, 0.68, z, ry);
    cyl(mg, 1.1, 0.14, M.accent2, 0, 0.07, 0, { seg: 22 });
    cyl(mg, 0.12, 1.5, M.steel, 0, 0.85, 0, { seg: 8 });
    cone(mg, 0.74, 1.42, 3.4, mat, 0, 2.85, 0, { seg: 16, nocast: true });
    bx(mg, 2.5, 0.44, 0.85, mat, 0, 4.75, 0, { edge: true });
    cyl(mg, 0.3, 0.44, M.mannequin, 0, 5.18, 0, { seg: 12 });
    ball(mg, 0.48, M.mannequin, 0, 5.58, 0, 14);
    if (s) mg.scale.setScalar(s);
    return mg;
  }
  function showStand(cx, cz, ry) {
    var g = group(scene, cx, 0, cz, ry);
    bx(g, 10.4, 0.5, 5.4, M.steelDark, 0, 0.25, 0, { edge: true });
    bx(g, 9.6, 0.12, 4.6, M.body, 0, 0.56, 0);
    bx(g, 8.6, 0.1, 3.8, M.accent, 0, 0.63, 0);
    mannequin(g, -3.0, 0.1, M.garmentB, 0.92, 0.24);
    mannequin(g, 0, -0.2, M.garmentA, 1.06, -0.08);
    mannequin(g, 3.0, 0.1, M.garmentB, 0.8, 0.4);
    return g;
  }

  /* ---------------- 洽谈休息区（小型圆桌） ---------------- */
  function lounge(cx, cz) {
    var g = group(scene, cx, 0, cz);
    /* 圆形洽谈桌（直接落地，不铺底台） */
    cyl(g, 1.5, 0.12, M.steelDark, 0, 0.06, 0, { seg: 24 });
    cyl(g, 0.26, 2.1, M.steelDark, 0, 1.1, 0, { seg: 10 });
    cyl(g, 3.35, 0.24, M.body, 0, 2.2, 0, { seg: 32 });
    bx(g, 1.9, 0.06, 1.35, M.paper, -0.8, 2.35, 0.6, { nocast: true, ry: 0.2 });
    bx(g, 1.5, 0.06, 1.05, M.paper, 1.1, 2.35, -0.75, { nocast: true, ry: -0.3 });
    bx(g, 1.5, 1.0, 1.2, M.box, -0.2, 2.82, -0.2, { ry: 0.15 });
    /* 四把洽谈椅围桌摆放 */
    for (var i = 0; i < 4; i++) {
      var a = i * Math.PI / 2;
      var ch = group(g, Math.cos(a) * 5.1, 0, Math.sin(a) * 5.1, -a - Math.PI / 2);
      bx(ch, 1.7, 0.3, 1.7, M.accent, 0, 2.05, 0);
      bx(ch, 1.7, 1.75, 0.26, M.accent, 0, 2.9, -0.78);
      cyl(ch, 0.18, 1.82, M.steelDark, 0, 1.04, 0, { seg: 8 });
      cyl(ch, 0.82, 0.12, M.steelDark, 0, 0.06, 0, { seg: 12 });
    }
    /* 角落里的发货样箱 */
    bx(g, 2.4, 1.5, 2.2, M.box, -5.8, 0.75, -5.4, { ry: 0.2 });
    bx(g, 2.0, 1.25, 1.8, M.box2, -5.7, 2.14, -5.3, { ry: -0.12 });
    return g;
  }

  /* ================= 场景组装 ================= */
  var STATIONS = [];
  var ST = {};
  var pickables = [];
  var MOTION = { hangers: [], needles: [], gantries: [], robots: [], conveyors: [], agvs: [], spins: [] };

  function accentMat() {
    return new THREE.MeshStandardMaterial({ color: ACC_ACCENT, roughness: 0.7, metalness: 0.05 });
  }

  function addStation(cfg) {
    cfg._halted = false;
    cfg._acc = accentMat();
    var d = stationData[cfg.id];
    cfg.todayDone = d ? d.todayDone : undefined;
    cfg.product = d ? d.product : undefined;
    STATIONS.push(cfg);
    ST[cfg.id] = cfg;
    return cfg;
  }
  // 更新各工位展示数据（todayDone / product），供 Vue 层按当前工厂注入
  function setStations(map) {
    stationData = map || {};
    STATIONS.forEach(function (b) {
      var d = stationData[b.id];
      b.todayDone = d ? d.todayDone : undefined;
      b.product = d ? d.product : undefined;
    });
    if (hovered) renderTip(hovered);
  }

  // 更新场景内 DOM 文案（区域标签 / 悬停提示），切换语言时由 Vue 层调用
  function setTexts(next) {
    texts = next || {};
    ZONES.forEach(function (z) {
      var label = texts.zones && texts.zones[z.key];
      if (label) z.el.textContent = label;
    });
    if (hovered) renderTip(hovered);
  }

  function finish(cfg, g, w, h, d, y, ox, oz) {
    cfg._g = g;
    var p = new THREE.Mesh(boxGeo(w, h, d), pickMat);
    p.position.set(ox || 0, (y || 0) + h / 2, oz || 0);
    p.userData.b = cfg;
    g.add(p);
    pickables.push(p);
    return cfg;
  }

  /* ---- 面料仓储区 ---- */
  var fb = addStation({
    id: "FB-01", name: "Fabric Storage", type: "Fabric Warehouse", short: "Fabric",
    x: -61.5, z: 8.5, w: 27, d: 43, popY: 16.5,
    load: 92, oee: 96.1, count: 4, unit: "Racks", line: "Fabric Store 01",
    tact: "—", order: "WO-2601 · Fabric Prep", done: "12,480 / 16,000 m", remain: "6 h 20 m",
    batch: "COT-40S · Navy 0×52", yieldPct: 99.2
  });
  var fbG = fabricRack(-60, 5, fb._acc);
  blob(-61.5, 8.5, 26, 42);
  finish(fb, fbG, 27, 14, 43, 0, -1.5, 3.5);

  /* ---- 两条吊挂缝制线 ---- */
  function buildLine(id, name, z, load, oee, tact, lineLabel) {
    var s = addStation({
      id: id, name: name, type: "Hanging Sewing Line", short: "Sewing",
      x: 0, z: z, w: 58, d: 15, popY: 14.2,
      load: load, oee: oee, count: 12, unit: "Stations", line: lineLabel,
      tact: tact, order: "WO-2601 · Men's Jacket", done: "8,640 / 12,000 pcs", remain: "4 h 12 m",
      batch: "COT-40S · Navy 0×52", yieldPct: 97.6
    });
    var ln = sewingLine(0, z, s._acc);
    s._line = ln;
    ln.hangers.forEach(function (h) { h.st = s; MOTION.hangers.push(h); });
    ln.needles.forEach(function (n) { n.st = s; MOTION.needles.push(n); });
    blob(0, z, 60, 17);
    finish(s, ln.g, 57, 15.6, 14.5, 0);
    return s;
  }
  var stA = buildLine("ST-01", "Sewing Line A", -38, 86, 92.4, "31.8 s / pc", "Hanging Line A");
  var stB = buildLine("ST-02", "Sewing Line B", -20, 84, 91.2, "32.4 s / pc", "Hanging Line B");

  /* ---- 五台智能裁床 ---- */
  var CT_DATA = [
    { id: "CT-01", x: -26, load: 88, oee: 94.6, tact: "30.6 s / pc", robot: true },
    { id: "CT-02", x: -14, load: 84, oee: 93.8, tact: "31.2 s / pc", robot: false },
    { id: "CT-03", x: -2, load: 90, oee: 94.2, tact: "30.9 s / pc", robot: false },
    { id: "CT-04", x: 10, load: 82, oee: 93.1, tact: "31.6 s / pc", robot: false },
    { id: "CT-05", x: 22, load: 86, oee: 94.8, tact: "31.0 s / pc", robot: false }
  ];
  CT_DATA.forEach(function (d, i) {
    var s = addStation({
      id: d.id, name: "Smart Cutter " + (i + 1), type: "Auto Cutting Unit", short: "Cutting",
      x: d.x, z: 12, w: 11, d: 25, popY: 10.5,
      load: d.load, oee: d.oee, count: 1, unit: "Unit", line: "Cutting C" + (i + 1),
      tact: d.tact, order: "WO-2602 · Jacket Panels", done: "620 / 800 plies", remain: "2 h 05 m",
      batch: "COT-40S · Navy 0×52", yieldPct: 98.4
    });
    var c = cutTable(d.x, 12, s._acc, d.robot, i);
    s._cut = c;
    MOTION.gantries.push({ m: c.bridge, st: s, phase: i * 1.3, amp: 7.2, speed: 0.26 });
    if (c.robot) MOTION.robots.push({ r: c.robot, st: s });
    blob(d.x, 12, 12, 26);
    finish(s, c.g, 10.8, 9.2, 25.2, 0);
  });

  /* ---- 后道包装输送线 + 包装隧道 ---- */
  var pk = addStation({
    id: "PK-01", name: "Packing", type: "Packing Conveyor Line", short: "Packing",
    x: 51, z: 36, w: 64, d: 12, popY: 13.5,
    load: 68, oee: 89.6, count: 5, unit: "Stations", line: "Packing P1",
    tact: "34.6 s / pc", order: "WO-2598 · Garment Packing", done: "1,920 / 3,600 pcs", remain: "3 h 30 m",
    batch: "Blend · Navy 0×52", yieldPct: 99.1
  });
  var pkG = group(scene, 51, 0, 36);
  var conv = conveyor(0, 0, 62, pk._acc);
  pkG.add(conv.g);
  conv.g.position.set(0, 0, 0);
  var tun = tunnel(68, 36);
  pkG.add(tun);
  tun.position.set(17, 0, 0);
  MOTION.conveyors.push({ c: conv, st: pk, t: 0 });
  blob(51, 36, 66, 13);
  finish(pk, pkG, 63, 13, 12, 0);

  /* ---- 成品缓存货架 ---- */
  var fg = addStation({
    id: "FG-01", name: "Finished Buffer", type: "Finished Goods Store", short: "Finished",
    x: 55, z: -23, w: 37, d: 24, popY: 15.5,
    load: 74, oee: 94.0, count: 3, unit: "Aisles", line: "FG Store F1",
    tact: "—", order: "WO-2597 · Finished Inbound", done: "1,146 / 1,800 pcs", remain: "5 h 10 m",
    batch: "Blend · Navy 0×52", yieldPct: 99.4
  });
  var fgG = finishedRack(50, -24, fg._acc);
  blob(55, -23, 36, 23);
  finish(fg, fgG, 37, 13.5, 24, 0, 5, 1);

  /* ---- 中控室 + 机柜 ---- */
  var cr = addStation({
    id: "CR-01", name: "Control Room", type: "Workshop Control Center", short: "Control",
    x: -66, z: -40, w: 20, d: 12, popY: 10,
    load: 42, oee: 99.1, count: 4, unit: "Seats", line: "MES Control",
    tact: "—", order: "All Lines · Schedule Monitor", done: "12 / 12 lines", remain: "—",
    batch: "MES · Realtime Data", yieldPct: 99.9
  });
  var crG = controlDesk(-66, -40, cr._acc);
  controlDesk(-66, -28, cr._acc);
  cabinets(-49, -38);
  finish(cr, crG, 19, 10, 11.5, 0);

  /* ---- 装卸月台 ---- */
  var ld = addStation({
    id: "LD-01", name: "Loading Dock", type: "Finished Goods Shipping", short: "Shipping",
    x: -11, z: 40, w: 60, d: 15, popY: 13,
    load: 56, oee: 97.4, count: 2, unit: "Docks", line: "Shipping D1",
    tact: "—", order: "WO-2596 · Shipping Plan", done: "6 / 9 trucks", remain: "3 h 00 m",
    batch: "Scan Box · Vehicle Sync", yieldPct: 99.6
  });
  var ldG = group(scene, -11, 0, 40);
  var t1 = truck(-27, 40);
  ldG.add(t1);
  t1.position.set(-16, 0, 0);
  var t2 = truck(7, 36);
  ldG.add(t2);
  t2.position.set(18, 0, -4);
  blob(-27, 40, 30, 12);
  blob(7, 36, 30, 12);
  finish(ld, ldG, 60, 15, 12.5, 0);

  /* ---- 装饰元素：转台、AGV ---- */
  var tt = turntable(70.5, 13);
  MOTION.spins.push({ m: tt.rot, speed: 0.16 });
  showStand(64.5, 3, -0.16);
  lounge(53.5, 8.5);

  var AGV_DEFS = [
    { curve: laneMain, t: 0.08, speed: 0.019, closed: true },
    { curve: laneMain, t: 0.55, speed: 0.015, closed: true },
    { curve: LANES[1].curve, t: 0.2, speed: 0.055, closed: false }
  ];
  AGV_DEFS.forEach(function (a) {
    var g = agv(0, 0);
    MOTION.agvs.push({ g: g, curve: a.curve, t: a.t, speed: a.speed, closed: a.closed, dir: 1 });
  });

  /* ================= 相机 ================= */
  // 初始取景：整体偏左上方，避开右侧状态列与底部卡片，使场景约占页面主体区域
  var HOME_VIEW = { theta: 0.181, phi: 0.74, base: 248, min: 205, max: 372, aspectRef: 1.34, tx: 16.31, ty: -2.52, tz: 7.85 };
  // 全屏取景：镜头注视点回到场景中心，并略微推近放大
  var FULL_VIEW = { theta: 0.181, phi: 0.74, base: 205, min: 185, max: 372, aspectRef: 1.5, tx: 0, ty: 0, tz: 0 };
  var cam = { theta: 0.181, phi: 0.74, r: 248, tx: 16.31, ty: -2.52, tz: 7.85 };
  var dst = { theta: 0.181, phi: 0.74, r: 248, tx: 16.31, ty: -2.52, tz: 7.85 };
  var HOME = { theta: 0.181, phi: 0.74, r: 248, tx: 16.31, ty: -2.52, tz: 7.85 };
  var fullView = false;
  function activeView() { return fullView ? FULL_VIEW : HOME_VIEW; }
  var auto = false;
  var dragging = false, btn = 0, lx = 0, ly = 0, moved = 0, idle = 0;
  var el = renderer.domElement;

  // 最大放大倍率限制：最近观察距离（参考最大放大效果截图）
  var MIN_CAM_R = 128;
  function clampDst() {
    dst.phi = Math.max(0.24, Math.min(1.18, dst.phi));
    dst.r = Math.max(MIN_CAM_R, Math.min(420, dst.r));
    dst.tx = Math.max(-72, Math.min(72, dst.tx));
    dst.tz = Math.max(-44, Math.min(44, dst.tz));
  }

  el.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  el.addEventListener("pointerdown", function (e) {
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    dragging = true; btn = e.button; lx = e.clientX; ly = e.clientY; moved = 0;
    if (auto) setAuto(false);
  });
  el.addEventListener("pointermove", function (e) {
    if (dragging) {
      var dx = e.clientX - lx, dy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (btn === 2 || e.shiftKey) {
        var k = dst.r * 0.0016;
        dst.tx -= (Math.cos(dst.theta) * dx - Math.sin(dst.theta) * -dy) * k;
        dst.tz -= (Math.sin(dst.theta) * -dx - Math.cos(dst.theta) * -dy) * k;
        clampDst();
      } else {
        dst.theta -= dx * 0.006;
        dst.phi += dy * 0.0045;
        clampDst();
      }
      idle = 0;
    } else {
      hoverAt(e.clientX, e.clientY);
    }
  });
  el.addEventListener("pointerup", function (e) {
    dragging = false;
    if (moved < 6 && btn === 0) pickAt(e.clientX, e.clientY);
  });
  el.addEventListener("pointerleave", function () {
    tip.classList.remove("on");
    if (hovered) { var h = hovered; hovered = null; paintAcc(h); }
  });
  el.addEventListener("wheel", function (e) {
    e.preventDefault();
    dst.r *= Math.exp(e.deltaY * 0.0012);
    userZoomed = true;
    clampDst();
    idle = 0;
  }, { passive: false });

  /* ================= 拾取交互 ================= */
  var ray = new THREE.Raycaster();
  var mouse = new THREE.Vector2();
  var hovered = null;
  var selected = null;

  function paintAcc(b) {
    var c = b._halted ? ACC_HALT : (b === selected ? ACC_SEL : (b === hovered ? ACC_HOVER : ACC_ACCENT));
    b._acc.color.setHex(c);
  }

  function toNdc(x, y) {
    var r = el.getBoundingClientRect();
    mouse.x = ((x - r.left) / r.width) * 2 - 1;
    mouse.y = -((y - r.top) / r.height) * 2 + 1;
    return r;
  }
  function appendTipRow(text, strong) {
    var row = document.createElement("div");
    row.className = "workshop-tip-row" + (strong ? " is-strong" : "");
    row.textContent = text;
    tip.appendChild(row);
  }
  // 提示行前缀与值拼接：前缀以冒号结尾（中英文）时不再额外加空格
  function tipRowText(label, value) {
    var text = label === undefined || label === null ? "" : String(label);
    var sep = /[:：]\s*$/.test(text) ? "" : " ";
    return text + sep + value;
  }
  function renderTip(b) {
    var tipTexts = texts.tip || {};
    tip.textContent = "";
    var head = document.createElement("div");
    head.className = "workshop-tip-head";
    var idEl = document.createElement("span");
    idEl.className = "workshop-tip-id";
    idEl.textContent = b.id;
    var nameEl = document.createElement("span");
    nameEl.className = "workshop-tip-name";
    nameEl.textContent = (texts.stations && texts.stations[b.id]) || b.name;
    var statusEl = document.createElement("span");
    statusEl.className = "workshop-tip-status";
    statusEl.textContent = b._halted ? (tipTexts.halted || "Halted") : (tipTexts.running || "Running");
    head.appendChild(idEl);
    head.appendChild(nameEl);
    head.appendChild(statusEl);
    tip.appendChild(head);
    appendTipRow(tipRowText(tipTexts.todayOutput || "Today's Output:", b.todayDone === undefined ? "-" : b.todayDone));
    appendTipRow(tipRowText(tipTexts.currentProduct || "Current Product:", b.product === undefined ? "-" : b.product), true);
  }
  function hoverAt(x, y) {
    var r = toNdc(x, y);
    ray.setFromCamera(mouse, camera);
    var hit = ray.intersectObjects(pickables, false)[0];
    var b = hit ? hit.object.userData.b : null;
    if (b === hovered) {
      if (b) { tip.style.left = (x - r.left) + "px"; tip.style.top = (y - r.top) + "px"; }
      return;
    }
    if (hovered) { var prev = hovered; hovered = null; paintAcc(prev); }
    if (b) {
      hovered = b;
      paintAcc(b);
      renderTip(b);
      tip.style.left = (x - r.left) + "px";
      tip.style.top = (y - r.top) + "px";
      tip.classList.add("on");
      el.style.cursor = "pointer";
    } else {
      tip.classList.remove("on");
      el.style.cursor = "grab";
    }
  }
  function pickAt(x, y) {
    toNdc(x, y);
    ray.setFromCamera(mouse, camera);
    var hit = ray.intersectObjects(pickables, false)[0];
    if (hit) select(hit.object.userData.b, true);
  }

  /* 供 Vue 层绑定的工位数据（纯数据，不含 three 对象） */
  function stationInfo(b) {
    if (!b) return null;
    return {
      id: b.id, name: b.name, type: b.type, short: b.short,
      load: b.load, oee: b.oee, count: b.count, unit: b.unit, line: b.line,
      tact: b.tact, order: b.order, done: b.done, remain: b.remain,
      batch: b.batch, yieldPct: b.yieldPct, todayDone: b.todayDone, product: b.product,
      halted: !!b._halted
    };
  }

  function select(b, focus) {
    if (selected && selected !== b) { var prev = selected; selected = null; paintAcc(prev); }
    selected = b;
    paintAcc(b);
    ring.visible = true;
    ring.position.set(b.x, 0.18, b.z);
    var rad = Math.min(Math.max(b.w, b.d) * 0.54, 24);
    ring.scale.set(rad, rad, 1);
    halo.position.set(b.x, 0.14, b.z);
    var hs = Math.min(Math.max(b.w, b.d) * 1.75, 36);
    halo.scale.set(hs, hs, 1);
    if (focus) flyTo(b);
    idle = 0;
    if (onSelect) onSelect(stationInfo(b));
  }

  function clearSelection() {
    if (selected) { var prev = selected; selected = null; paintAcc(prev); }
    ring.visible = false;
    halo.material.opacity = 0;
    if (hovered) { var h = hovered; hovered = null; paintAcc(h); }
    if (onSelect) onSelect(null);
  }

  /* ================= 窗口尺寸自适应 ================= */
  var userZoomed = false;
  function fitDistance() {
    var r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var aspect = r.width / r.height;
    var v = activeView();
    HOME.r = Math.max(v.min, Math.min(v.max, v.base * Math.max(1, v.aspectRef / aspect)));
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
  window.addEventListener("resize", resize);
  resize();

  cam.r = HOME.r * 1.16;
  cam.theta = HOME.theta - 0.28;
  cam.phi = 0.56;
  dst.r = HOME.r;

  /* ================= 控制 API ================= */
  var AUTO_LIST = STATIONS.slice();
  var autoIdx = 0, autoSelT = 0;
  function autoNext() {
    autoIdx = (autoIdx + 1) % AUTO_LIST.length;
    select(AUTO_LIST[autoIdx]);
  }
  function setAuto(v) {
    auto = !!v;
    autoSelT = 0;
    if (auto) autoIdx = Math.max(0, AUTO_LIST.indexOf(selected));
    return auto;
  }
  function toggleAuto() {
    return setAuto(!auto);
  }
  function resetView() {
    userZoomed = false;
    dst.theta = HOME.theta; dst.phi = HOME.phi; dst.r = HOME.r;
    dst.tx = HOME.tx; dst.ty = HOME.ty; dst.tz = HOME.tz;
  }
  // 切换全屏取景：注视点 / 距离切到对应 HOME，并平滑过渡
  function applyView() {
    var v = activeView();
    HOME.theta = v.theta; HOME.phi = v.phi;
    HOME.tx = v.tx; HOME.ty = v.ty; HOME.tz = v.tz;
    fitDistance();
    userZoomed = false;
    dst.theta = v.theta; dst.phi = v.phi;
    dst.tx = v.tx; dst.ty = v.ty; dst.tz = v.tz;
    dst.r = HOME.r;
  }
  function setFullscreen(on) {
    on = !!on;
    if (on === fullView) return;
    fullView = on;
    applyView();
  }
  function zoomBy(factor) {
    userZoomed = true;
    dst.r = Math.max(MIN_CAM_R, Math.min(420, dst.r * factor));
    clampDst();
  }
  function selectStation(id, focus) {
    var b = ST[id];
    if (!b) return null;
    select(b, focus !== false);
    return stationInfo(b);
  }
  function setHalted(id, halted) {
    var b = ST[id];
    if (!b) return false;
    b._halted = halted === undefined ? !b._halted : !!halted;
    paintAcc(b);
    if (onHalted) onHalted(stationInfo(b), b._halted);
    return b._halted;
  }
  // 点击工位时镜头平移幅度系数：0 = 完全不偏移，1 = 完整偏移到工位中心（原行为）
  var FOCUS_PAN = 0.45;
  function flyTo(b) {
    var maxd = Math.max(b.w || 10, b.d || 10);
    // 只按比例向工位中心偏移，避免镜头大幅横移导致画面跳动过大
    dst.tx = HOME.tx + (b.x - HOME.tx) * FOCUS_PAN;
    dst.tz = HOME.tz + (b.z - HOME.tz) * FOCUS_PAN;
    dst.ty = HOME.ty + (Math.min(5, maxd * 0.1) - HOME.ty) * FOCUS_PAN;
    dst.phi = 0.6;
    // 聚焦取景留出更多周边环境，避免镜头贴得过近
    dst.r = Math.max(260, maxd * 1.6 + 80);
    userZoomed = true;
    setAuto(false);
    clampDst();
  }

  /* ================= 渲染循环 ================= */
  var clock = new THREE.Clock();
  var projV = new THREE.Vector3();
  var tmpTan = new THREE.Vector3();

  function frame() {
    var dt = Math.min(clock.getDelta(), 0.05);
    var now = performance.now() / 1000;
    idle += dt;

    if (auto && !dragging) {
      dst.theta += dt * 0.065;
      autoSelT += dt;
      if (autoSelT >= 4.6) { autoSelT = 0; autoNext(); }
    }

    var k = Math.min(1, dt * (idle < 1.4 ? 3.2 : 7));
    cam.theta += (dst.theta - cam.theta) * k;
    cam.phi += (dst.phi - cam.phi) * k;
    cam.r += (dst.r - cam.r) * k;
    cam.tx += (dst.tx - cam.tx) * k;
    cam.ty += (dst.ty - cam.ty) * k;
    cam.tz += (dst.tz - cam.tz) * k;

    var cp = Math.cos(cam.phi);
    camera.position.set(
      cam.tx + cam.r * cp * Math.sin(cam.theta),
      cam.ty + cam.r * Math.sin(cam.phi),
      cam.tz + cam.r * cp * Math.cos(cam.theta)
    );
    camera.lookAt(cam.tx, cam.ty, cam.tz);

    /* 吊挂衣架沿轨道循环移动 */
    for (var i = 0; i < MOTION.hangers.length; i++) {
      var h = MOTION.hangers[i];
      if (!h.st._halted) h.t = (h.t + dt * h.speed) % 1;
      var hp = h.st._line.railCurve.getPointAt(h.t);
      h.g.position.set(hp.x, hp.y, hp.z);
    }

    /* 缝纫机针头 */
    for (var n = 0; n < MOTION.needles.length; n++) {
      var nd = MOTION.needles[n];
      nd.m.position.y = nd.st._halted ? nd.y0 : nd.y0 + Math.sin(now * 7 + nd.phase) * 0.13;
    }

    /* 裁剪龙门架 */
    for (var gI = 0; gI < MOTION.gantries.length; gI++) {
      var g = MOTION.gantries[gI];
      g.m.position.z = g.st._halted ? g.m.position.z : Math.sin(now * g.speed + g.phase) * g.amp;
    }

    /* 机械臂 */
    for (var rI = 0; rI < MOTION.robots.length; rI++) {
      var rb = MOTION.robots[rI];
      if (rb.st._halted) continue;
      rb.r.base.rotation.y = Math.sin(now * 0.45) * 0.7;
      rb.r.armB.rotation.x = 0.82 + Math.sin(now * 0.95) * 0.22;
    }

    /* 输送带链板 + 纸箱 */
    for (var cI = 0; cI < MOTION.conveyors.length; cI++) {
      var cvm = MOTION.conveyors[cI], cv = cvm.c, cst = cvm.st;
      if (!cst._halted) {
        cv.tex.offset.x += dt * 0.42;
        cvm.t = ((cvm.t - dt * cv.speed / cv.len) % 1 + 1) % 1;
        for (var bi = 0; bi < cv.boxes.length; bi++) {
          var box = cv.boxes[bi];
          box.g.position.x = -cv.len / 2 + ((box.off + cvm.t) % 1) * cv.len;
        }
      }
    }

    /* AGV 沿虚线通道行驶 */
    for (var aI = 0; aI < MOTION.agvs.length; aI++) {
      var a = MOTION.agvs[aI];
      if (a.closed) {
        a.t = (a.t + dt * a.speed) % 1;
      } else {
        a.t += dt * a.speed * a.dir;
        if (a.t > 1) { a.t = 1; a.dir = -1; }
        else if (a.t < 0) { a.t = 0; a.dir = 1; }
      }
      var ap = a.curve.getPointAt(a.t);
      a.curve.getTangentAt(a.t, tmpTan);
      a.g.position.set(ap.x, 0.02, ap.z);
      a.g.rotation.y = Math.atan2(tmpTan.x * a.dir, tmpTan.z * a.dir);
    }

    /* 转台旋转 */
    for (var sI = 0; sI < MOTION.spins.length; sI++) MOTION.spins[sI].m.rotation.y += dt * MOTION.spins[sI].speed;

    if (ring.visible && selected) {
      var pulse = 1 + Math.sin(now * 2.2) * 0.03;
      var base = Math.min(Math.max(selected.w, selected.d) * 0.54, 24);
      ring.scale.x = ring.scale.y = base * pulse;
      ring.material.opacity = 0.34 + Math.sin(now * 2.2) * 0.1;
      halo.material.opacity = 0.26 + Math.sin(now * 1.4) * 0.04;
    }

    if (sunGlow.userData.base) sunGlow.material.opacity = sunGlow.userData.base * (0.9 + Math.sin(now * 0.24) * 0.1);

    /* 区域标签投影 */
    var hr = host.getBoundingClientRect();
    for (var zi = 0; zi < ZONES.length; zi++) {
      var z = ZONES[zi];
      projV.copy(z.v).project(camera);
      z.el.style.opacity = projV.z < 1 ? "0.85" : "0";
      z.el.style.left = ((projV.x * 0.5 + 0.5) * hr.width).toFixed(0) + "px";
      z.el.style.top = ((-projV.y * 0.5 + 0.5) * hr.height).toFixed(0) + "px";
    }

    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame);

  /* 初始选中缝制 A 线（只亮高亮环，外部面板由 Vue 层按 onSelect 渲染） */
  select(ST["ST-01"]);

  /* ---------------- 销毁释放资源 ---------------- */
  var disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    renderer.setAnimationLoop(null);
    if (ro) ro.disconnect();
    window.removeEventListener("resize", resize);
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
    Object.keys(geoCache).forEach(function (key) { geoCache[key].dispose(); });
    try { renderer.forceContextLoss(); } catch (err) {}
    renderer.dispose();
    if (el.parentNode) el.parentNode.removeChild(el);
    if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
  }

  return {
    dispose: dispose,
    resetView: resetView,
    zoomBy: zoomBy,
    toggleAuto: toggleAuto,
    setAuto: setAuto,
    selectStation: selectStation,
    clearSelection: clearSelection,
    setFullscreen: setFullscreen,
    setStations: setStations,
    setTexts: setTexts,
    setHalted: setHalted,
    getStations: function () { return STATIONS.map(stationInfo); }
  };
}
