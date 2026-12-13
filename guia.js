import * as T from 'three'
import { bloom } from './encantos.js'

// Reverse breadth-first search on a half-metre grid. The source is the whole interaction radius.
export function guide(scene, obstacles) {
  const width = 261,
    height = 241,
    total = width * height
  const ix = (x, z) => Math.round(x * 2 + 130) + width * Math.round(z * 2 + 120)
  const px = (i) => ((i % width) - 130) * 0.5,
    pz = (i) => (Math.floor(i / width) - 120) * 0.5
  const wall = new Uint8Array(total),
    to = new Int32Array(total),
    q = new Int32Array(total)
  for (let i = 0; i < total; i++)
    if (Math.abs(pz(i) - 21) < 4.59 && [-43, 0, 43].every((x) => Math.abs(px(i) - x) > 1))
      wall[i] = 1
  for (let [x, z, a, b] of obstacles) {
    for (let i = Math.max(-130, Math.ceil((x - a) * 2)); i <= Math.min(130, (x + a) * 2); i++)
      for (let j = Math.max(-120, Math.ceil((z - b) * 2)); j <= Math.min(120, (z + b) * 2); j++)
        wall[ix(i / 2, j / 2)] = 1
  }
  let prev = '',
    show = true

  // Sculpted mini-butterfly wings (forewing + hindwing silhouette) for fluttering golden spirit trail
  function makeWingGeometry(side) {
    const sh = new T.Shape()
    sh.moveTo(0, 0.02)
    sh.bezierCurveTo(side * 0.06, 0.095, side * 0.145, 0.08, side * 0.13, 0.005)
    sh.bezierCurveTo(side * 0.115, -0.02, side * 0.065, -0.025, side * 0.085, -0.055)
    sh.bezierCurveTo(side * 0.095, -0.095, side * 0.045, -0.105, 0, -0.05)
    sh.closePath()
    const g = new T.ShapeGeometry(sh, 7)
    g.rotateX(-Math.PI / 2)
    return g
  }

  const MAX = 32
  const wingMat = new T.MeshBasicMaterial({
    color: 0xffe469,
    transparent: true,
    opacity: 0.92,
    side: T.DoubleSide,
  })
  const leftWings = new T.InstancedMesh(makeWingGeometry(-1), wingMat, MAX)
  const rightWings = new T.InstancedMesh(makeWingGeometry(1), wingMat, MAX)

  // Soft additive firefly glow halos paired with each fluttering spirit butterfly
  const glowMat = new T.MeshBasicMaterial({
    map: bloom,
    color: 0xffc942,
    transparent: true,
    opacity: 0.56,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const glowGeo = new T.PlaneGeometry(0.46, 0.46)
  glowGeo.rotateX(-Math.PI / 2)
  const glows = new T.InstancedMesh(glowGeo, glowMat, MAX)

  leftWings.frustumCulled = rightWings.frustumCulled = glows.frustumCulled = false
  scene.add(leftWings, rightWings, glows)

  const dummy = new T.Object3D()
  const glowDummy = new T.Object3D()

  function route(p, target, t) {
    leftWings.count = rightWings.count = glows.count = 0
    if (!target || !show) return
    const [x, z, , radius = 2.4] = target,
      hash = x + ',' + z
    if (prev !== hash) {
      prev = hash
      to.fill(-1)
      let l = 0,
        n = 0
      for (let i = 0; i < total; i++)
        if (!wall[i] && Math.hypot(px(i) - x, pz(i) - z) < radius) {
          to[i] = i
          q[n++] = i
        }
      while (l < n) {
        let v = q[l++]
        for (let d of [-width, -1, 1, width, -width - 1, -width + 1, width - 1, width + 1]) {
          let i = v + d
          if (i < 0 || i >= total || wall[i] || to[i] !== -1 || Math.abs(px(v) - px(i)) > 0.51)
            continue
          if (
            Math.abs(d) > 1 &&
            Math.abs(d) !== width &&
            (wall[ix(px(v), pz(i))] || wall[ix(px(i), pz(v))])
          )
            continue
          to[i] = v
          q[n++] = i
        }
      }
    }
    let i = ix(p.x, p.z)
    if (to[i] < 0) i = [i - 1, i + 1, i + width, i - width].find((j) => to[j] >= 0)
    if (i === undefined) return

    let count = 0
    for (let k = 0; k < 64 && to[i] !== i && count < MAX; k++) {
      const prevIdx = i
      i = to[i]
      if (k % 2 === 0 || k < 2) continue
      const a = px(i),
        b = pz(i)
      const dx = a - px(prevIdx),
        dz = b - pz(prevIdx)
      const len = Math.hypot(dx, dz) || 1
      const yaw = Math.atan2(dx, dz)
      // Organic undulating ribbon drift perpendicular to path heading
      const perpX = -dz / len,
        perpZ = dx / len
      const ribbonPhase = t * 2.5 - k * 0.42
      const drift = Math.sin(ribbonPhase) * 0.14
      const wx = a + perpX * drift
      const wz = b + perpZ * drift
      const wy = 0.48 + 0.14 * Math.sin(t * 3.2 - k * 0.48) + 0.04 * Math.cos(t * 5.1 + k)
      const taper = 1 - (count / MAX) * 0.42
      const sc = (0.9 + 0.24 * Math.sin(t * 2.8 - k * 0.35)) * taper
      const flap = Math.sin(t * 13.5 + k * 0.95) * 0.72 + 0.18

      // Left wing
      dummy.position.set(wx, wy, wz)
      dummy.rotation.set(0.12 * Math.sin(ribbonPhase), yaw, flap, 'YXZ')
      dummy.scale.setScalar(sc)
      dummy.updateMatrix()
      leftWings.setMatrixAt(count, dummy.matrix)

      // Right wing (mirrored flap)
      dummy.rotation.set(0.12 * Math.sin(ribbonPhase), yaw, -flap, 'YXZ')
      dummy.updateMatrix()
      rightWings.setMatrixAt(count, dummy.matrix)

      // Firefly glow halo floating softly at the spirit butterfly
      const gSc = sc * (0.85 + 0.3 * Math.sin(t * 4.6 + k * 0.7))
      glowDummy.position.set(wx, wy - 0.02, wz)
      glowDummy.rotation.set(0, t * 0.6 + k, 0)
      glowDummy.scale.setScalar(gSc)
      glowDummy.updateMatrix()
      glows.setMatrixAt(count, glowDummy.matrix)

      count++
    }
    leftWings.count = rightWings.count = glows.count = count
    leftWings.instanceMatrix.needsUpdate = true
    rightWings.instanceMatrix.needsUpdate = true
    glows.instanceMatrix.needsUpdate = true
  }

  return {
    route,
    toggle() {
      return (show = !show)
    },
  }
}
