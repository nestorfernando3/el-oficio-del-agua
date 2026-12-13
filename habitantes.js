import * as T from 'three'
import { halo } from './encantos.js'
import { createVillagerProxy } from './perf_lod.js'

const { sin, cos, abs, atan2, hypot, PI } = Math

function angleLerp(cur, target, alpha) {
  let diff = ((target - cur + PI * 3) % (PI * 2)) - PI
  return cur + diff * alpha
}

function makeBrassVane() {
  const g = new T.Group()
  const brass = new T.MeshStandardMaterial({ color: 0xe6a832, metalness: 0.86, roughness: 0.24 })
  const iron = new T.MeshStandardMaterial({ color: 0x3a2e2c, metalness: 0.72, roughness: 0.42 })
  const mast = new T.Mesh(new T.CylinderGeometry(0.025, 0.036, 1.32, 8), iron)
  mast.position.y = 0.66
  g.add(mast)
  const cross = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.56, 6), iron)
  cross.rotation.z = PI / 2
  cross.position.y = 0.96
  g.add(cross)
  const arrow = new T.Group()
  arrow.position.y = 1.24
  const shaft = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 0.78, 8), brass)
  shaft.rotation.z = PI / 2
  const tip = new T.Mesh(new T.ConeGeometry(0.068, 0.22, 6), brass)
  tip.rotation.z = -PI / 2
  tip.position.x = 0.42
  const tail = new T.Mesh(new T.BoxGeometry(0.24, 0.16, 0.025), brass)
  tail.position.x = -0.34
  arrow.add(shaft, tip, tail)
  g.add(arrow)
  g.userData.spinner = arrow
  return g
}

function makeHeronFallback(flying) {
  const g = new T.Group()
  const white = new T.MeshStandardMaterial({ color: 0xfbf4e6, roughness: 0.65, metalness: 0.02 })
  const beak = new T.MeshStandardMaterial({ color: 0xe89b2d, roughness: 0.42, metalness: 0.12 })
  const legMat = new T.MeshStandardMaterial({ color: 0x6b5c4d, roughness: 0.78 })
  const body = new T.Mesh(new T.SphereGeometry(0.18, 12, 10), white)
  body.scale.set(0.75, 0.68, 1.65)
  body.position.y = flying ? 0 : 0.54
  g.add(body)
  const head = new T.Group()
  head.position.set(0, flying ? 0.06 : 0.72, flying ? 0.28 : 0.18)
  const neck = new T.Mesh(new T.CylinderGeometry(0.032, 0.048, flying ? 0.24 : 0.34, 8), white)
  neck.position.set(0, flying ? 0.02 : 0.12, flying ? 0.06 : 0.02)
  neck.rotation.x = flying ? 1.15 : -0.18
  const skull = new T.Mesh(new T.SphereGeometry(0.064, 10, 8), white)
  skull.position.set(0, flying ? 0.06 : 0.28, flying ? 0.19 : 0.07)
  const bill = new T.Mesh(new T.ConeGeometry(0.024, 0.2, 6), beak)
  bill.rotation.x = PI / 2
  bill.position.set(0, flying ? 0.055 : 0.27, flying ? 0.32 : 0.19)
  head.add(neck, skull, bill)
  g.add(head)
  g.userData.head = head
  if (flying) {
    const wings = []
    for (const k of [-1, 1]) {
      const piv = new T.Group()
      piv.position.set(k * 0.12, 0.04, 0.02)
      const blade = new T.Mesh(new T.BoxGeometry(0.74, 0.028, 0.32), white)
      blade.position.x = k * 0.36
      const tip = new T.Mesh(new T.BoxGeometry(0.42, 0.02, 0.22), white)
      tip.position.set(k * 0.84, -0.02, -0.04)
      tip.rotation.y = -k * 0.22
      piv.add(blade, tip)
      g.add(piv)
      wings.push(piv)
    }
    g.userData.wings = wings
  } else {
    for (const k of [-1, 1]) {
      const leg = new T.Mesh(new T.CylinderGeometry(0.015, 0.012, 0.54, 6), legMat)
      leg.position.set(k * 0.065, 0.27, 0)
      g.add(leg)
    }
  }
  return g
}

function makeSmallGoldFish(hasModel, prop) {
  const g = new T.Group()
  if (hasModel('pez_dorado_filigrana')) {
    prop(g, 'pez_dorado_filigrana', 0, 0, 0, 0.42, PI / 2)
  } else {
    const gold = new T.MeshStandardMaterial({
      color: 0xffc636,
      emissive: 0x6e3a00,
      emissiveIntensity: 0.4,
      metalness: 0.88,
      roughness: 0.2,
    })
    const body = new T.Mesh(new T.SphereGeometry(0.2, 12, 8), gold)
    body.scale.set(1.65, 0.65, 0.35)
    const tail = new T.Mesh(new T.ConeGeometry(0.14, 0.26, 5), gold)
    tail.rotation.z = -PI / 2
    tail.position.x = -0.34
    g.add(body, tail)
  }
  return g
}

export function createLivingWorld({ scene, npcs, sites, houses, hasModel, prop, inhabitant }) {
  const root = new T.Group()
  root.name = 'living-world'
  scene.add(root)

  // --- 1. Grounded soft contact shadows for every NPC ---
  const extraStrollers = []
  const strollerDefs = [
    // Plaza sunlit lanes & market & riverbanks (strictly collision-free closed loops)
    {
      pts: [
        [-4.5, 4.5],
        [4.5, 4.5],
        [4.5, -4.5],
        [-4.5, -4.5],
      ],
      speed: 1.05,
      pauseAt: [0, 2],
    },
    {
      pts: [
        [-14.5, 15.8],
        [-3.5, 15.8],
        [-3.5, 10.2],
        [-14.5, 10.2],
      ],
      speed: 0.92,
      pauseAt: [1, 3],
    },
    {
      pts: [
        [3.5, 15.8],
        [14.5, 15.8],
        [14.5, 10.2],
        [3.5, 10.2],
      ],
      speed: 0.98,
      pauseAt: [0, 2],
    },
    {
      pts: [
        [-14.5, 26.5],
        [-3.2, 26.5],
        [-3.2, 29.8],
        [-14.5, 29.8],
      ],
      speed: 0.88,
      pauseAt: [1],
    },
    {
      pts: [
        [3.2, 26.5],
        [14.5, 26.5],
        [14.5, 29.8],
        [3.2, 29.8],
      ],
      speed: 0.94,
      pauseAt: [2],
    },
    {
      pts: [
        [-2.2, 34],
        [-2.2, 52],
        [2.2, 52],
        [2.2, 34],
      ],
      speed: 1.02,
      pauseAt: [1, 3],
    },
    {
      pts: [
        [2.2, 51],
        [2.2, 35],
        [-2.2, 35],
        [-2.2, 51],
      ],
      speed: 0.86,
      pauseAt: [0, 2],
    },
    {
      pts: [
        [-2.6, -9.5],
        [-2.6, -16.8],
        [2.6, -16.8],
        [2.6, -9.5],
      ],
      speed: 0.9,
      pauseAt: [1],
    },
    {
      pts: [
        [-15.2, -13.5],
        [-3.5, -13.5],
        [-3.5, -17.5],
        [-15.2, -17.5],
      ],
      speed: 0.84,
      pauseAt: [0, 2],
    },
    {
      pts: [
        [3.5, -13.5],
        [15.2, -13.5],
        [15.2, -17.5],
        [3.5, -17.5],
      ],
      speed: 0.95,
      pauseAt: [1, 3],
    },
    {
      pts: [
        [-36, 0.5],
        [-28, 0.5],
        [-28, 4.2],
        [-36, 4.2],
      ],
      speed: 0.82,
      pauseAt: [0],
    },
    {
      pts: [
        [28, 12.2],
        [37.5, 12.2],
        [37.5, 15.6],
        [28, 15.6],
      ],
      speed: 0.88,
      pauseAt: [1],
    },
    {
      pts: [
        [-3.0, -30],
        [-3.0, -42],
        [3.0, -42],
        [3.0, -30],
      ],
      speed: 0.96,
      pauseAt: [2],
    },
    {
      pts: [
        [-16.2, 2.2],
        [-11.8, 2.2],
        [-11.8, -1.8],
        [-16.2, -1.8],
      ],
      speed: 0.78,
      pauseAt: [0, 2],
    },
  ]

  // Reuse npcs[9..20] (12 porch villagers) + spawn 2 additional market/plaza strollers = 14 autonomous strollers
  const extraNames = ['alfarera', 'remero']
  for (let i = 0; i < 2; i++) {
    const def = strollerDefs[12 + i]
    const n = inhabitant(scene, extraNames[i], def.pts[0][0], def.pts[0][1], 0.94 + i * 0.04)
    extraStrollers.push(n)
  }

  const allNpcs = [...npcs, ...extraStrollers]
  const strollers = []
  const strollerPool = [...npcs.slice(9), ...extraStrollers]
  strollerPool.forEach((npc, idx) => {
    const def = strollerDefs[idx % strollerDefs.length]
    const startIdx = idx % def.pts.length
    const [sx, sz] = def.pts[startIdx]
    npc.root.position.set(sx, 0, sz)
    strollers.push({
      npc,
      pts: def.pts,
      idx: (startIdx + 1) % def.pts.length,
      speed: def.speed,
      pauseAt: def.pauseAt,
      pause: (idx % 3) * 1.4,
      walk: idx * 1.1,
      yaw: 0,
      chatPartner: idx === 0 ? 1 : idx === 1 ? 0 : idx === 5 ? 6 : idx === 6 ? 5 : -1,
    })
  })

  // Smooth distance LOD: <= 15.5 m full Blender sculpture, 15.5–40 m stylized proxy, > 40 m hidden
  const LOD_FULL_D2 = 240
  const LOD_PROXY_D2 = 1600
  for (const npc of allNpcs) {
    const proxy = createVillagerProxy(npc.root.name, npc.root.scale.x || 1)
    proxy.root.position.set(npc.root.position.x, 0, npc.root.position.z)
    proxy.root.rotation.y = npc.root.rotation.y
    proxy.root.visible = false
    root.add(proxy.root)
    npc._proxy = proxy
  }

  function applyNpcLod(npc, d2, walk, moving, t) {
    const n = npc.root
    const proxy = npc._proxy
    if (d2 <= LOD_FULL_D2) {
      n.visible = true
      if (proxy) proxy.root.visible = false
      return 'full'
    }
    n.visible = false
    if (d2 <= LOD_PROXY_D2 && proxy) {
      proxy.root.visible = true
      proxy.root.position.set(n.position.x, 0, n.position.z)
      proxy.root.rotation.y = n.rotation.y
      proxy.setPose(walk, moving, t)
      return 'proxy'
    }
    if (proxy) proxy.root.visible = false
    return 'hidden'
  }

  const shadowMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 st; void main(){ st = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader:
      'varying vec2 st; void main(){ float d = length(st - 0.5); gl_FragColor = vec4(0.05, 0.02, 0.01, 0.48 * (1.0 - smoothstep(0.05, 0.5, d))); }',
  })
  const shadowGeo = new T.PlaneGeometry(1.12, 0.84)
  shadowGeo.rotateX(-PI / 2)
  const npcShadows = new T.InstancedMesh(shadowGeo, shadowMat, allNpcs.length)
  npcShadows.frustumCulled = false
  root.add(npcShadows)

  // --- 2. Bespoke Station Props & Permanent World-State Transformations ---
  const sparkGeo = new T.OctahedronGeometry(0.065, 0)
  const sparkMat = new T.MeshBasicMaterial({ color: 0xffffff })
  const maxParticles = 140
  const stationParticles = new T.InstancedMesh(sparkGeo, sparkMat, maxParticles)
  stationParticles.frustumCulled = false
  root.add(stationParticles)

  const particlePool = []
  const stationColors = [
    new T.Color(0x9ff6ff), // 1: Elena storm silver-cyan droplets
    new T.Color(0xff92aa), // 2: Inés glowing begonia dew
    new T.Color(0xffcf3a), // 3: Saúl molten gold anvil sparks
    new T.Color(0x63efe0), // 4: Tomasa sea wind motes
    new T.Color(0xc8fbff), // 5: Jacinta crystalline ice mist
  ]
  for (let i = 0; i < maxParticles; i++) {
    const station = (i % 5) + 1
    particlePool.push({
      station,
      phase: (i * 0.37) % 1,
      speed: 0.42 + (i % 7) * 0.09,
      angle: i * 2.39996,
      radius: 0.35 + ((i * 19) % 13) * 0.14,
    })
    stationParticles.setColorAt(i, stationColors[station - 1])
  }
  if (stationParticles.instanceColor) stationParticles.instanceColor.needsUpdate = true

  // Station halos (illuminate warmly once each sound is solved!)
  const stationHalos = []
  const stationHaloHex = [0x76e8ff, 0xff7da4, 0xffc633, 0x62f2dd, 0xbaf8ff]
  for (let i = 1; i <= 5; i++) {
    const [sx, sz] = sites[i]
    const h = halo(root, sx, i === 2 ? 1.05 : 1.75, sz, stationHaloHex[i - 1], 3.4, 0.0)
    stationHalos.push(h)
  }

  // Saúl's hovering golden fish once sound 3 is solved
  const saulFish = makeSmallGoldFish(hasModel, prop)
  saulFish.position.set(sites[3][0], 1.75, sites[3][1])
  saulFish.visible = false
  root.add(saulFish)
  const saulFishGlow = halo(saulFish, 0, 0, 0, 0xffbf2e, 1.8, 0.42)

  // --- 3. Colonial Porch Rocking Chairs & Spinning Weathervanes ---
  const rockers = []
  if (hasModel('mecedora_caribena')) {
    const porchIdx = [0, 2, 5, 7, 9, 11]
    for (const hi of porchIdx) {
      if (!houses[hi]) continue
      const [hx, hz, ha] = houses[hi]
      const g = new T.Group()
      // Placed neatly on the front porch beside the doorway, clear of collision box
      const offX = 1.68,
        offZ = 2.86
      const rx = hx + offX * cos(ha) + offZ * sin(ha)
      const rz = hz - offX * sin(ha) + offZ * cos(ha)
      g.position.set(rx, 0.02, rz)
      g.rotation.y = ha + 0.28
      prop(g, 'mecedora_caribena', 0, 0, 0, 0.92, 0)
      root.add(g)
      rockers.push({ g, phase: hi * 1.3 })
    }
  }

  const vanes = []
  const vaneLocations = [
    // Tomasa's station posts (sites[4] = [15, -10])
    { x: sites[4][0] - 1.95, y: 2.32, z: sites[4][1], scale: 0.72, tomasa: true },
    { x: sites[4][0] + 1.95, y: 2.32, z: sites[4][1], scale: 0.72, tomasa: true },
    // Select colonial house roof ridges
    { x: houses[1][0], y: 4.55, z: houses[1][1], scale: 0.85, tomasa: false },
    { x: houses[4][0], y: 4.55, z: houses[4][1], scale: 0.85, tomasa: false },
    { x: houses[8][0], y: 4.55, z: houses[8][1], scale: 0.85, tomasa: false },
    { x: houses[10][0], y: 4.55, z: houses[10][1], scale: 0.85, tomasa: false },
  ]
  for (let i = 0; i < vaneLocations.length; i++) {
    const loc = vaneLocations[i]
    let m
    if (hasModel('veleta_bronce_mar')) {
      m = new T.Group()
      prop(m, 'veleta_bronce_mar', 0, 0, 0, loc.scale, 0)
    } else {
      m = makeBrassVane()
      m.scale.setScalar(loc.scale)
    }
    m.position.set(loc.x, loc.y, loc.z)
    root.add(m)
    vanes.push({ m, tomasa: loc.tomasa, phase: i * 1.17 })
  }

  // --- 4. Caribbean Wildlife: White Herons & Leaping Golden River Fish ---
  const soaringHerons = []
  const soaringDefs = [
    { cx: 0, cz: 19, rx: 24, rz: 14, y: 12.5, speed: 0.22, phase: 0.2 },
    { cx: -14, cz: -8, rx: 19, rz: 16, y: 15.2, speed: 0.18, phase: 2.4 },
    { cx: 18, cz: 24, rx: 21, rz: 12, y: 13.8, speed: 0.25, phase: 4.1 },
    { cx: 0, cz: -32, rx: 18, rz: 14, y: 16.5, speed: 0.19, phase: 5.2 },
  ]
  for (const def of soaringDefs) {
    let h
    if (hasModel('garza_blanca_vuelo')) {
      h = new T.Group()
      prop(h, 'garza_blanca_vuelo', 0, 0, 0, 1.05, 0)
    } else {
      h = makeHeronFallback(true)
    }
    root.add(h)
    soaringHerons.push({ h, ...def })
  }

  const perchedHerons = []
  const perchedDefs = [
    { x: -21.5, y: 0.08, z: 18.1, yaw: 0.85 },
    { x: 24.2, y: 0.08, z: 23.9, yaw: -2.2 },
  ]
  for (let i = 0; i < perchedDefs.length; i++) {
    const def = perchedDefs[i]
    let h
    if (hasModel('garza_blanca_posada')) {
      h = new T.Group()
      prop(h, 'garza_blanca_posada', 0, 0, 0, 1.0, 0)
    } else {
      h = makeHeronFallback(false)
    }
    h.position.set(def.x, def.y, def.z)
    h.rotation.y = def.yaw
    root.add(h)
    perchedHerons.push({ h, baseYaw: def.yaw, phase: i * 2.1 })
  }

  // Leaping golden river fish with expanding water ripple rings
  const leapingFish = []
  const rippleGeo = new T.RingGeometry(0.18, 0.27, 24)
  rippleGeo.rotateX(-PI / 2)
  const leapDefs = [
    { x: -16.5, z: 20.6, period: 6.4, offset: 0.6 },
    { x: 14.2, z: 21.4, period: 7.8, offset: 3.1 },
    { x: 30.8, z: 20.8, period: 8.5, offset: 5.4 },
  ]
  for (const def of leapDefs) {
    const fish = makeSmallGoldFish(hasModel, prop)
    fish.scale.setScalar(0.85)
    root.add(fish)
    const rippleMat = new T.MeshBasicMaterial({
      color: 0xfff0c4,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    const ripple = new T.Mesh(rippleGeo, rippleMat)
    ripple.position.set(def.x, -0.09, def.z)
    root.add(ripple)
    leapingFish.push({ fish, ripple, ...def })
  }

  const dummy = new T.Object3D()
  let pulseUntil = 0
  let pulseOriginX = 0,
    pulseOriginZ = 0

  function pulse(px, pz, nowT = 0) {
    pulseOriginX = px
    pulseOriginZ = pz
    pulseUntil = nowT + 3.2
  }

  function updateArtisan(npc, idx, t, p, solved, pulseActive) {
    const { root: n, head, arms, elbows, torso } = npc
    const d2 = n.position.distanceToSquared(p)
    if (d2 > LOD_PROXY_D2) {
      applyNpcLod(npc, d2, 0, false, t)
      return
    }
    if (d2 > LOD_FULL_D2) {
      if (pulseActive && hypot(n.position.x - pulseOriginX, n.position.z - pulseOriginZ) < 28) {
        const look = PI + atan2(pulseOriginX - n.position.x, pulseOriginZ - n.position.z)
        n.rotation.y = angleLerp(n.rotation.y, look, 0.14)
      } else {
        const station = sites[idx + 1]
        if (station) {
          const toWork = PI + atan2(station[0] - n.position.x, station[1] - n.position.z)
          n.rotation.y = angleLerp(n.rotation.y, toWork, 0.08)
        }
      }
      applyNpcLod(npc, d2, 0, false, t + idx * 0.7)
      return
    }
    applyNpcLod(npc, d2, 0, false, t)
    const nearby = d2 < 25
    npc.blink(t + idx * 0.36)

    if (pulseActive && hypot(n.position.x - pulseOriginX, n.position.z - pulseOriginZ) < 28) {
      const look = PI + atan2(pulseOriginX - n.position.x, pulseOriginZ - n.position.z)
      n.rotation.y = angleLerp(n.rotation.y, look, 0.14)
      head.rotation.y = 0.08 * sin(t * 2.2)
      arms[0].rotation.x = 0.56
      elbows[0].rotation.x = 1.12
      return
    }

    if (nearby) {
      const look = PI + atan2(p.x - n.position.x, p.z - n.position.z)
      n.rotation.y = angleLerp(n.rotation.y, look, 0.18)
      head.rotation.y = 0.11 * sin(t + idx)
      torso.rotation.z = 0.025 * sin(t * 1.4 + idx)
      arms[0].rotation.x = 0.48
      elbows[0].rotation.x = 1.38 + 0.24 * sin(t * 4)
      arms[1].rotation.x = 0.12 * sin(t + idx)
      elbows[1].rotation.x = 0.24 + 0.11 * cos(t + idx)
      return
    }

    // Face station work gently
    const station = sites[idx + 1]
    if (station) {
      const toWork = PI + atan2(station[0] - n.position.x, station[1] - n.position.z)
      n.rotation.y = angleLerp(n.rotation.y, toWork, 0.08)
    }

    if (idx === 0) {
      // Elena: wringing rain-soaked linen rhythmically
      const wring = sin(t * 3.1)
      torso.rotation.z = 0.06 * wring
      arms[0].rotation.x = 0.68 + 0.22 * wring
      arms[1].rotation.x = 0.68 - 0.22 * wring
      elbows[0].rotation.x = 0.85 + 0.28 * cos(t * 3.1)
      elbows[1].rotation.x = 0.85 - 0.28 * cos(t * 3.1)
      head.rotation.y = 0.15 * sin(t * 1.2)
    } else if (idx === 1) {
      // Inés: tending & watering glowing begonias
      const lean = 0.5 + 0.5 * sin(t * 1.35)
      torso.rotation.x = 0.12 * lean
      torso.rotation.z = 0.04 * sin(t * 0.9)
      arms[0].rotation.x = 0.55 + 0.35 * lean
      elbows[0].rotation.x = 0.72 + 0.18 * sin(t * 2.7)
      arms[1].rotation.x = 0.28 + 0.1 * sin(t * 1.3)
      head.rotation.y = 0.18 * sin(t * 0.85)
    } else if (idx === 2) {
      // Saúl: hammering golden fish on silversmith bench
      const strike = max0(sin(t * 4.8)) ** 2
      torso.rotation.z = -0.05 + 0.04 * strike
      arms[1].rotation.x = 0.52 + 0.65 * strike
      elbows[1].rotation.x = 0.6 + 0.78 * strike
      arms[0].rotation.x = 0.58
      elbows[0].rotation.x = 0.92
      head.rotation.y = 0.08 * sin(t * 1.4)
    } else if (idx === 3) {
      // Tomasa: reading sea wind & weathervanes
      torso.rotation.z = 0.035 * sin(t * 1.1)
      arms[0].rotation.x = 0.42 + 0.18 * sin(t * 1.5)
      elbows[0].rotation.x = 0.78 + 0.14 * cos(t * 1.5)
      arms[1].rotation.x = 0.15 * sin(t * 0.9)
      head.rotation.y = 0.28 * sin(t * 0.75)
    } else if (idx === 4) {
      // Jacinta: carving luminous ice in cedar chest
      const carve = sin(t * 2.4)
      torso.rotation.x = 0.08
      torso.rotation.z = 0.045 * carve
      arms[0].rotation.x = 0.64 + 0.14 * carve
      arms[1].rotation.x = 0.58 - 0.14 * carve
      elbows[0].rotation.x = 0.95 + 0.2 * abs(carve)
      elbows[1].rotation.x = 0.85
      head.rotation.y = 0.12 * sin(t * 1.1)
    }
    if (solved) {
      // Gentle celebratory lift in posture once their sound is restored
      head.rotation.z = 0.04 * sin(t * 1.8 + idx)
    }
  }

  function max0(x) {
    return x > 0 ? x : 0
  }

  function update(t, dt, { p, found, memoryWave = 0 }) {
    const pulseActive = t < pulseUntil || memoryWave > 0.02

    // 1. Update 5 named artisans (npcs[0..4])
    for (let i = 0; i < 5 && i < npcs.length; i++) {
      updateArtisan(npcs[i], i, t, p, found.has(i + 1), pulseActive)
    }

    // 2. Update 4 outskirt keepers (npcs[5..8])
    for (let i = 5; i < 9 && i < npcs.length; i++) {
      const npc = npcs[i]
      const { root: n, head, arms, elbows, torso } = npc
      const d2 = n.position.distanceToSquared(p)
      if (d2 > LOD_PROXY_D2) {
        applyNpcLod(npc, d2, 0, false, t)
        continue
      }
      const nearby = d2 < 25
      const targetYaw = nearby
        ? PI + atan2(p.x - n.position.x, p.z - n.position.z)
        : PI + sin(i * 1.5) * 0.63
      n.rotation.y = angleLerp(n.rotation.y, targetYaw, dt ? Math.min(1, dt * 8) : 1)
      if (applyNpcLod(npc, d2, 0, false, t + i * 0.6) !== 'full') continue
      npc.blink(t + i * 0.36)
      head.rotation.y = 0.14 * sin(t + i)
      torso.rotation.z = 0.026 * sin(t * 1.3 + i)
      arms[0].rotation.x = nearby ? 0.48 : 0.14 * sin(t + i)
      elbows[0].rotation.x = nearby ? 1.38 + 0.24 * sin(t * 4) : 0.22
      elbows[1].rotation.x = 0.24 + 0.11 * cos(t + i)
    }

    // 3. Update 14 autonomous strolling townsfolk
    for (let sIdx = 0; sIdx < strollers.length; sIdx++) {
      const st = strollers[sIdx]
      const { npc } = st
      const { root: n, legs, knees, arms, elbows, head, torso } = npc
      const d2 = n.position.distanceToSquared(p)

      const nearby = d2 < 20
      const hearingPulse =
        pulseActive && hypot(n.position.x - pulseOriginX, n.position.z - pulseOriginZ) < 26

      let moving = false
      if (hearingPulse) {
        const look = PI + atan2(pulseOriginX - n.position.x, pulseOriginZ - n.position.z)
        st.yaw = angleLerp(st.yaw, look, dt ? Math.min(1, dt * 7) : 1)
      } else if (nearby) {
        const look = PI + atan2(p.x - n.position.x, p.z - n.position.z)
        st.yaw = angleLerp(st.yaw, look, dt ? Math.min(1, dt * 8) : 1)
      } else if (st.pause > 0) {
        st.pause -= dt
        // Look toward chat partner if nearby during pause
        if (st.chatPartner >= 0 && strollers[st.chatPartner]) {
          const partner = strollers[st.chatPartner].npc.root.position
          if (partner.distanceToSquared(n.position) < 42) {
            const look = PI + atan2(partner.x - n.position.x, partner.z - n.position.z)
            st.yaw = angleLerp(st.yaw, look, dt ? Math.min(1, dt * 5) : 1)
          }
        }
      } else if (dt > 0) {
        const [tx, tz] = st.pts[st.idx]
        const dx = tx - n.position.x
        const dz = tz - n.position.z
        const dist = hypot(dx, dz)
        if (dist < 0.22) {
          if (st.pauseAt.includes(st.idx)) st.pause = 2.6 + ((sIdx * 0.7) % 2.4)
          st.idx = (st.idx + 1) % st.pts.length
        } else {
          const stepDist = Math.min(dist, st.speed * dt)
          n.position.x += (dx / dist) * stepDist
          n.position.z += (dz / dist) * stepDist
          const moveYaw = atan2(-dx, -dz)
          st.yaw = angleLerp(st.yaw, moveYaw, Math.min(1, dt * 7.5))
          st.walk += stepDist * 3.15
          moving = true
        }
      }

      n.rotation.y = st.yaw
      if (applyNpcLod(npc, d2, st.walk, moving, t + sIdx * 0.5) !== 'full') continue
      npc.blink(t + sIdx * 0.49)
      n.position.y = moving ? abs(sin(st.walk)) * 0.045 : 0
      for (let k = 0; k < 2; k++) {
        const phase = st.walk + PI * k
        legs[k].rotation.x = moving ? 0.36 * sin(phase) + 0.05 : 0
        knees[k].rotation.x = moving ? -0.48 * max0(cos(phase)) - 0.05 : 0
        if (nearby && k === 0) {
          arms[0].rotation.x = 0.52
          elbows[0].rotation.x = 1.32 + 0.26 * sin(t * 4.2 + sIdx)
        } else if (hearingPulse && k === 0) {
          arms[0].rotation.x = 0.44
          elbows[0].rotation.x = 0.95
        } else {
          arms[k].rotation.x = moving ? -legs[k].rotation.x * 0.72 : 0.1 * sin(t * 1.5 + sIdx + k)
          elbows[k].rotation.x = moving ? 0.28 - 0.14 * sin(phase) : 0.24 + 0.14 * sin(t * 2 + sIdx)
        }
      }
      torso.rotation.y = moving ? 0.055 * sin(st.walk) : 0.024 * sin(t * 1.4 + sIdx)
      torso.rotation.z = 0.02 * sin(t * 1.2 + sIdx)
      head.rotation.y = moving ? -torso.rotation.y : 0.16 * sin(t * 0.9 + sIdx)
    }

    // 4. Update grounded contact shadows under all NPCs (full + proxy)
    for (let i = 0; i < allNpcs.length; i++) {
      const pos = allNpcs[i].root.position
      const isShown = allNpcs[i].root.visible || Boolean(allNpcs[i]._proxy?.root.visible)
      if (!isShown) {
        dummy.position.set(0, -50, 0)
        dummy.scale.setScalar(0.001)
      } else {
        const y = pos.z > 16.35 && pos.z < 25.7 ? 0.13 : 0.022
        dummy.position.set(pos.x, y, pos.z)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.setScalar(1)
      }
      dummy.updateMatrix()
      npcShadows.setMatrixAt(i, dummy.matrix)
    }
    npcShadows.instanceMatrix.needsUpdate = true

    // 5. Update Artisan Craft Particles & Permanent World-State Transformations
    for (let i = 1; i <= 5; i++) {
      const solved = found.has(i)
      const h = stationHalos[i - 1]
      h.material.opacity = solved ? 0.34 + 0.1 * sin(t * 2.1 + i) : 0.08 + 0.03 * sin(t * 1.4 + i)
      h.scale.setScalar(solved ? 3.8 + 0.35 * sin(t * 1.7 + i) : 2.1)
    }

    saulFish.visible = found.has(3)
    if (saulFish.visible) {
      const a = t * 1.35
      saulFish.position.set(
        sites[3][0] + cos(a) * 0.82,
        1.82 + 0.16 * sin(a * 2.1),
        sites[3][1] + sin(a) * 0.56,
      )
      saulFish.rotation.y = -a + PI / 2
      saulFish.rotation.z = 0.12 * sin(a * 3)
      saulFishGlow.material.opacity = 0.34 + 0.12 * sin(t * 3.2)
    }

    for (let i = 0; i < particlePool.length; i++) {
      const pt = particlePool[i]
      const [sx, sz] = sites[pt.station]
      const solved = found.has(pt.station)
      const distSq = (sx - p.x) ** 2 + (sz - p.z) ** 2
      if (distSq > 1600 || (!solved && i % 3 !== 0)) {
        dummy.position.set(0, -40, 0)
        dummy.scale.setScalar(0.001)
        dummy.updateMatrix()
        stationParticles.setMatrixAt(i, dummy.matrix)
        continue
      }
      const life = (t * pt.speed + pt.phase) % 1
      let px = sx,
        py = 1.0,
        pz = sz,
        sc = solved ? 1.15 : 0.72
      if (pt.station === 1) {
        // Elena: falling storm droplets under clothesline, rising luminous rain-notes once solved
        px = sx + cos(pt.angle) * pt.radius * 0.9
        pz = sz + sin(pt.angle) * 0.45
        py = solved ? 0.6 + life * 2.5 : 2.2 - life * 1.9
        sc *= sin(life * PI) * 0.85
      } else if (pt.station === 2) {
        // Inés: rising golden dew droplets from begonias
        px = sx + cos(pt.angle + t * 0.3) * pt.radius * 1.2
        pz = sz + 0.35 + sin(pt.angle) * 0.55
        py = 0.55 + life * (solved ? 2.1 : 1.1)
        sc *= sin(life * PI)
      } else if (pt.station === 3) {
        // Saúl: parabolic golden anvil sparks
        const r = life * (solved ? 1.5 : 0.9)
        px = sx + cos(pt.angle + t * 0.6) * r
        pz = sz + sin(pt.angle + t * 0.6) * r * 0.75
        py = 1.08 + 1.35 * life * (1 - life) * (solved ? 2.2 : 1.2)
        sc *= (1 - life) * 0.95
      } else if (pt.station === 4) {
        // Tomasa: horizontal sea breeze motes streaming past the clothesline
        px = sx - 2.2 + life * 4.4
        py = 1.35 + 0.45 * sin(life * PI * 2 + pt.angle) + (solved ? 0.45 : 0)
        pz = sz + sin(pt.angle) * 0.9
        sc *= sin(life * PI) * 0.9
      } else {
        // Jacinta: cool luminous ice mist curling upward from the cedar chest
        px = sx + cos(pt.angle + t * 0.5) * (0.25 + life * 0.85)
        pz = sz + sin(pt.angle + t * 0.5) * (0.25 + life * 0.65)
        py = 1.15 + life * (solved ? 2.2 : 1.25)
        sc *= sin(life * PI) * 1.15
      }
      dummy.position.set(px, py, pz)
      dummy.rotation.set(t * 2 + i, t * 1.5, 0)
      dummy.scale.setScalar(Math.max(0.01, sc))
      dummy.updateMatrix()
      stationParticles.setMatrixAt(i, dummy.matrix)
    }
    stationParticles.instanceMatrix.needsUpdate = true

    // 6. Rocking chairs & spinning weathervanes
    for (const r of rockers) {
      r.g.rotation.x = 0.065 * sin(t * 1.45 + r.phase)
    }
    const tomasaSolved = found.has(4)
    for (const v of vanes) {
      const target = v.m.userData.spinner || v.m
      if (v.tomasa && tomasaSolved) {
        target.rotation.y = angleLerp(target.rotation.y, 0.22 * sin(t * 1.8), 0.08)
      } else {
        target.rotation.y =
          (v.tomasa ? t * 1.65 : t * 0.45) + 0.55 * sin(t * 0.85 + v.phase)
      }
    }

    // 7. Caribbean Wildlife: Soaring & Perched Herons + Leaping River Fish
    for (const sh of soaringHerons) {
      const a = t * sh.speed + sh.phase
      const nx = sh.cx + cos(a) * sh.rx
      const nz = sh.cz + sin(a) * sh.rz
      const dx = -sin(a) * sh.rx * sh.speed
      const dz = cos(a) * sh.rz * sh.speed
      sh.h.position.set(nx, sh.y + sin(a * 2.0) * 1.1, nz)
      sh.h.rotation.y = atan2(dx, dz)
      sh.h.rotation.z = -0.18 * cos(a)
      if (sh.h.userData.wings) {
        const flap = sin(t * 4.2 + sh.phase) * 0.38
        sh.h.userData.wings[0].rotation.z = flap
        sh.h.userData.wings[1].rotation.z = -flap
      }
    }
    for (const ph of perchedHerons) {
      ph.h.rotation.y = ph.baseYaw + 0.24 * sin(t * 0.55 + ph.phase)
      if (ph.h.userData.head) {
        ph.h.userData.head.rotation.y = 0.35 * sin(t * 0.85 + ph.phase)
      }
    }
    for (const lf of leapingFish) {
      const cyc = (t + lf.offset) % lf.period
      const leapDur = 1.15
      if (cyc < leapDur) {
        const u = cyc / leapDur
        lf.fish.visible = true
        const x = lf.x + (u - 0.5) * 2.2
        const y = -0.18 + 1.48 * 4 * u * (1 - u)
        lf.fish.position.set(x, y, lf.z)
        lf.fish.rotation.z = (0.5 - u) * 1.55
        lf.fish.rotation.y = 0.1 * sin(t * 14)
        lf.ripple.material.opacity = 0
      } else if (cyc < leapDur + 1.5) {
        lf.fish.visible = false
        const ru = (cyc - leapDur) / 1.5
        lf.ripple.position.set(lf.x + 1.1, -0.09, lf.z)
        lf.ripple.scale.setScalar(1 + ru * 4.2)
        lf.ripple.material.opacity = (1 - ru) * 0.55
      } else {
        lf.fish.visible = false
        lf.ripple.material.opacity = 0
      }
    }
  }

  return { update, pulse }
}
