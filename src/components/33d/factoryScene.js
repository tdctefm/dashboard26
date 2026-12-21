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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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
    trim: new THREE.MeshStandardMaterial({ color: 0xfbfaf4, roughness: 0.85 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xa3bccb, roughness: 0.3, metalness: 0.1 }),
    frame: new THREE.MeshStandardMaterial({ color: 0xb8b4a6, roughness: 0.6 }),
    mark: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }),
    roadMark: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }),
    glassDark: new THREE.MeshStandardMaterial({ color: 0x5b6e78, roughness: 0.32, metalness: 0.25 }),
    apron: new THREE.MeshStandardMaterial({ color: 0xaba697, roughness: 0.92 }),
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
  var SITE = [[-104, -50], [-96, -58], [-16, -62], [52, -58], [92, -48], [106, -26], [112, 4], [106, 36], [92, 56], [56, 66], [0, 66], [-48, 64], [-82, 54], [-100, 34], [-108, 0]];
  var PLATE = 3;

  function shapeFrom(pts) {
    var s = new THREE.Shape();
    pts.forEach(function (p, i) { i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1]); });
    s.closePath();
    return s;
  }
  function pathFrom(pts) {
    var p = new THREE.Path();
    pts.forEach(function (q, i) { i ? p.lineTo(q[0], -q[1]) : p.moveTo(q[0], -q[1]); });
    p.closePath();
    return p;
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
  function flat(geo, mat, y) {
    var m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    m.receiveShadow = true;
    scene.add(m);
    return m;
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

  // ring road inside the site boundary
  var ringShape = shapeFrom(shrink(SITE, 5));
  ringShape.holes.push(pathFrom(shrink(SITE, 13)));
  flat(new THREE.ShapeGeometry(ringShape), MAT.road, PLATE + 0.02);

  // internal roads (main grid traced from the aerial)
  var ROADS = [];
  function road(x, z, w, d, rot) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), MAT.road);
    m.position.set(x, PLATE - 0.1, z);
    if (rot) m.rotation.y = rot;
    m.receiveShadow = true;
    scene.add(m);
    ROADS.push({ x: x, z: z, w: w, d: d });
  }
  road(-34, 0, 9, 118);     // west arterial
  road(28, 0, 9, 118);      // centre-east arterial
  road(88, 4, 6, 108);      // east boundary road
  road(-8, -32, 208, 6);    // north access road
  road(-12, -14, 192, 8);   // central road
  road(-6, 14, 196, 8);     // south central road
  road(0, 54, 192, 7);      // south boundary road
  road(66, 28, 46, 4);      // garden north road
  road(47, 41, 4, 26);      // garden west link
  road(-70, 36, 48, 8);     // southwest truck lane

  // surface patches
  function patch(x, z, w, d, mat) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, PLATE + 0.015, z);
    m.receiveShadow = true;
    scene.add(m);
  }
  patch(-72, -40, 56, 24, MAT.grass);    // northwest cluster lawn
  patch(-84, -10, 46, 34, MAT.grass);    // west machining lawn
  patch(8, -8, 52, 26, MAT.grass);       // centre lawn
  patch(62, -36, 50, 26, MAT.grass);     // northeast lawn
  patch(66, 44, 52, 34, MAT.grass);      // southeast garden surround
  patch(-46, 44, 48, 20, MAT.grass);     // southwest verge
  patch(30, -48, 28, 16, MAT.grass);     // north verge
  patch(-98, 8, 18, 26, MAT.grass);      // west edge lawn
  patch(-6, -43, 62, 22, MAT.yard);      // north dirt field
  patch(40, -50, 34, 12, MAT.yard);      // northeast verge
  patch(-60, -14, 16, 12, MAT.yard);     // west service lot
  patch(41, -4, 22, 18, MAT.yard);       // centre-east dirt lot
  patch(82, -42, 22, 20, MAT.grass);     // northeast clearing
  patch(80, -12, 16, 16, MAT.grass);     // northeast woods base
  patch(-71, 38, 52, 14, MAT.apron);     // southwest truck apron
  patch(-4, 22, 46, 14, MAT.apron);      // central apron
  patch(89, 21, 14, 12, MAT.apron);      // southeast parking
  patch(66, 41, 36, 26, MAT.grass);      // garden base
  patch(-88, -33, 42, 8, MAT.road);      // west apron

  // formal garden: cross axes, circular plaza, four swirl beds
  var GX = 66, GZ = 41;
  (function () {
    var axis = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 25), MAT.road);
    axis.rotation.x = -Math.PI / 2;
    axis.position.set(GX, PLATE + 0.06, GZ);
    scene.add(axis);
    var cross = new THREE.Mesh(new THREE.PlaneGeometry(34, 2.6), MAT.road);
    cross.rotation.x = -Math.PI / 2;
    cross.position.set(GX, PLATE + 0.065, GZ);
    scene.add(cross);
    var plaza = new THREE.Mesh(new THREE.CircleGeometry(5.4, 40), MAT.road);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(GX, PLATE + 0.07, GZ);
    scene.add(plaza);
    var pondG = new THREE.Mesh(new THREE.CircleGeometry(2.0, 32), MAT.water);
    pondG.rotation.x = -Math.PI / 2;
    pondG.position.set(GX, PLATE + 0.085, GZ);
    scene.add(pondG);
    [[-8.6, -6.2, 0.6, 2.5], [-8.6, 6.2, -0.5, 2.3], [8.6, -6.2, 2.3, 2.3], [8.6, 6.2, 3.1, 2.5]].forEach(function (q) {
      var a = new THREE.Mesh(new THREE.RingGeometry(q[3], q[3] + 2.2, 34, 1, q[2], Math.PI * 1.6), MAT.road);
      a.rotation.x = -Math.PI / 2;
      a.position.set(GX + q[0], PLATE + 0.075, GZ + q[1]);
      scene.add(a);
    });
    var rim = new THREE.Mesh(new THREE.RingGeometry(17.4, 18.6, 4, 1), MAT.yard);
    rim.rotation.x = -Math.PI / 2;
    rim.rotation.z = Math.PI / 4;
    rim.position.set(GX, PLATE + 0.05, GZ);
    scene.add(rim);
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
    [-80, -30, 20, 70].forEach(function (px) { pylon(px, -58); });
  })();

  /* ---------------- façade / roof detail ---------------- */
  function bandPlane(wm, hm, reps) {
    var geo = new THREE.PlaneGeometry(wm, hm);
    var uv = geo.attributes.uv;
    for (var i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * reps);
    uv.needsUpdate = true;
    return new THREE.Mesh(geo, MAT.glassBand);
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

    if (cfg.lines > 0 || /^(C|R|O|B|E)/.test(cfg.id)) {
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

    if (cfg.roof === "flat") {
      var ph = 0.5, pt = 0.32, py = h + ph / 2;
      [[0, d / 2 + 0.03, w + 0.7, pt], [0, -d / 2 - 0.03, w + 0.7, pt]].forEach(function (q) {
        var p = new THREE.Mesh(new THREE.BoxGeometry(q[2], ph, q[3]), MAT.trim);
        p.position.set(q[0], py, q[1]);
        p.castShadow = true;
        g.add(p);
      });
      [[w / 2 + 0.03, 0, pt, d + 0.7], [-w / 2 - 0.03, 0, pt, d + 0.7]].forEach(function (q) {
        var p = new THREE.Mesh(new THREE.BoxGeometry(q[2], ph, q[3]), MAT.trim);
        p.position.set(q[0], py, q[1]);
        p.castShadow = true;
        g.add(p);
      });
      if (w >= 9) {
        var sky = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * 0.46, 11), Math.min(d * 0.2, 2.6)), MAT.glassBand);
        sky.rotation.x = -Math.PI / 2;
        sky.position.set(-w * 0.14, h + 0.54, d * 0.12);
        g.add(sky);
      }
      var ac = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 1.7), MAT.metal);
      ac.position.set(w * 0.28, h + 0.66, -d * 0.16);
      ac.castShadow = true;
      g.add(ac);
      if (w >= 12) {
        var ac2 = ac.clone();
        ac2.position.set(w * 0.28 - 3.1, h + 0.6, -d * 0.16 + 2.6);
        g.add(ac2);
      }
      var vent = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1.0, 10), MAT.metal);
      vent.position.set(w * 0.1, h + 0.72, -d * 0.3);
      g.add(vent);
    } else if (cfg.roof === "ribs") {
      var ra = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.8, 2.2), MAT.metal);
      ra.position.set(w * 0.24, h + 0.72, d * 0.14);
      ra.castShadow = true;
      g.add(ra);
      var rv = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.2, 10), MAT.metal);
      rv.position.set(-w * 0.28, h + 0.8, -d * 0.1);
      g.add(rv);
    } else if (cfg.roof === "gable" && Math.max(w, d) > 10) {
      var span = Math.min(w, d);
      var rh = Math.min(span * 0.26, h * 0.5);
      var ch = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.5, 0.86), MAT.metal);
      if (w > d) ch.position.set(w * 0.24, h + rh + 0.45, 0);
      else ch.position.set(0, h + rh + 0.45, d * 0.24);
      ch.castShadow = true;
      g.add(ch);
    }

    if (cfg.saw) {
      var mv = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 1.2), MAT.metal);
      mv.position.set(w * 0.3, h + 3.1, d * 0.34);
      mv.castShadow = true;
      g.add(mv);
      var mv2 = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 2.4, 10), MAT.metal);
      mv2.position.set(-w * 0.36, h + 3.7, -d * 0.3);
      g.add(mv2);
    }
  }

  /* ---------------- buildings ---------------- */
  var buildings = [];

  function gableGeo(span, depth, h) {
    var s = new THREE.Shape();
    s.moveTo(-span / 2, 0); s.lineTo(span / 2, 0); s.lineTo(0, h); s.closePath();
    var g = new THREE.ExtrudeGeometry(s, { depth: depth, bevelEnabled: false });
    g.translate(0, 0, -depth / 2);
    return g;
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

  function addBuilding(cfg) {
    contactShadow(cfg.w, cfg.d, cfg.x, cfg.z, cfg.rot || 0);
    var g = new THREE.Group();
    var tone = cfg.tone || 0xf1f0eb;
    var mat = new THREE.MeshStandardMaterial({ color: tone, roughness: 0.92, metalness: 0 });
    var body = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d), mat);
    body.position.y = cfg.h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    var edges = new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry), MAT.line);
    edges.position.copy(body.position);
    g.add(edges);

    if (cfg.trim) {
      var fascia = new THREE.Mesh(new THREE.BoxGeometry(cfg.w + 0.5, 0.9, cfg.d + 0.5), MAT.trim);
      fascia.position.y = cfg.h - 0.3;
      fascia.castShadow = true;
      g.add(fascia);
    }

    if (cfg.roof === "gable") {
      var span = Math.min(cfg.w, cfg.d);
      var rh = Math.min(span * 0.26, cfg.h * 0.5);
      var long = Math.max(cfg.w, cfg.d);
      var rg = gableGeo(span, long, rh);
      var rm = new THREE.Mesh(rg, cfg.blue ? MAT.roofBlue : MAT.roof);
      if (cfg.w > cfg.d) rm.rotation.y = Math.PI / 2;
      rm.position.y = cfg.h;
      rm.castShadow = true;
      rm.receiveShadow = true;
      g.add(rm);
      var re = new THREE.LineSegments(new THREE.EdgesGeometry(rg), MAT.line);
      re.rotation.copy(rm.rotation);
      re.position.y = cfg.h;
      g.add(re);
    } else if (cfg.roof === "saw") {
      var n = cfg.saw || 6;
      var rh2 = Math.min(2.6, cfg.h * 0.24);
      var unit = (cfg.w * 0.97) / n;
      for (var si = 0; si < n; si++) {
        var sh = new THREE.Shape();
        sh.moveTo(-unit / 2, 0); sh.lineTo(unit / 2, 0); sh.lineTo(unit / 2, rh2); sh.closePath();
        var sg = new THREE.ExtrudeGeometry(sh, { depth: cfg.d * 0.95, bevelEnabled: false });
        sg.translate(0, 0, -cfg.d * 0.475);
        var sm = new THREE.Mesh(sg, MAT.rib);
        sm.position.set(-cfg.w * 0.485 + unit * (si + 0.5), cfg.h, 0);
        sm.castShadow = true;
        sm.receiveShadow = true;
        g.add(sm);
      }
      var slab = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.99, 1.1, cfg.d * 0.97), MAT.roof);
      slab.position.y = cfg.h - 0.55;
      slab.castShadow = true;
      g.add(slab);
    } else if (cfg.ribs) {
      var nr = Math.max(3, Math.round(cfg.w / 3.6));
      for (var i = 0; i < nr; i++) {
        var rib = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, cfg.d * 0.94), MAT.rib);
        rib.position.set(-cfg.w / 2 + 1.8 + i * ((cfg.w - 3.6) / (nr - 1)), cfg.h + 0.2, 0);
        rib.castShadow = true;
        g.add(rib);
      }
    } else {
      var cap = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.86, 0.5, cfg.d * 0.86), MAT.roof);
      cap.position.y = cfg.h + 0.25;
      cap.castShadow = true;
      g.add(cap);
    }

    if (cfg.docks) {
      for (var k = 0; k < cfg.docks; k++) {
        var dock = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.6, 1.4), MAT.roof);
        dock.position.set(-cfg.w / 2 + 4 + k * 4.4, 0.8, cfg.d / 2 + 0.7);
        dock.castShadow = true;
        g.add(dock);
      }
    }

    facadeDetails(g, cfg, buildings.length);

    g.traverse(function (o) { if (o.isMesh) o.userData.buildingId = cfg.id; });

    if (cfg.rot) g.rotation.y = cfg.rot;
    g.position.set(cfg.x, PLATE, cfg.z);
    scene.add(g);

    cfg._mat = mat;
    cfg._tone = tone;
    buildings.push(cfg);
  }

  /* Layout traced from the aerial: NW fabric & cutting cluster, west sewing band,
     centre sewing/finishing, NE automated cutting, south giant garment hall, SE garden + offices. */
  var LAYOUT = [
    // ---- 西北：面料 / 裁剪簇 ----
    { x: -96, z: -42, w: 7, d: 26, h: 7.4, roof: "ribs", id: "W-11", name: "面料仓 A", type: "卷布立库", area: "7,800 m²", load: 62, oee: 88.1, lines: 0 },
    { x: -85, z: -40, w: 9, d: 30, h: 7.8, roof: "ribs", id: "W-12", name: "面料仓 B", type: "卷布立库", area: "9,600 m²", load: 58, oee: 90.3, lines: 0 },
    { x: -73, z: -44, w: 7, d: 24, h: 7.2, roof: "ribs", id: "W-13", name: "裁剪一车间", type: "自动裁剪", area: "6,400 m²", load: 71, oee: 91.2, lines: 4 },
    { x: -42, z: -46, w: 5.5, d: 20, h: 6.2, roof: "ribs", id: "W-14", name: "纸样库", type: "纸样 / 样板", area: "4,200 m²", load: 37, oee: 84.0, lines: 0 },
    { x: -57, z: -50, w: 24, d: 5.5, h: 5.0, roof: "gable", blue: true, id: "S-01", name: "辅料库", type: "辅料仓储", area: "4,600 m²", load: 41, oee: 86.5, lines: 0 },
    { x: -57, z: -42.5, w: 22, d: 5.5, h: 5.0, roof: "gable", blue: true, id: "S-02", name: "验布车间", type: "验布 / 测试", area: "4,100 m²", load: 22, oee: 88.0, lines: 0 },
    { x: -54, z: -33, w: 26, d: 7, h: 6.4, roof: "ribs", id: "Y-05", name: "面料二库", type: "面料仓储", area: "6,900 m²", load: 49, oee: 87.6, lines: 0 },

    // ---- 西侧缝制带 ----
    { x: -85, z: -27.5, w: 32, d: 7, h: 7.0, roof: "flat", id: "W-21", name: "缝制一车间", type: "车缝流水线", area: "10,400 m²", load: 78, oee: 92.4, lines: 8 },
    { x: -85, z: -20.5, w: 30, d: 7, h: 6.8, roof: "flat", id: "W-22", name: "缝制二车间", type: "车缝流水线", area: "9,600 m²", load: 74, oee: 90.8, lines: 8 },
    { x: -85, z: -7.5, w: 34, d: 8, h: 7.4, roof: "flat", blue: true, id: "W-23", name: "缝制三车间", type: "车缝流水线", area: "11,800 m²", load: 69, oee: 89.6, lines: 6 },
    { x: -60, z: -8, w: 11, d: 11, h: 8.0, roof: "gable", id: "W-25", name: "整烫中心", type: "整烫 / 定型", area: "5,600 m²", load: 83, oee: 87.2, lines: 5 },
    { x: -53, z: 5, w: 12, d: 9, h: 7.0, roof: "ribs", id: "W-26", name: "水洗车间", type: "洗水 / 后整", area: "4,900 m²", load: 76, oee: 88.9, lines: 4 },
    { x: -76, z: 26, w: 40, d: 12, h: 8.4, roof: "ribs", rot: -0.05, id: "Y-04", name: "成品仓 A", type: "成衣仓储", area: "18,400 m²", load: 46, oee: 93.1, lines: 0 },

    // ---- 中央：缝制 / 后整 ----
    { x: -20, z: -4, w: 14, d: 10, h: 8.2, roof: "gable", blue: true, trim: true, id: "C-01", name: "中央缝制车间", type: "吊挂流水线", area: "8,600 m²", load: 81, oee: 91.6, lines: 10 },
    { x: -36, z: -6, w: 12, d: 7, h: 6.0, roof: "flat", id: "C-07", name: "锁钉车间", type: "锁钉 / 套结", area: "4,100 m²", load: 73, oee: 88.6, lines: 5 },
    { x: -28, z: 3, w: 10, d: 6, h: 5.2, roof: "flat", id: "C-08", name: "制版中心", type: "制版 / 打样", area: "2,600 m²", load: 57, oee: 90.8, lines: 3 },
    { x: -48, z: -24, w: 12, d: 7, h: 6.0, roof: "ribs", id: "C-02", name: "绣印车间", type: "绣花 / 印花", area: "4,300 m²", load: 75, oee: 92.4, lines: 6 },
    { x: 2, z: -18, w: 10, d: 6, h: 5.0, roof: "flat", id: "C-03", name: "质检中心", type: "成衣检验", area: "3,100 m²", load: 52, oee: 94.2, lines: 4 },
    { x: -4, z: -4, w: 14, d: 9, h: 6.6, roof: "ribs", id: "C-04", name: "印花车间", type: "印花 / 绣花", area: "5,800 m²", load: 66, oee: 89.0, lines: 3 },
    { x: 14, z: -24, w: 9, d: 12, h: 6.4, roof: "gable", id: "C-05", name: "辅料配送", type: "辅料配送", area: "4,400 m²", load: 61, oee: 90.1, lines: 4 },
    { x: 18, z: -6, w: 12, d: 8, h: 5.8, roof: "flat", id: "C-06", name: "包装车间", type: "包装 / 发运", area: "3,900 m²", load: 68, oee: 89.4, lines: 5 },

    // ---- 东北：智能裁剪 / 仓储 ----
    { x: 46, z: -40, w: 16, d: 15, h: 7.4, roof: "gable", blue: true, trim: true, id: "E-01", name: "智能裁剪一", type: "自动裁床", area: "7,800 m²", load: 72, oee: 93.6, lines: 6 },
    { x: 64, z: -38, w: 16, d: 15, h: 7.6, roof: "gable", blue: true, trim: true, id: "Y-03", name: "智能裁剪二", type: "自动裁床", area: "8,200 m²", load: 70, oee: 92.9, lines: 6 },
    { x: 37, z: -25, w: 9, d: 7, h: 5.4, roof: "gable", blue: true, id: "E-03", name: "裁剪准备", type: "拉布 / 验片", area: "2,700 m²", load: 64, oee: 91.4, lines: 4 },
    { x: 82, z: -44, w: 10, d: 14, h: 7.0, roof: "gable", id: "E-04", name: "成品仓三区", type: "成衣仓储", area: "5,100 m²", load: 44, oee: 90.6, lines: 0 },
    { x: 78, z: -27, w: 12, d: 6, h: 4.8, roof: "flat", id: "E-05", name: "动力站", type: "动力 / 空压", area: "3,000 m²", load: 64, oee: 95.0, lines: 2 },

    // ---- 南侧：成衣联合厂房 ----
    { x: -12, z: 34, w: 66, d: 26, h: 12.4, roof: "saw", saw: 9, docks: 8, id: "Y-01", name: "成衣制造联合车间", type: "缝制 / 整烫综合", area: "62,400 m²", load: 87, oee: 90.4, lines: 16 },

    // ---- 东南：物流 / 研发 / 办公 ----
    { x: 52, z: 19.5, w: 26, d: 4.5, h: 4.8, roof: "flat", id: "Y-02", name: "物流中心", type: "成衣物流", area: "4,600 m²", load: 55, oee: 88.7, lines: 2 },
    { x: 64, z: 24, w: 16, d: 4, h: 4.4, roof: "flat", id: "R-02", name: "分拣配货", type: "分拣 / 配送", area: "2,800 m²", load: 58, oee: 89.2, lines: 3 },
    { x: 44, z: 22, w: 10, d: 4, h: 4.2, roof: "flat", id: "R-03", name: "样衣中心", type: "样衣 / 研发", area: "1,900 m²", load: 43, oee: 96.0, lines: 0 },
    { x: 78, z: 22, w: 14, d: 8, h: 7.4, roof: "gable", blue: true, trim: true, id: "B-01", name: "辅料仓", type: "辅料仓储", area: "4,700 m²", load: 38, oee: 87.3, lines: 0 },
    { x: 90, z: 22, w: 8, d: 16, h: 5.8, roof: "flat", rot: -0.1, id: "O-01", name: "设计研发中心", type: "设计 / 研发", area: "3,600 m²", load: 41, oee: 96.4, lines: 0 },
    { x: 95, z: 40, w: 8, d: 10, h: 5.6, roof: "flat", rot: -0.1, id: "O-02", name: "行政楼", type: "办公", area: "2,400 m²", load: 35, oee: 97.2, lines: 0 },
    { x: 10, z: 5, w: 20, d: 9, h: 7.0, roof: "ribs", id: "C-09", name: "缝制四车间", type: "车缝流水线", area: "6,800 m²", load: 72, oee: 90.9, lines: 7 },
    { x: 74, z: 4, w: 24, d: 8, h: 6.4, roof: "ribs", id: "R-06", name: "成品仓四区", type: "成衣仓储", area: "7,600 m²", load: 45, oee: 89.8, lines: 0 },
    { x: 40, z: 40, w: 12, d: 10, h: 6.0, roof: "flat", id: "R-07", name: "包装二车间", type: "包装 / 发运", area: "3,400 m²", load: 63, oee: 89.1, lines: 4 },
    { x: -36, z: -44, w: 10, d: 18, h: 6.6, roof: "ribs", id: "W-18", name: "面料三库", type: "面料仓储", area: "3,600 m²", load: 42, oee: 86.1, lines: 0 },
    { x: 20, z: -34, w: 8, d: 5, h: 4.2, roof: "flat", id: "E-06", name: "门卫房", type: "门卫 / 计量", area: "900 m²", load: 31, oee: 94.6, lines: 0 },
    { x: 100, z: -10, w: 7, d: 34, h: 6.4, roof: "flat", rot: -0.16, id: "R-04", name: "东部成品仓", type: "成衣仓储", area: "7,200 m²", load: 47, oee: 90.1, lines: 0 },
    { x: 97, z: 10, w: 8, d: 14, h: 5.8, roof: "flat", rot: -0.16, id: "R-05", name: "发运中心", type: "包装 / 发运", area: "3,400 m²", load: 51, oee: 88.5, lines: 3 }
  ];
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
      if (Math.abs(x - r.x) < r.w / 2 + pad && Math.abs(z - r.z) < r.d / 2 + pad) return true;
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
  // perimeter avenue (offset inward from the fence)
  (function () {
    var cx = 0, cz = 0;
    SITE.forEach(function (p) { cx += p[0]; cz += p[1]; });
    cx /= SITE.length; cz /= SITE.length;
    for (var e = 0; e < SITE.length; e++) {
      var a = SITE[e], b = SITE[(e + 1) % SITE.length];
      var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      var n = Math.max(2, Math.round(len / 9));
      for (var i = 1; i < n; i++) {
        var t = i / n;
        var px = a[0] + (b[0] - a[0]) * t, pz = a[1] + (b[1] - a[1]) * t;
        var dx = cx - px, dz = cz - pz, dl = Math.hypot(dx, dz) || 1;
        spots.push([px + dx / dl * 6.5, pz + dz / dl * 6.5]);
      }
    }
  })();

  // road avenues
  for (var z1 = -54; z1 <= 52; z1 += 10) {
    spots.push([-40.8, z1]); spots.push([-27.2, z1]);
    spots.push([21.2, z1]); spots.push([34.8, z1]);
  }
  for (var x1 = -96; x1 <= 90; x1 += 10) {
    spots.push([x1, -36.6]); spots.push([x1, -27.4]);
    spots.push([x1, -19.6]); spots.push([x1, -8.4]);
    spots.push([x1, 8.4]); spots.push([x1, 19.6]);
  }

  // woods clusters (phyllotaxis discs)
  function clump(cx, cz, rx, rz, n) {
    for (var i = 0; i < n; i++) {
      var a = i * 2.399963, rr = Math.sqrt((i + 0.6) / n);
      spots.push([cx + Math.cos(a) * rr * rx, cz + Math.sin(a) * rr * rz]);
    }
  }
  clump(86, -18, 10, 9, 44);
  clump(76, -10, 7, 7, 22);
  clump(34, 2, 9, 10, 34);
  clump(20, -32, 8, 6, 20);
  clump(44, 60, 16, 6, 34);
  clump(-90, 46, 9, 7, 24);
  clump(-2, 59, 13, 6, 28);
  clump(-32, 57, 10, 6, 20);
  clump(-95, 26, 8, 12, 26);
  clump(-97, 6, 6, 10, 16);
  clump(60, 60, 10, 5, 20);
  clump(92, 44, 7, 8, 18);

  // garden perimeter
  for (var gz = 30; gz <= 52; gz += 5.5) {
    spots.push([49.5, gz]); spots.push([82.5, gz]);
  }
  for (var gx = 50; gx <= 82; gx += 5.5) {
    spots.push([gx, 29.8]); spots.push([gx, 52.2]);
  }

  spots = spots.filter(function (p) {
    var x = p[0], z = p[1];
    if (!inSite(x, z) || inBuilding(x, z, 3.0) || inRoad(x, z, 2.0)) return false;
    if (Math.abs(x - 66) < 15 && Math.abs(z - 41) < 9.5) return false;      // garden interior
    if (Math.abs(x + 71) < 25 && Math.abs(z - 38) < 8.5) return false;      // truck apron
    if (Math.abs(x - 89) < 9 && Math.abs(z - 21) < 8) return false;         // SE parking
    if (Math.abs(x - 41) < 13 && Math.abs(z + 4) < 11) return false;        // dirt lot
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
  var westLot = new THREE.Mesh(new THREE.BoxGeometry(36, 0.24, 10.6), MAT.apron);
  westLot.position.set(-78, PLATE - 0.1, 35.9);
  westLot.receiveShadow = true;
  scene.add(westLot);

  var markGeo = new THREE.PlaneGeometry(1, 1);
  markGeo.rotateX(-Math.PI / 2);
  var STALLS = [];
  for (var sw = 0; sw < 12; sw++) STALLS.push([-95.6 + sw * 3.2, 35.9, 0.18, 9.3]);
  for (var sm = 0; sm < 11; sm++) STALLS.push([-27.8 + sm * 3.6, 20.6, 0.15, 4.4]);
  for (var se2 = 0; se2 < 7; se2++) STALLS.push([81.7 + se2 * 2.4, 21.1, 0.13, 9.4]);
  STALLS.push([-78, 31.05, 36, 0.16], [-78, 40.9, 36, 0.16]);
  STALLS.push([-9, 18.35, 39.6, 0.16], [-9, 22.85, 39.6, 0.16]);
  STALLS.push([89, 16.4, 14.4, 0.14], [89, 25.8, 14.4, 0.14]);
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
  function dashZ(x, z0, z1) {
    for (var z = z0; z <= z1; z += 6) {
      if (inSite(x, z) && !inBuilding(x, z, 1)) DASHES.push([x, z, 0.26, 2.6]);
    }
  }
  function dashX(z, x0, x1) {
    for (var x = x0; x <= x1; x += 6) {
      if (inSite(x, z) && !inBuilding(x, z, 1)) DASHES.push([x, z, 2.6, 0.26]);
    }
  }
  dashZ(-34, -52, 52);
  dashZ(28, -52, 52);
  dashZ(88, -46, 54);
  dashX(-32, -104, 88);
  dashX(-14, -100, 76);
  dashX(14, -100, 84);
  dashX(54, -94, 90);
  var dashMesh = new THREE.InstancedMesh(markGeo, MAT.roadMark, DASHES.length);
  DASHES.forEach(function (q, i) {
    dummy.position.set(q[0], PLATE + 0.05, q[1]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(q[2], 1, q[3]);
    dummy.updateMatrix();
    dashMesh.setMatrixAt(i, dummy.matrix);
  });
  scene.add(dashMesh);

  /* ---------------- cars ---------------- */
  var CARPOS = [];
  for (var cc = 0; cc < 6; cc++) CARPOS.push([-92 + cc * 6.2, 33.4, Math.PI]);
  for (var cb = 0; cb < 4; cb++) CARPOS.push([-88 + cb * 7.4, 38.4, 0]);
  for (var cd = 0; cd < 5; cd++) CARPOS.push([-24 + cd * 7.6, 20.6, 0]);
  for (var ce = 0; ce < 4; ce++) CARPOS.push([83.4 + ce * 3.4, 20.6, Math.PI]);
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

  /* ---------------- lamp posts / bollards / signs ---------------- */
  var LAMPS = [];
  [-48, -30, -8, 18, 44].forEach(function (z) { LAMPS.push([-39.4, z, 0]); });
  [-48, -30, -8, 18, 44].forEach(function (z) { LAMPS.push([32.9, z, Math.PI]); });
  [-64, -2, 50].forEach(function (x) { LAMPS.push([x, -28.6, Math.PI / 2]); });
  [-70, -44, 34, 60].forEach(function (x) { LAMPS.push([x, 9.3, -Math.PI / 2]); });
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
  for (var bx = 0; bx < 17; bx++) BOL.push([-42 + bx * 3.6, 48.1]);
  for (var bg = 0; bg < 5; bg++) BOL.push([16.5 + bg * 1.75, -30.4]);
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
    var g = new THREE.Group();
    var board = new THREE.Mesh(new THREE.BoxGeometry(w || 2.6, 1.5, 0.14), MAT.trim);
    board.position.y = PLATE + 2.05;
    board.castShadow = true;
    g.add(board);
    var strip = new THREE.Mesh(new THREE.PlaneGeometry((w || 2.6) - 0.36, 0.6), MAT.frame);
    strip.position.set(0, PLATE + 2.28, 0.078);
    g.add(strip);
    [-1, 1].forEach(function (sd) {
      var post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 8), MAT.metal);
      post.position.set(sd * ((w || 2.6) / 2 - 0.3), PLATE + 0.7, 0);
      g.add(post);
    });
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    scene.add(g);
  }
  signboard(4.5, -28.4, 0.15);
  signboard(27.6, -28.3, -0.2, 2.2);

  /* ---------------- camera control ---------------- */
  var VIEW0 = { theta: 0.356, phi: 0.631, tx: 20, ty: 0, tz: 14.47 };
  var cam = { theta: 0.356, phi: 0.631, r: 294.55, tx: 20, ty: 0, tz: 14.47 };
  var dst = { theta: 0.356, phi: 0.631, r: 294.55, tx: 20, ty: 0, tz: 14.47 };
  var HOME = { theta: 0.356, phi: 0.631, r: 294.55 };
  var dragging = false, btn = 0, lx = 0, ly = 0;
  var downX = 0, downY = 0;
  var userZoomed = false;
  var el = renderer.domElement;
  var AUTO_MS = 8000, AUTO_MOVE = 1600;
  var autoNextAt = performance.now() + AUTO_MS;
  var autoTween = null;
  var autoOn = true;
  var FS_SCALE = 0.88;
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
    dst.r = Math.max(85, Math.min(620, dst.r));
    dst.tx = Math.max(-100, Math.min(100, dst.tx));
    dst.tz = Math.max(-85, Math.min(85, dst.tz));
  }

  el.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  el.addEventListener("pointerdown", function (e) {
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    cancelAutoTween();
    autoNextAt = performance.now() + AUTO_MS;
    dragging = true; btn = e.button; lx = e.clientX; ly = e.clientY;
    downX = e.clientX; downY = e.clientY;
  });
  el.addEventListener("pointermove", function (e) {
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
  el.addEventListener("pointerup", endDrag);
  el.addEventListener("pointercancel", endDrag);
  el.addEventListener("wheel", function (e) {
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
    HOME.r = 294.55 * k;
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

  /* ---------------- building labels & hover card ---------------- */
  var LABELS = [
    { target: "Y-05", text: "Moda Factory Workshop", x: -48, y: 11.2, z: -38, theta: 0.12 },
    { target: "Y-04", text: "Naierte Factory Workshop", x: -60, y: 12.5, z: 25, theta: 0.5 },
    { target: "Y-03", text: "Deerte Factory Workshop", x: 58, y: 12.6, z: -33, theta: -0.18 },
    { target: "Y-01", text: "Yangerte Factory Workshop", x: -14, y: 14.2, z: 42, theta: 0.356 },
    { target: "Y-02", text: "Gert Factory Workshop", x: 68, y: 9.5, z: 44, theta: 0.02 }
  ];
  var targetToLabel = {};
  var defaultLabel = 0;
  LABELS.forEach(function (item, i) {
    targetToLabel[item.target] = i;
    if (item.target === "Y-01") defaultLabel = i;
  });
  var buildingById = {};
  buildings.forEach(function (b) { buildingById[b.id] = b; });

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
  el.addEventListener("pointermove", function (e) {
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
  el.addEventListener("pointerleave", function () {
    hoverOnCanvas = false;
    hoverDirty = true;
  });

  var labelVec = new THREE.Vector3();
  function updateLabels() {
    var w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    for (var i = 0; i < LABELS.length; i++) {
      var item = LABELS[i];
      labelVec.set(item.x, item.y, item.z).project(camera);
      var sx = (labelVec.x + 1) / 2 * w;
      var sy = (1 - labelVec.y) / 2 * h;
      var show = labelVec.z > -1 && labelVec.z < 1 && sx > -160 && sx < w + 160 && sy > -50 && sy < h + 50;
      var node = labelNodes[i];
      node.style.visibility = show ? "visible" : "hidden";
      if (show) node.style.transform = "translate3d(" + sx.toFixed(1) + "px," + sy.toFixed(1) + "px,0) translate(-50%,-50%)";
      if (i === activeLabel) {
        card.style.visibility = show ? "visible" : "hidden";
        if (show) {
          if (followIdx === i) {
            // 悬停建筑：卡片跟随鼠标，右移 14px 并垂直居中（与车间场景悬浮卡片一致）
            card.style.transform = "translate3d(" + (followX + 14).toFixed(1) + "px," + followY.toFixed(1) + "px,0) translate(0,-50%)";
          } else {
            var cx = Math.max(cardW / 2 + 12, Math.min(w - cardW / 2 - 12, sx));
            card.style.transform = "translate3d(" + cx.toFixed(1) + "px," + (sy - 36).toFixed(1) + "px,0) translate(-50%,-100%)";
          }
        }
      }
    }
  }

  /* ---------------- auto camera tour ---------------- */
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function viewForLabel(idx) {
    var item = LABELS[idx];
    var b = buildingById[item.target];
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
    dst.r = Math.max(85, Math.min(620, dst.r * factor));
    userZoomed = true;
    autoNextAt = performance.now() + AUTO_MS;
  }
  function toggleAuto() {
    autoOn = !autoOn;
    if (autoOn) autoNextAt = performance.now() + AUTO_MS;
    return autoOn;
  }

  /* ---------------- night theme（仅夜间模式） ---------------- */
  var PAL = {
    plate: 0x232a33, road: 0x39424e, yard: 0x272e38, grass: 0x1c2923, water: 0x13303e,
    roof: 0xeeeeea, roofBlue: 0x93a7c0, trim: 0xe6e7e4, body: 0xd4d4d1, rib: 0xb2b5bb, crown: 0x2c4636, trunk: 0x322f29, car: 0xd5d8dd,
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
    scene.environment = null;
    scene.traverse(function (o) {
      var m = o.material;
      if (!m) return;
      var list = m.length !== undefined ? m : [m];
      for (var i = 0; i < list.length; i++) {
        if (list[i].isMeshStandardMaterial) list[i].envMapIntensity = 0;
      }
    });
    MAT.roof.roughness = 0.8;
    MAT.roofBlue.roughness = 0.82;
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
    buildings.forEach(function (b) {
      b._tone = p.body;
      b._mat.color.setHex(b._tone);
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

    if (hoverDirty && !dragging) { hoverDirty = false; pickHover(); }

    renderer.render(scene, camera);
    updateLabels();
  }
  applyNightTheme();
  // 场景与光源静态：阴影贴图仅首帧烘焙一次，相机移动时不再每帧重算阴影
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.setAnimationLoop(frame);

  /* ---------------- dispose（供后续并入 Vue 时 onUnmounted 调用） ---------------- */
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
    try { renderer.forceContextLoss(); } catch (err) {}
    renderer.dispose();
    if (el.parentNode) el.parentNode.removeChild(el);
    if (labelLayer.parentNode) labelLayer.parentNode.removeChild(labelLayer);
  }
  return { dispose: dispose, resetView: resetView, zoomBy: zoomBy, toggleAuto: toggleAuto, setFullscreen: setFullscreen, setCards: setCards, setLabels: setLabels };
}
