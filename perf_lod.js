import * as T from 'three'

const { sin, cos, abs, hypot, PI } = Math

// Canonical palettes matching blender_lib/personas/reparto.py (Época I + saga fallback)
const VILLAGER_PALETTES = {
  viajero: {
    skin: 0xae6241,
    shirt: 0xffedc3,
    bottom: 0x264250,
    hair: 0x251716,
    accent: 0xb1321f,
    female: false,
    headwear: 'none',
  },
  elena: {
    skin: 0x743820,
    shirt: 0xfff3db,
    bottom: 0x237778,
    hair: 0x221516,
    accent: 0xef9a23,
    female: true,
    headwear: 'turban',
  },
  ines: {
    skin: 0xbd7151,
    shirt: 0xffce62,
    bottom: 0xa43332,
    hair: 0x472629,
    accent: 0xfff3dd,
    female: true,
    headwear: 'flower',
  },
  saul: {
    skin: 0x935137,
    shirt: 0x80ac9f,
    bottom: 0x303743,
    hair: 0x453a34,
    accent: 0x774027,
    female: false,
    headwear: 'none',
  },
  tomasa: {
    skin: 0x864228,
    shirt: 0xf3b8a0,
    bottom: 0x22476b,
    hair: 0x281a23,
    accent: 0xb62436,
    female: true,
    headwear: 'turban',
  },
  jacinta: {
    skin: 0xab6c4a,
    shirt: 0xbc6742,
    bottom: 0x693753,
    hair: 0xa29b8b,
    accent: 0xf6d297,
    female: true,
    headwear: 'flower',
  },
  remero: {
    skin: 0x693021,
    shirt: 0xfff4da,
    bottom: 0x81401e,
    hair: 0x211b20,
    accent: 0x204e55,
    female: false,
    headwear: 'hat',
    hatColor: 0xedb862,
    hatBand: 0x261619,
  },
  alfarera: {
    skin: 0xd79562,
    shirt: 0x37867e,
    bottom: 0x873349,
    hair: 0x452a21,
    accent: 0xf2cb59,
    female: true,
    headwear: 'braid',
  },
  melchor: {
    skin: 0x9b6040,
    shirt: 0x203052,
    bottom: 0x192238,
    hair: 0xd8dce4,
    accent: 0xd99b38,
    female: false,
    headwear: 'hat',
    hatColor: 0x1c2a48,
    hatBand: 0xd99b38,
  },
  candelaria: {
    skin: 0x85482c,
    shirt: 0xf7e7c4,
    bottom: 0x8d3f2b,
    hair: 0x2d1b18,
    accent: 0x1a7a78,
    female: true,
    headwear: 'turban',
  },
  amparo: {
    skin: 0x9e5c3e,
    shirt: 0xf3e7ce,
    bottom: 0x1b4a50,
    hair: 0x2e2629,
    accent: 0x1f6b64,
    female: true,
    headwear: 'bun',
  },
  mateo: {
    skin: 0xab6847,
    shirt: 0xf2ead8,
    bottom: 0x273444,
    hair: 0x32221d,
    accent: 0x2a4452,
    female: false,
    headwear: 'none',
  },
  coronel: {
    skin: 0x985b3f,
    shirt: 0xe3d9c3,
    bottom: 0x2d2926,
    hair: 0xb8bec8,
    accent: 0x5a3520,
    female: false,
    headwear: 'none',
  },
  soledad: {
    skin: 0xb4704d,
    shirt: 0xc95f38,
    bottom: 0xa84728,
    hair: 0x281917,
    accent: 0xf2e3c6,
    female: true,
    headwear: 'bun',
  },
  maquinista: {
    skin: 0x88492e,
    shirt: 0x1b2d4a,
    bottom: 0x172236,
    hair: 0x231918,
    accent: 0xbf2826,
    female: false,
    headwear: 'hat',
    hatColor: 0x1b2d4a,
    hatBand: 0xbf2826,
  },
  proyeccionista: {
    skin: 0xc27c57,
    shirt: 0xf7edd8,
    bottom: 0x5a2130,
    hair: 0x4b231b,
    accent: 0xa92431,
    female: true,
    headwear: 'turban',
  },
  archivista: {
    skin: 0xa16143,
    shirt: 0x1a4459,
    bottom: 0x1d4652,
    hair: 0x2b282d,
    accent: 0xdfa43e,
    female: true,
    headwear: 'bun',
  },
  pregonero: {
    skin: 0x7e4128,
    shirt: 0x9a7632,
    bottom: 0x202d38,
    hair: 0x3a373a,
    accent: 0x4a341e,
    female: false,
    headwear: 'hat',
    hatColor: 0x463421,
    hatBand: 0x6e4822,
  },
}

const DEFAULT_PALETTE = {
  skin: 0x9b5d40,
  shirt: 0xf6e6c4,
  bottom: 0x2e5862,
  hair: 0x2c1d1a,
  accent: 0xd98e32,
  female: false,
  headwear: 'none',
}

// Shared proxy geometries (~260–340 tris per character, zero per-instance allocations)
let _proxyGeos = null
function getProxyGeos() {
  if (_proxyGeos) return _proxyGeos

  const head = new T.SphereGeometry(0.104, 7, 5)
  const hairCap = new T.SphereGeometry(0.112, 7, 4, 0, PI * 2, 0, PI * 0.6)
  const bun = new T.SphereGeometry(0.068, 6, 4)
  const braid = new T.CylinderGeometry(0.044, 0.028, 0.34, 5)
  const flower = new T.OctahedronGeometry(0.032, 0)
  const turban = new T.CylinderGeometry(0.116, 0.124, 0.098, 7)
  const turbanKnot = new T.SphereGeometry(0.044, 5, 4)
  const hatBrim = new T.CylinderGeometry(0.285, 0.305, 0.022, 8)
  const hatCrown = new T.CylinderGeometry(0.106, 0.142, 0.132, 7)

  const torsoMale = new T.CylinderGeometry(0.172, 0.144, 0.52, 7)
  const torsoFemale = new T.CylinderGeometry(0.152, 0.122, 0.45, 7)
  const skirt = new T.CylinderGeometry(0.132, 0.268, 0.72, 8)
  const sash = new T.CylinderGeometry(0.15, 0.156, 0.085, 7)

  // Arms and legs translated so their top end sits cleanly at the joint pivot (y = 0)
  const arm = new T.CylinderGeometry(0.043, 0.034, 0.52, 6)
  arm.translate(0, -0.26, 0)
  const leg = new T.CylinderGeometry(0.062, 0.044, 0.85, 6)
  leg.translate(0, -0.425, 0)

  _proxyGeos = {
    head,
    hairCap,
    bun,
    braid,
    flower,
    turban,
    turbanKnot,
    hatBrim,
    hatCrown,
    torsoMale,
    torsoFemale,
    skirt,
    sash,
    arm,
    leg,
  }
  return _proxyGeos
}

const _matCache = new Map()
function getProxyMat(hex) {
  if (_matCache.has(hex)) return _matCache.get(hex)
  const m = new T.MeshStandardMaterial({
    color: hex,
    roughness: 0.78,
    metalness: 0.03,
    envMapIntensity: 0.55,
  })
  _matCache.set(hex, m)
  return m
}

/**
 * Lightweight (~260–340 tris) stylized articulated Caribbean villager proxy.
 * Matches canonical character colors & silhouettes from reparto.py, facing -Z
 * identically to modelos.js inhabitant().
 */
export function createVillagerProxy(name, size = 1) {
  const pal = VILLAGER_PALETTES[name] || DEFAULT_PALETTE
  const geos = getProxyGeos()

  const skinMat = getProxyMat(pal.skin)
  const shirtMat = getProxyMat(pal.shirt)
  const bottomMat = getProxyMat(pal.bottom)
  const hairMat = getProxyMat(pal.hair)
  const accentMat = getProxyMat(pal.accent)

  const root = new T.Group()
  root.name = `proxy_${name || 'villager'}`
  root.scale.setScalar(size)

  const body = new T.Group()
  root.add(body)

  // Legs pivoted at hips (y = 0.878)
  const legs = []
  for (const k of [-1, 1]) {
    const legPivot = new T.Group()
    legPivot.position.set(k * 0.095, 0.878, 0)
    const legMesh = new T.Mesh(geos.leg, pal.female ? skinMat : bottomMat)
    legMesh.receiveShadow = true
    legPivot.add(legMesh)
    body.add(legPivot)
    legs.push(legPivot)
  }

  // Torso pivoted at waist (y = 0.93)
  const torso = new T.Group()
  torso.position.set(0, 0.93, 0)
  body.add(torso)

  const chestMesh = new T.Mesh(pal.female ? geos.torsoFemale : geos.torsoMale, shirtMat)
  chestMesh.position.y = pal.female ? 0.255 : 0.26
  chestMesh.receiveShadow = true
  torso.add(chestMesh)

  if (pal.female) {
    const skirtMesh = new T.Mesh(geos.skirt, bottomMat)
    skirtMesh.position.y = -0.25
    skirtMesh.receiveShadow = true
    torso.add(skirtMesh)
  } else {
    const sashMesh = new T.Mesh(geos.sash, accentMat)
    sashMesh.position.y = 0.01
    torso.add(sashMesh)
  }

  // Arms pivoted at shoulders (y = 1.36)
  const arms = []
  const shoulderX = pal.female ? 0.19 : 0.212
  for (const k of [-1, 1]) {
    const armPivot = new T.Group()
    armPivot.position.set(k * shoulderX, 0.43, 0)
    armPivot.rotation.z = k * 0.105
    const armMesh = new T.Mesh(geos.arm, pal.female ? skinMat : shirtMat)
    armMesh.receiveShadow = true
    armPivot.add(armMesh)
    torso.add(armPivot)
    arms.push(armPivot)
  }

  // Head pivoted at neck (y = 1.464 -> local y = 0.534 on torso)
  const head = new T.Group()
  head.position.set(0, 0.534, 0)
  torso.add(head)

  const skull = new T.Mesh(geos.head, skinMat)
  skull.position.y = 0.145
  skull.scale.set(0.95, 1.08, 1.0)
  skull.receiveShadow = true
  head.add(skull)

  // Hair cap tilted slightly back (+Z is back of head, -Z is face)
  const hair = new T.Mesh(geos.hairCap, hairMat)
  hair.position.set(0, 0.165, 0.014)
  hair.rotation.x = 0.22
  head.add(hair)

  if (pal.headwear === 'turban') {
    const wrap = new T.Mesh(geos.turban, accentMat)
    wrap.position.set(0, 0.225, 0.008)
    wrap.rotation.x = 0.16
    head.add(wrap)
    const knot = new T.Mesh(geos.turbanKnot, accentMat)
    knot.position.set(0, 0.255, -0.095)
    head.add(knot)
  } else if (pal.headwear === 'hat') {
    const hatMat = getProxyMat(pal.hatColor || 0xedb862)
    const brim = new T.Mesh(geos.hatBrim, hatMat)
    brim.position.set(0, 0.222, 0)
    brim.receiveShadow = true
    const crown = new T.Mesh(geos.hatCrown, hatMat)
    crown.position.set(0, 0.288, 0)
    head.add(brim, crown)
  } else if (pal.headwear === 'flower') {
    const bunMesh = new T.Mesh(geos.bun, hairMat)
    bunMesh.position.set(0, 0.14, 0.112)
    const blossom = new T.Mesh(geos.flower, getProxyMat(0xe83756))
    blossom.position.set(0.088, 0.215, -0.048)
    head.add(bunMesh, blossom)
  } else if (pal.headwear === 'braid') {
    const braidMesh = new T.Mesh(geos.braid, hairMat)
    braidMesh.position.set(0, 0.01, 0.112)
    braidMesh.rotation.x = 0.12
    head.add(braidMesh)
  } else if (pal.headwear === 'bun') {
    const bunMesh = new T.Mesh(geos.bun, hairMat)
    bunMesh.position.set(0, 0.145, 0.112)
    head.add(bunMesh)
  }

  function setPose(walk = 0, moving = false, t = 0) {
    body.position.y = moving ? abs(sin(walk)) * 0.045 : 0
    if (moving) {
      const s0 = sin(walk)
      const s1 = sin(walk + PI)
      legs[0].rotation.x = 0.36 * s0 + 0.04
      legs[1].rotation.x = 0.36 * s1 + 0.04
      arms[0].rotation.x = -legs[0].rotation.x * 0.72
      arms[1].rotation.x = -legs[1].rotation.x * 0.72
      torso.rotation.y = 0.055 * s0
      torso.rotation.z = 0.02 * sin(t * 1.2)
      head.rotation.y = -torso.rotation.y
    } else {
      legs[0].rotation.x = 0
      legs[1].rotation.x = 0
      arms[0].rotation.x = 0.12 * sin(t * 1.4)
      arms[1].rotation.x = -0.1 * sin(t * 1.4 + 0.8)
      torso.rotation.y = 0.024 * sin(t * 1.3)
      torso.rotation.z = 0.022 * sin(t * 1.1)
      head.rotation.y = 0.14 * sin(t * 0.9)
    }
  }

  return { root, setPose }
}

// ============================================================================
// Spatial Instanced Batching & Distance-Adaptive LOD (TileLOD)
// ============================================================================

const _camPos = new T.Vector3()
const _tmpPos = new T.Vector3()
const _tmpQuat = new T.Quaternion()
const _tmpScale = new T.Vector3()

/**
 * Keeps its transform at world origin (0,0,0) so child InstancedMesh matrices
 * stay 100% world-space (preserving game.js shade() wp/triplanar/wind shaders),
 * while computing horizontal XZ camera distance against the tile's true center.
 */
class SpatialTileLOD extends T.LOD {
  constructor(centerX, centerZ) {
    super()
    this._cx = centerX
    this._cz = centerZ
    this.frustumCulled = false
  }

  update(camera) {
    const levels = this.levels
    if (levels.length <= 1) return
    _camPos.setFromMatrixPosition(camera.matrixWorld)
    const dist = hypot(_camPos.x - this._cx, _camPos.z - this._cz) / (camera.zoom || 1)
    levels[0].object.visible = true
    let i = 1
    const l = levels.length
    for (; i < l; i++) {
      let levelDist = levels[i].distance
      if (levels[i].object.visible) {
        levelDist -= levelDist * levels[i].hysteresis
      }
      if (dist >= levelDist) {
        levels[i - 1].object.visible = false
        levels[i].object.visible = true
      } else {
        break
      }
    }
    this._currentLevel = i - 1
    for (; i < l; i++) {
      levels[i].object.visible = false
    }
  }
}

// Merge small non-indexed BufferGeometries with matching shade() attributes:
// position, normal, uv, color, materialKind.
function mergeStyledParts(parts) {
  let totalVerts = 0
  for (const p of parts) totalVerts += p.geo.attributes.position.count
  const pos = new Float32Array(totalVerts * 3)
  const nrm = new Float32Array(totalVerts * 3)
  const uv = new Float32Array(totalVerts * 2)
  const col = new Float32Array(totalVerts * 3)
  const kind = new Float32Array(totalVerts)

  let offset = 0
  for (const { geo, color, matKind, yShade = 0 } of parts) {
    const pAttr = geo.attributes.position
    const nAttr = geo.attributes.normal
    const uAttr = geo.attributes.uv
    const count = pAttr.count
    let minY = Infinity
    let maxY = -Infinity
    if (yShade) {
      for (let i = 0; i < count; i++) {
        const y = pAttr.getY(i)
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
    const spanY = Math.max(0.01, maxY - minY)
    for (let i = 0; i < count; i++) {
      const vi = offset + i
      pos[vi * 3] = pAttr.getX(i)
      pos[vi * 3 + 1] = pAttr.getY(i)
      pos[vi * 3 + 2] = pAttr.getZ(i)
      nrm[vi * 3] = nAttr ? nAttr.getX(i) : 0
      nrm[vi * 3 + 1] = nAttr ? nAttr.getY(i) : 1
      nrm[vi * 3 + 2] = nAttr ? nAttr.getZ(i) : 0
      uv[vi * 2] = uAttr ? uAttr.getX(i) : 0.5
      uv[vi * 2 + 1] = uAttr ? uAttr.getY(i) : 0.5
      const shade = yShade ? 1 - yShade * 0.5 + yShade * ((pAttr.getY(i) - minY) / spanY) : 1
      col[vi * 3] = Math.min(1, color[0] * shade)
      col[vi * 3 + 1] = Math.min(1, color[1] * shade)
      col[vi * 3 + 2] = Math.min(1, color[2] * shade)
      kind[vi] = matKind
    }
    offset += count
    geo.dispose()
  }

  const out = new T.BufferGeometry()
  out.setAttribute('position', new T.BufferAttribute(pos, 3))
  out.setAttribute('normal', new T.BufferAttribute(nrm, 3))
  out.setAttribute('uv', new T.BufferAttribute(uv, 2))
  out.setAttribute('color', new T.BufferAttribute(col, 3))
  out.setAttribute('materialKind', new T.BufferAttribute(kind, 1))
  out.computeBoundingBox()
  out.computeBoundingSphere()
  return out
}

function sampleTreeStats(srcGeo) {
  if (!srcGeo.boundingBox) srcGeo.computeBoundingBox()
  const bb = srcGeo.boundingBox
  const pAttr = srcGeo.attributes.position
  const cAttr = srcGeo.attributes.color
  const kAttr = srcGeo.attributes.materialKind
  const trunk = [0, 0, 0, 0]
  const crown = [0, 0, 0, 0]
  let cX = 0,
    cY = 0,
    cZ = 0,
    cMinY = Infinity,
    cMaxY = -Infinity

  for (let i = 0; i < pAttr.count; i++) {
    const mk = kAttr ? kAttr.getX(i) : 0
    const y = pAttr.getY(i)
    const r = cAttr ? cAttr.getX(i) : 0.25
    const g = cAttr ? cAttr.getY(i) : 0.35
    const b = cAttr ? cAttr.getZ(i) : 0.15
    if (mk > 6.5) {
      crown[0] += r
      crown[1] += g
      crown[2] += b
      crown[3]++
      cX += pAttr.getX(i)
      cY += y
      cZ += pAttr.getZ(i)
      if (y < cMinY) cMinY = y
      if (y > cMaxY) cMaxY = y
    } else {
      trunk[0] += r
      trunk[1] += g
      trunk[2] += b
      trunk[3]++
    }
  }
  const nT = Math.max(1, trunk[3])
  const nC = Math.max(1, crown[3])
  return {
    bb,
    trunkColor: [trunk[0] / nT, trunk[1] / nT, trunk[2] / nT],
    crownColor: [crown[0] / nC, crown[1] / nC, crown[2] / nC],
    crownCenter: [cX / nC, cY / nC, cZ / nC],
    crownMinY: Number.isFinite(cMinY) ? cMinY : bb.max.y * 0.55,
    crownMaxY: Number.isFinite(cMaxY) ? cMaxY : bb.max.y,
  }
}

const _treeLodCache = new Map()
function getTreeLodGeometry(srcGeo, name) {
  if (_treeLodCache.has(name)) return _treeLodCache.get(name)
  const st = sampleTreeStats(srcGeo)
  const { bb, trunkColor, crownColor, crownCenter, crownMinY, crownMaxY } = st
  const spanX = bb.max.x - bb.min.x
  const spanZ = bb.max.z - bb.min.z
  const radiusXZ = Math.max(1.2, (spanX + spanZ) * 0.25)
  const parts = []

  if (name.startsWith('palma_')) {
    // Slender curved 2-segment palm trunk reaching exact crownCenter (~32 tris)
    const topX = crownCenter[0]
    const topY = Math.max(bb.max.y * 0.72, crownMinY + (crownMaxY - crownMinY) * 0.45)
    const topZ = crownCenter[2]
    const midX = topX * 0.36
    const midY = topY * 0.52
    const midZ = topZ * 0.36

    const segA = new T.CylinderGeometry(0.16, 0.24, hypot(midX, midY, midZ), 5, 1, true).toNonIndexed()
    segA.translate(0, hypot(midX, midY, midZ) * 0.5, 0)
    const qA = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      new T.Vector3(midX, midY, midZ).normalize(),
    )
    segA.applyQuaternion(qA)
    parts.push({ geo: segA, color: trunkColor, matKind: 0, yShade: 0.25 })

    const dxB = topX - midX,
      dyB = topY - midY,
      dzB = topZ - midZ
    const lenB = hypot(dxB, dyB, dzB)
    const segB = new T.CylinderGeometry(0.11, 0.16, lenB, 5, 1, true).toNonIndexed()
    segB.translate(0, lenB * 0.5, 0)
    const qB = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      new T.Vector3(dxB, dyB, dzB).normalize(),
    )
    segB.applyQuaternion(qB)
    segB.translate(midX, midY, midZ)
    parts.push({ geo: segB, color: trunkColor, matKind: 0, yShade: 0.25 })

    // 8 arched double-sided diamond palm fronds (~32 tris) + crown core (~20 tris)
    const frondLen = Math.max(1.5, radiusXZ * 0.96)
    const frondW = frondLen * 0.24
    const fPos = []
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + (i % 2) * 0.12
      const ca = cos(a),
        sa = sin(a)
      const px = -sa * frondW,
        pz = ca * frondW
      const archLift = (i % 2 === 0 ? 0.55 : 0.28) * (crownMaxY - topY + 0.55)
      const dropY = -0.38 * (crownMaxY - crownMinY)
      const x0 = topX,
        y0 = topY,
        z0 = topZ
      const xm = topX + ca * frondLen * 0.52,
        ym = topY + archLift,
        zm = topZ + sa * frondLen * 0.52
      const xt = topX + ca * frondLen,
        yt = topY + dropY,
        zt = topZ + sa * frondLen
      // Inner half (2 tris)
      fPos.push(x0, y0, z0, xm + px, ym, zm + pz, xm, ym + 0.14, zm)
      fPos.push(x0, y0, z0, xm, ym + 0.14, zm, xm - px, ym, zm - pz)
      // Outer drooping tip (2 tris)
      fPos.push(xm + px, ym, zm + pz, xt, yt, zt, xm, ym + 0.14, zm)
      fPos.push(xm, ym + 0.14, zm, xt, yt, zt, xm - px, ym, zm - pz)
    }
    const frondGeo = new T.BufferGeometry()
    frondGeo.setAttribute('position', new T.Float32BufferAttribute(fPos, 3))
    frondGeo.computeVertexNormals()
    parts.push({ geo: frondGeo, color: crownColor, matKind: 7, yShade: 0.42 })

    const heart = new T.IcosahedronGeometry(radiusXZ * 0.34, 0)
    heart.scale(1.0, 0.58, 1.0)
    heart.translate(topX, topY + 0.12, topZ)
    parts.push({ geo: heart, color: crownColor, matKind: 7, yShade: 0.36 })
  } else {
    // Wide layered Caribbean flamboyán umbrella canopy (~70–90 tris total)
    const trunkH = Math.max(2.2, crownMinY + (crownMaxY - crownMinY) * 0.32)
    const trunk = new T.CylinderGeometry(0.22, 0.36, trunkH, 5, 1, true).toNonIndexed()
    trunk.translate(crownCenter[0] * 0.2, trunkH * 0.5, crownCenter[2] * 0.2)
    parts.push({ geo: trunk, color: trunkColor, matKind: 0, yShade: 0.2 })

    const canopyH = Math.max(1.2, (crownMaxY - crownMinY) * 0.48)
    const cy = crownMinY + (crownMaxY - crownMinY) * 0.54

    // Central wide umbrella crown (20 tris)
    const cMain = new T.IcosahedronGeometry(1, 0)
    cMain.scale(radiusXZ * 0.94, canopyH * 0.72, radiusXZ * 0.92)
    cMain.translate(crownCenter[0], cy + canopyH * 0.12, crownCenter[2])
    parts.push({ geo: cMain, color: crownColor, matKind: 7, yShade: 0.45 })

    // Two asymmetric sunlit sub-crowns for organic painterly silhouette (40 tris)
    const cLeft = new T.IcosahedronGeometry(1, 0)
    cLeft.scale(radiusXZ * 0.68, canopyH * 0.58, radiusXZ * 0.64)
    cLeft.translate(crownCenter[0] - radiusXZ * 0.42, cy - canopyH * 0.08, crownCenter[2] + radiusXZ * 0.22)
    parts.push({ geo: cLeft, color: crownColor, matKind: 7, yShade: 0.45 })

    const cRight = new T.IcosahedronGeometry(1, 0)
    cRight.scale(radiusXZ * 0.64, canopyH * 0.54, radiusXZ * 0.68)
    cRight.translate(crownCenter[0] + radiusXZ * 0.38, cy - canopyH * 0.05, crownCenter[2] - radiusXZ * 0.26)
    parts.push({ geo: cRight, color: crownColor, matKind: 7, yShade: 0.45 })
  }

  const lodGeo = mergeStyledParts(parts)
  lodGeo.name = `${name}_lod`
  _treeLodCache.set(name, lodGeo)
  return lodGeo
}

function makeInstancedTile(geo, material, rows, { castShadow, receiveShadow, userData, padRadius = 0.2 }) {
  const m = new T.InstancedMesh(geo, material, rows.length)
  for (let i = 0; i < rows.length; i++) {
    m.setMatrixAt(i, rows[i][0])
    m.setColorAt(i, rows[i][1])
  }
  m.instanceMatrix.needsUpdate = true
  if (m.instanceColor) m.instanceColor.needsUpdate = true
  m.castShadow = castShadow
  m.receiveShadow = receiveShadow
  m.frustumCulled = true
  if (userData) Object.assign(m.userData, userData)
  m.computeBoundingSphere()
  if (m.boundingSphere) m.boundingSphere.radius += padRadius
  return m
}

function thinRows(rows, stride, xzBoost = 1, predicate = null) {
  const out = []
  let kept = 0
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    if (predicate && predicate(row)) {
      out.push(row)
      continue
    }
    if (kept++ % stride === 0) {
      if (xzBoost !== 1) {
        row[0].decompose(_tmpPos, _tmpQuat, _tmpScale)
        _tmpScale.x *= xzBoost
        _tmpScale.z *= xzBoost
        const m = new T.Matrix4().compose(_tmpPos, _tmpQuat, _tmpScale)
        out.push([m, row[1]])
      } else {
        out.push(row)
      }
    }
  }
  return out
}

/**
 * Splits village-wide InstancedMesh batches into spatial XZ grid tiles with
 * exact per-tile computeBoundingSphere(), frustumCulled = true, and seamless
 * distance-adaptive SpatialTileLOD for micro-foliage and far forest canopies.
 *
 * `resolveMaterial(geometry, items)` may return either a `THREE.Material` or
 * `{ material, castShadow, receiveShadow, userData, isTuft, isCone, isBall }`.
 */
export function buildSpatialInstancedBatches(
  batches,
  scene,
  resolveMaterial,
  { tileSize = 36, minSplitCount = 12 } = {},
) {
  const created = []

  for (const [g, items] of batches) {
    if (!items || items.length === 0) continue

    const resolved = resolveMaterial(g, items)
    const isMatDirect = Boolean(resolved && resolved.isMaterial)
    const material = isMatDirect ? resolved : resolved.material
    const name = g.name || ''

    const isTuft =
      (!isMatDirect && Boolean(resolved.isTuft)) ||
      (!name && !g.index && g.attributes.position && g.attributes.position.count === 48)
    const isCone =
      (!isMatDirect && Boolean(resolved.isCone)) ||
      (!name && g.type === 'CylinderGeometry' && g.parameters && g.parameters.radialSegments === 7)
    const isBall =
      (!isMatDirect && Boolean(resolved.isBall)) || (!name && g.type === 'DodecahedronGeometry')

    const castShadow =
      !isMatDirect && resolved.castShadow !== undefined
        ? resolved.castShadow
        : !isTuft && !name.startsWith('canto_')
    const receiveShadow =
      !isMatDirect && resolved.receiveShadow !== undefined ? resolved.receiveShadow : true
    const userData = !isMatDirect && resolved.userData ? resolved.userData : null

    const isMicroClutter = isTuft || isCone || isBall
    const isRiverStone = name === 'canto_rodado_mediano' || name === 'canto_rodado_grande'
    const isSmallProp =
      name === 'maceta_terracota_begonia' || name === 'cesto_palma_frutas' || name === 'tinaja_barro'
    const isFarFlamboyan = name.startsWith('flamboyan_') && name !== 'flamboyan_plaza_florido'
    const isFarPalm = name.startsWith('palma_')
    const isHouse = name.startsWith('casa_')

    const effTile = isMicroClutter ? Math.min(tileSize, 24) : tileSize
    const shouldSplit = items.length >= minSplitCount || (items.length > 1 && isHouse)

    const tiles = new Map()
    if (shouldSplit) {
      for (const row of items) {
        const e = row[0].elements
        const key = Math.floor(e[12] / effTile) + ',' + Math.floor(e[14] / effTile)
        let bucket = tiles.get(key)
        if (!bucket) {
          bucket = []
          tiles.set(key, bucket)
        }
        bucket.push(row)
      }
    } else {
      tiles.set('all', items)
    }

    const padRadius = isMicroClutter || isFarFlamboyan || isFarPalm ? 0.4 : 0.15
    const tileCfg = { castShadow, receiveShadow, userData, padRadius }

    for (const sectorItems of tiles.values()) {
      const hiMesh = makeInstancedTile(g, material, sectorItems, tileCfg)

      // Compute horizontal center of this tile for smooth distance LOD
      let sx = 0,
        sz = 0
      for (let i = 0; i < sectorItems.length; i++) {
        const e = sectorItems[i][0].elements
        sx += e[12]
        sz += e[14]
      }
      const cx = sx / sectorItems.length
      const cz = sz / sectorItems.length

      if (isCone && shouldSplit) {
        // Keep overhead street pennants (y > 2.5) visible at ALL distances; thin/cull tiny ground ferns
        const isPennant = (row) => row[0].elements[13] > 2.5
        const midRows = thinRows(sectorItems, 2, 1.14, isPennant)
        const farRows = sectorItems.filter(isPennant)
        const lod = new SpatialTileLOD(cx, cz)
        lod.addLevel(hiMesh, 0, 0.06)
        const midMesh = makeInstancedTile(g, material, midRows, tileCfg)
        midMesh.visible = false
        lod.addLevel(midMesh, 28, 0.06)
        const farNode = farRows.length ? makeInstancedTile(g, material, farRows, tileCfg) : new T.Group()
        farNode.visible = false
        lod.addLevel(farNode, 50, 0.06)
        scene.add(lod)
        created.push(lod)
      } else if (isTuft && shouldSplit) {
        const midRows = thinRows(sectorItems, 2, 1.18)
        const lod = new SpatialTileLOD(cx, cz)
        lod.addLevel(hiMesh, 0, 0.06)
        const midMesh = makeInstancedTile(g, material, midRows, tileCfg)
        midMesh.visible = false
        lod.addLevel(midMesh, 28, 0.06)
        const empty = new T.Group()
        empty.visible = false
        lod.addLevel(empty, 52, 0.06)
        scene.add(lod)
        created.push(lod)
      } else if (isBall && shouldSplit) {
        const lod = new SpatialTileLOD(cx, cz)
        lod.addLevel(hiMesh, 0, 0.06)
        const empty = new T.Group()
        empty.visible = false
        lod.addLevel(empty, 36, 0.06)
        scene.add(lod)
        created.push(lod)
      } else if (isRiverStone && shouldSplit) {
        const midRows = thinRows(sectorItems, 2, 1.08)
        const lod = new SpatialTileLOD(cx, cz)
        lod.addLevel(hiMesh, 0, 0.06)
        const midMesh = makeInstancedTile(g, material, midRows, tileCfg)
        midMesh.visible = false
        lod.addLevel(midMesh, 34, 0.06)
        const empty = new T.Group()
        empty.visible = false
        lod.addLevel(empty, 64, 0.06)
        scene.add(lod)
        created.push(lod)
      } else if (isSmallProp && shouldSplit) {
        const lod = new SpatialTileLOD(cx, cz)
        lod.addLevel(hiMesh, 0, 0.06)
        const empty = new T.Group()
        empty.visible = false
        lod.addLevel(empty, 50, 0.06)
        scene.add(lod)
        created.push(lod)
      } else if ((isFarFlamboyan || isFarPalm) && shouldSplit && g.hasAttribute('color')) {
        const lodGeo = getTreeLodGeometry(g, name)
        const lodMesh = makeInstancedTile(lodGeo, material, sectorItems, tileCfg)
        lodMesh.visible = false
        const lod = new SpatialTileLOD(cx, cz)
        lod.addLevel(hiMesh, 0, 0.06)
        lod.addLevel(lodMesh, isFarFlamboyan ? 30 : 34, 0.06)
        scene.add(lod)
        created.push(lod)
      } else {
        scene.add(hiMesh)
        created.push(hiMesh)
      }
    }
  }

  return created
}
