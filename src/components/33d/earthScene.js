import * as THREE from 'three'
import earthTextureUrl from '@/assets/images/earth/earth-night-hybrid2.jpg'

/**
 * 3D 夜景地球主视觉（NetworkView 背景层）
 *
 * 结构：tiltGroup（位置偏移 + 俯仰）→ spinGroup（自转）→ 球体 / 大气辉光 / 标签
 * 纹理：earth-night-07.jpg（4096×2048 等距圆柱投影夜景贴图）
 * 标签：HTML overlay，每帧按经纬度球面点投影定位，背面 / 贴近边缘时淡出隐藏
 */
export function createEarthScene(host, markers) {
  'use strict'

  /* ---------------- renderer / scene ---------------- */
  // ColorManagement 是 THREE 的模块级全局开关（车间内景会置为 true），
  // 本场景按 three r150 默认的 legacy 色彩模式调校，挂载时显式固定，避免受其他场景影响
  if (THREE.ColorManagement) THREE.ColorManagement.enabled = false
  var renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  if ('outputEncoding' in renderer) renderer.outputEncoding = THREE.sRGBEncoding
  host.appendChild(renderer.domElement)

  var scene = new THREE.Scene()
  var FOV = 32
  var camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100)

  /* ---------------- earth ---------------- */
  var R = 1
  var EARTH_FILL = 0.64 // 地球直径占视口高度比例
  var EARTH_RAISE = 0.15 // 地球中心上移量（NDC，±1 为整屏高度）

  // tiltGroup 承载位置偏移与俯仰；spinGroup 只做绕极轴自转，拖拽手感更自然
  var tiltGroup = new THREE.Group()
  scene.add(tiltGroup)
  var spinGroup = new THREE.Group()
  tiltGroup.add(spinGroup)

  var globeGeo = new THREE.SphereGeometry(R, 96, 64)
  var globeMat = new THREE.MeshStandardMaterial({
    color: 0x101a2e,
    roughness: 0.92,
    metalness: 0,
    transparent: true,
    opacity: 0,
  })
  var globe = new THREE.Mesh(globeGeo, globeMat)
  spinGroup.add(globe)

  // 贴图异步加载完成后赋给材质并开始淡入；加载失败则保留深色占位球
  var fadeAt = 0
  var texture = new THREE.TextureLoader().load(
    earthTextureUrl,
    function (t) {
      globeMat.map = t
      globeMat.color.setHex(0xffffff)
      globeMat.needsUpdate = true
      fadeAt = performance.now()
      intro.start = fadeAt
    },
    undefined,
    function () {
      globeMat.color.setHex(0x16243d)
      fadeAt = performance.now()
      intro.start = fadeAt
    }
  )
  if ('encoding' in texture) texture.encoding = THREE.sRGBEncoding
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

  // 光照固定在世界坐标：自转时保持左上方受光、右下方压暗的立体感
  scene.add(new THREE.AmbientLight(0xffffff, 0.86))
  var keyLight = new THREE.DirectionalLight(0xd6e4ff, 0.78)
  keyLight.position.set(-2.6, 1.8, 3.0)
  scene.add(keyLight)
  var rimLight = new THREE.DirectionalLight(0x3f6dff, 0.42)
  rimLight.position.set(2.4, 0.6, -2.8)
  // 背面蓝色轮廓光会让球体边缘发蓝，关闭光带时一并停用
  scene.add(rimLight)

  /* ---------------- atmosphere ---------------- */
  // 内层：正面球壳 Fresnel 边缘光
  var rimMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0x6e86bb) } },
    vertexShader: [
      'varying vec3 vNormal;',
      'varying vec3 vViewDir;',
      'void main() {',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  vNormal = normalize(normalMatrix * normal);',
      '  vViewDir = normalize(-mv.xyz);',
      '  gl_Position = projectionMatrix * mv;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uColor;',
      'varying vec3 vNormal;',
      'varying vec3 vViewDir;',
      'void main() {',
      '  float fres = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewDir)), 0.0), 3.2);',
      '  float a = fres * 0.44;',
      '  gl_FragColor = vec4(uColor * a, a);',
      '}',
    ].join('\n'),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  var rimGeo = new THREE.SphereGeometry(R * 1.012, 64, 48)
  var rim = new THREE.Mesh(rimGeo, rimMat)
//   spinGroup.add(rim)

  // 外层：背面球壳柔光晕（中心最亮处被地球遮挡，露出地球轮廓外的一圈光晕）
  var haloMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0x5f7093) } },
    vertexShader: [
      'varying vec3 vNormal;',
      'void main() {',
      '  vNormal = normalize(normalMatrix * normal);',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uColor;',
      'varying vec3 vNormal;',
      'void main() {',
      '  float intensity = pow(max(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0), 3.4) * 0.36;',
      '  gl_FragColor = vec4(uColor * intensity, intensity);',
      '}',
    ].join('\n'),
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  var haloGeo = new THREE.SphereGeometry(R * 1.14, 64, 48)
  var halo = new THREE.Mesh(haloGeo, haloMat)
//   spinGroup.add(halo)

  /* ---------------- intro zoom ---------------- */
  // 入场：相机由稍远处推近放大，与贴图淡入同步启动；prefers-reduced-motion 时跳过
  var reduceMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  var INTRO_MS = 1500
  var INTRO_ZOOM = 1.18 // 起始距离倍率，>1 表示从更远处推近
  var intro = { active: !reduceMotion, start: 0, mul: reduceMotion ? 1 : INTRO_ZOOM }
  var baseDist = 1

  /* ---------------- camera / resize ---------------- */
  function resize() {
    var rect = host.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    renderer.setSize(rect.width, rect.height, false)
    camera.aspect = rect.width / rect.height
    camera.updateProjectionMatrix()
    // 地球直径按高度占比 EARTH_FILL，极窄视口再按宽度收缩，避免被左右裁切
    var fill = Math.min(EARTH_FILL, 0.9 * camera.aspect)
    var tanHalf = Math.tan((FOV * Math.PI) / 360)
    baseDist = R / (fill * tanHalf)
    camera.position.set(0, 0, baseDist * intro.mul)
    camera.lookAt(0, 0, 0)
    // 上移量换算成世界坐标，保证任何视口下地球中心都落在同一屏幕比例
    tiltGroup.position.y = EARTH_RAISE * (R / fill)
  }
  var ro = null
  if (window.ResizeObserver) {
    ro = new ResizeObserver(resize)
    ro.observe(host)
  }
  window.addEventListener('resize', resize)
  resize()

  /* ---------------- rotation control ---------------- */
  // 初始朝向：中心经线约 75°E（欧洲在左、中国/东南亚在右），轻微北倾
  var HOME_YAW = -((75 + 90) * Math.PI) / 180
  var HOME_PITCH = 0.32
  var PITCH_MIN = -0.35
  var PITCH_MAX = 0.72
  var AUTO_SPEED = reduceMotion ? 0 : 0.1 // rad/s，缓慢自转

  var rot = { yaw: HOME_YAW, pitch: HOME_PITCH }
  var dst = { yaw: HOME_YAW, pitch: HOME_PITCH }

  var el = renderer.domElement
  var dragging = false
  var lastX = 0
  var lastY = 0

  function onContextMenu(e) {
    e.preventDefault()
  }
  el.addEventListener('contextmenu', onContextMenu)
  el.addEventListener('pointerdown', function (e) {
    try {
      el.setPointerCapture(e.pointerId)
    } catch (err) {}
    dragging = true
    lastX = e.clientX
    lastY = e.clientY
  })
  el.addEventListener('pointermove', function (e) {
    if (!dragging) return
    var dx = e.clientX - lastX
    var dy = e.clientY - lastY
    lastX = e.clientX
    lastY = e.clientY
    dst.yaw += dx * 0.005
    dst.pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, dst.pitch + dy * 0.004))
  })
  function endDrag() {
    dragging = false
  }
  el.addEventListener('pointerup', endDrag)
  el.addEventListener('pointercancel', endDrag)

  function resetView() {
    dst.yaw = HOME_YAW
    dst.pitch = HOME_PITCH
  }

  /* ---------------- markers ---------------- */
  var labelLayer = document.createElement('div')
  labelLayer.className = 'earth-labels'
  host.appendChild(labelLayer)

  var markerData = []
  var labelNodes = []

  function textOf(v) {
    return v === undefined || v === null || v === '' ? '-' : String(v)
  }

  // 经纬度 → 球面局部坐标（与 SphereGeometry 的 UV 映射一致：贴图左缘 = 180°W）
  function latLngToLocal(lat, lng, radius) {
    var phi = ((90 - lat) * Math.PI) / 180
    var theta = ((lng + 180) * Math.PI) / 180
    return {
      x: -radius * Math.sin(phi) * Math.cos(theta),
      y: radius * Math.cos(phi),
      z: radius * Math.sin(phi) * Math.sin(theta),
    }
  }

  function setMarkers(list) {
    labelLayer.textContent = ''
    labelNodes = []
    markerData = (Array.isArray(list) ? list : []).map(function (m) {
      var p = latLngToLocal(Number(m.lat) || 0, Number(m.lng) || 0, R * 1.005)
      var node = document.createElement('div')
      node.className = 'earth-marker'
      var valueEl = document.createElement('span')
      valueEl.className = 'earth-marker-value'
      valueEl.textContent = textOf(m.value)
      var nameEl = document.createElement('span')
      nameEl.className = 'earth-marker-name'
      nameEl.textContent = textOf(m.name)
      node.appendChild(valueEl)
      node.appendChild(nameEl)
      labelLayer.appendChild(node)
      labelNodes.push(node)
      return p
    })
  }
  setMarkers(markers)

  var worldVec = new THREE.Vector3()
  var screenVec = new THREE.Vector3()
  var centerVec = new THREE.Vector3()
  var normalVec = new THREE.Vector3()
  var camDir = new THREE.Vector3()

  function updateLabels() {
    var w = host.clientWidth
    var h = host.clientHeight
    if (!w || !h) return
    centerVec.setFromMatrixPosition(tiltGroup.matrixWorld)
    for (var i = 0; i < markerData.length; i++) {
      var p = markerData[i]
      var node = labelNodes[i]
      worldVec.set(p.x, p.y, p.z)
      spinGroup.localToWorld(worldVec)
      // 背面剔除：球面法线与「点 → 相机」方向点积 <= 0 表示转到地球背面
      normalVec.copy(worldVec).sub(centerVec).normalize()
      camDir.copy(camera.position).sub(worldVec).normalize()
      var facing = normalVec.dot(camDir)
      screenVec.copy(worldVec).project(camera)
      var sx = ((screenVec.x + 1) / 2) * w
      var sy = ((1 - screenVec.y) / 2) * h
      var show =
        facing > 0.02 &&
        screenVec.z < 1 &&
        sx > -120 &&
        sx < w + 120 &&
        sy > -80 &&
        sy < h + 80
      node.style.visibility = show ? 'visible' : 'hidden'
      if (show) {
        // 贴近球体边缘时逐渐淡出，避免标签突然消失
        node.style.opacity = Math.min(1, Math.max(0, (facing - 0.02) / 0.18)).toFixed(2)
        node.style.transform =
          'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0) translate(-50%,-50%)'
      }
    }
  }

  /* ---------------- loop ---------------- */
  var clock = new THREE.Clock()

  function frame() {
    var dt = Math.min(clock.getDelta(), 0.05)
    var now = performance.now()

    if (!dragging) dst.yaw += AUTO_SPEED * dt
    var k = Math.min(1, dt * 8)
    rot.yaw += (dst.yaw - rot.yaw) * k
    rot.pitch += (dst.pitch - rot.pitch) * k
    tiltGroup.rotation.x = rot.pitch
    spinGroup.rotation.y = rot.yaw

    if (fadeAt) {
      var t = Math.min(1, (now - fadeAt) / 700)
      globeMat.opacity = t * t * (3 - 2 * t)
    }

    // 入场推近：距离倍率由 INTRO_ZOOM 平滑回落到 1，easeOutCubic 先快后慢
    if (intro.active && intro.start) {
      var ip = Math.min(1, (now - intro.start) / INTRO_MS)
      var ie = 1 - Math.pow(1 - ip, 3)
      intro.mul = 1 + (INTRO_ZOOM - 1) * (1 - ie)
      if (ip >= 1) {
        intro.active = false
        intro.mul = 1
      }
      camera.position.z = baseDist * intro.mul
    }

    renderer.render(scene, camera)
    updateLabels()
  }
  renderer.setAnimationLoop(frame)

  /* ---------------- dispose ---------------- */
  var disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    renderer.setAnimationLoop(null)
    if (ro) ro.disconnect()
    window.removeEventListener('resize', resize)
    el.removeEventListener('contextmenu', onContextMenu)
    ;[globeGeo, rimGeo, haloGeo].forEach(function (g) {
      g.dispose()
    })
    ;[globeMat, rimMat, haloMat].forEach(function (m) {
      m.dispose()
    })
    texture.dispose()
    try {
      renderer.forceContextLoss()
    } catch (err) {}
    renderer.dispose()
    if (el.parentNode) el.parentNode.removeChild(el)
    if (labelLayer.parentNode) labelLayer.parentNode.removeChild(labelLayer)
  }

  return { dispose: dispose, setMarkers: setMarkers, resetView: resetView }
}
