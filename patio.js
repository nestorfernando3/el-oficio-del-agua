import * as T from 'three'
import {
  halo,
  fish,
  setFishTime,
  tryGeometry,
  resolveTexture,
  cloneTex,
  fallbackTilesTexture,
} from './encantos.js'

const rows = [
  '    D    ',
  '  *bOa*  ',
  '  b   a  ',
  '  b   a  ',
  '*aObOaOb*',
  '  a   b  ',
  '  a   b  ',
  '  a.O.b  ',
  '    S    ',
]
const { sin, cos, PI, max, min, abs } = Math
const key = (x, z) => z * 9 + x,
  tile = (x, z) => rows[z]?.[x] ?? ' '
const memories = ['el olor del café', 'la voz de tu madre', 'la lluvia en el zinc', 'tu nombre']
const scale = 1.84

function createTideRipple() {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: {
      uProgress: { value: 1 },
      uColor: { value: new T.Color(0x45f2e6) },
    },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec2 vUv;uniform float uProgress;uniform vec3 uColor;
      void main(){
        float r=length(vUv*2.-1.);
        float wave1=exp(-pow((r-uProgress)*14.,2.))*smoothstep(1.,.82,r);
        float wave2=exp(-pow((r-max(0.,uProgress-.15))*11.,2.))*.52;
        float wave3=exp(-pow((r-max(0.,uProgress-.30))*9.,2.))*.26;
        float fade=pow(max(0.,1.-uProgress),1.45);
        float a=(wave1+wave2+wave3)*fade*.85;
        if(a<.004)discard;
        gl_FragColor=vec4(uColor*1.3,a);
      }
    `,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), mat)
  mesh.rotation.x = -PI / 2
  mesh.position.y = -0.42
  mesh.visible = false
  return mesh
}

function createPortalMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    uniforms: { uTime: { value: 0 }, uOpen: { value: 0 } },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec2 vUv;uniform float uTime, uOpen;
      void main(){
        vec2 p=vUv*2.-1.;
        float r=length(p*vec2(1.,0.72));
        float ang=atan(p.y,p.x);
        float swirl=.5+.5*sin(r*10.-uTime*3.2+ang*3.);
        float rays=.5+.5*sin(ang*8.+uTime*1.8);
        vec3 closedCol=mix(vec3(.24,.09,.13),vec3(.12,.06,.11),smoothstep(0.,1.,r));
        vec3 openCol=mix(vec3(1.,.96,.74),vec3(1.,.74,.25),smoothstep(0.,.95,r));
        openCol+=vec3(1.,.9,.55)*swirl*rays*.42;
        vec3 col=mix(closedCol,openCol,uOpen);
        gl_FragColor=vec4(col,mix(.96,.92,uOpen));
      }
    `,
  })
}

export function courtyard({ player, texture, noise, tone, finish, envMap, getTexture, onMemory, onTide }) {
  const s = new T.Scene(),
    cam = new T.OrthographicCamera(-12, 12, 10, -10, 0.2, 90)
  if (envMap) s.environment = envMap

  const light = new T.DirectionalLight(0xffc99e, 1.48)
  light.position.set(5, 9, 5)
  const rim = new T.DirectionalLight(0x88c8ff, 0.55)
  rim.position.set(-6, 5, -7)
  s.add(light, rim, new T.HemisphereLight(0x98d8e6, 0x322650, 0.92))
  s.background = new T.Color(0x0b1026)

  const water = new T.Mesh(
    new T.PlaneGeometry(130, 130),
    new T.ShaderMaterial({
      uniforms: { n: { value: noise }, t: { value: 0 }, tide: { value: 0 } },
      vertexShader: `varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `varying vec3 w;uniform sampler2D n;uniform float t,tide;
 void main(){
 vec2 uv=w.xz*vec2(.057,.14);float a=texture2D(n,uv+vec2(0.,t*.027)).r+texture2D(n,uv.yx*.5-t*.016).r-1.;
 float d=length(w.xz+vec2(0.,2.));
 float ring=.5+.5*sin(d*4.-t+a*3.);
 vec3 col=mix(vec3(.009,.072,.108),vec3(.058,.028,.138),tide);
 vec3 shimmer=mix(vec3(.032,.115,.155),vec3(.095,.052,.195),tide);
 col+=shimmer*(.55+ring*.34+a*1.15)*(1.-smoothstep(1.,17.,d));
 col+=vec3(.28,.14,.05)*exp(-abs(w.x+a*.88)*1.32)*smoothstep(0.,1.,-w.z)*(.6+ring*.3);
 gl_FragColor=vec4(col,1.);}`,
    }),
  )
  water.rotation.x = -PI / 2
  water.position.y = -0.47
  s.add(water)

  const box = new T.BoxGeometry(),
    gem = new T.OctahedronGeometry(),
    circle = new T.TorusGeometry(0.54, 0.056, 6, 40)

  // Hydraulic tile texture + optional PBR normal/roughness maps for courtyard slabs!
  const tileTex =
    resolveTexture(getTexture, 'baldosas_hidraulicas', 1, 1, true) ||
    cloneTex(fallbackTilesTexture(), 1, 1, true)
  const tileNrm = resolveTexture(getTexture, 'baldosas_hidraulicas_nrm', 1, 1, false)
  const tileRgh = resolveTexture(getTexture, 'baldosas_hidraulicas_rgh', 1, 1, false)

  function makeSlabMat(tintHex) {
    return new T.MeshStandardMaterial({
      color: tintHex,
      map: tileTex,
      normalMap: tileNrm,
      normalScale: new T.Vector2(0.55, 0.55),
      roughnessMap: tileRgh,
      roughness: tileRgh ? 0.92 : 0.44,
      metalness: 0.08,
    })
  }
  const slabMats = {
    a: makeSlabMat(0x467e85),
    b: makeSlabMat(0x6b5694),
    s: makeSlabMat(0xb67b54),
  }

  function put(p, g, c, x, y, z, w, h, d, lit = false) {
    let m = new T.Mesh(
      g,
      lit
        ? new T.MeshBasicMaterial({ color: c })
        : new T.MeshStandardMaterial({ color: c, roughness: 0.72, metalness: 0.08 }),
    )
    p.add(m)
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    return m
  }

  const tiles = [],
    clockPointers = []
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 9; i++) {
      let mark = tile(i, j)
      if (mark === ' ') continue
      let g = new T.Group()
      s.add(g)
      g.position.set((i - 4) * scale, 0, (j - 4) * scale)
      const moving = mark === 'a' || mark === 'b',
        c = mark === 'a' ? 0x39e6d8 : mark === 'b' ? 0xbd93ff : 0xffcd67
      const slabMat = mark === 'a' ? slabMats.a : mark === 'b' ? slabMats.b : slabMats.s
      const slab = new T.Mesh(box, slabMat)
      slab.position.set(0, -0.31, 0)
      slab.scale.set(1.73, 0.58, 1.73)
      g.add(slab)
      // Carved luminous edge trim framing each courtyard slab (keeping top hydraulic tile face 100% visible!)
      put(g, box, c, 0, -0.14, 0, 1.76, 0.055, 1.76, true)
      for (const side of [-1, 1]) {
        put(g, box, c, 0, -0.015, side * 0.85, 1.75, 0.022, 0.055, true)
        put(g, box, c, side * 0.85, -0.015, 0, 0.055, 0.022, 1.75, true)
      }
      if (moving) {
        let m = put(g, box, c, 0, 0.005, 0, 0.56, 0.03, 0.56, true)
        m.rotation.y = PI / 4
        if (mark === 'b')
          put(g, box, 0x2f1d45, 0, 0.024, 0, 0.36, 0.022, 0.36, true).rotation.y = PI / 4
      }
      if (mark === 'O') {
        put(g, circle, c, 0, 0.048, 0, 1, 1, 1, true).rotation.x = PI / 2
        const handGroup = new T.Group()
        handGroup.position.y = 0.072
        g.add(handGroup)
        for (let a of [0, 1.8])
          put(handGroup, box, c, 0.21 * sin(a), 0, -0.21 * cos(a), 0.065, 0.07, 0.46, true).rotation.y =
            -a
        clockPointers.push(handGroup)
        halo(g, 0, 0.18, 0, c, 2.2, 0.54)
      }
      let star
      if (mark === '*') {
        star = new T.Group()
        g.add(star)
        put(star, gem, 0xffdd77, 0, 0, 0, 0.43, 0.68, 0.43, true)
        halo(star, 0, 0, 0, 0xffb422, 3.2, 0.72)
        put(star, circle, 0xffe987, 0, 0, 0, 1, 1, 1, true).rotation.x = 1
      }
      tiles.push({ g, star, mark, id: key(i, j) })
    }

  // Carved colonial coral-stone doorway arch (arco_patio_coral) + luminous golden portal!
  let arch = new T.Group()
  arch.position.set(0, 0, -7.53)
  s.add(arch)
  const archGlb = tryGeometry('arco_patio_coral')
  if (archGlb) {
    if (!archGlb.boundingBox) archGlb.computeBoundingBox()
    const sz = new T.Vector3(),
      ctr = new T.Vector3()
    archGlb.boundingBox.getSize(sz)
    archGlb.boundingBox.getCenter(ctr)
    const archMat = new T.MeshStandardMaterial({
      vertexColors: true,
      color: 0xffffff,
      roughness: 0.76,
      metalness: 0.08,
      envMapIntensity: 0.95,
      side: T.DoubleSide,
    })
    const am = new T.Mesh(archGlb, archMat)
    const aScale = 3.35 / max(sz.y, 0.01)
    am.scale.setScalar(aScale)
    if (sz.z > sz.x * 1.2) am.rotation.y = PI / 2
    const b3 = new T.Box3().setFromObject(am)
    const c3 = new T.Vector3()
    b3.getCenter(c3)
    am.position.set(-c3.x, -b3.min.y - 0.06, -c3.z)
    arch.add(am)
  } else {
    // Sculpted coral-stone colonial doorway arch fallback
    const coralCol = 0xc59a74,
      trimCol = 0xd99a3c
    for (let k of [-1, 1]) {
      put(arch, box, coralCol, 0.94 * k, 1.26, 0, 0.3, 2.65, 0.42)
      put(arch, box, coralCol, 0.94 * k, 0.14, 0, 0.42, 0.34, 0.52)
      put(arch, box, trimCol, 0.77 * k, 1.26, 0.08, 0.065, 2.6, 0.14, true)
      put(arch, box, coralCol, 0.94 * k, 2.52, 0, 0.44, 0.18, 0.54)
    }
    const archCurve = new T.Mesh(
      new T.TorusGeometry(0.94, 0.17, 10, 28, PI),
      new T.MeshStandardMaterial({ color: coralCol, roughness: 0.78, metalness: 0.05 }),
    )
    archCurve.position.set(0, 2.22, 0)
    arch.add(archCurve)
    put(arch, box, trimCol, 0, 3.16, 0.05, 0.28, 0.34, 0.46)
    put(arch, box, 0x9b5a34, 0, 2.75, -0.05, 2.38, 0.16, 0.44)
  }
  const portalMat = createPortalMaterial()
  const portalMesh = new T.Mesh(new T.PlaneGeometry(1.56, 2.62), portalMat)
  portalMesh.position.set(0, 1.32, 0.02)
  arch.add(portalMesh)
  const aura = halo(arch, 0, 1.52, 0.28, 0xffb338, 5.8, 0.78)
  const portalLight = new T.PointLight(0xffcb5c, 0, 11)
  portalLight.position.set(0, 1.6, 0.7)
  arch.add(portalLight)

  // Golden swimming fish circling the sunken courtyard
  const shoal = []
  for (let i = 0; i < 12; i++) shoal.push(fish(s, 0.44 + 0.24 * sin(i)))

  // Colonial wrought-iron hanging lanterns (farol_patio_colgante) swaying gently over the nocturnal water!
  const lanternCoords = []
  for (let i = 0; i < 96; i++) {
    let a = i * 2.39996,
      rad = 10.6 + 4.4 * sin(i * 391) ** 2,
      u = rad * cos(a),
      v = rad * sin(a)
    if (abs(u) < 8.75 && abs(v) < 9.05) continue
    lanternCoords.push({
      x: u,
      y: -0.35 + 0.28 * cos(i * 4),
      z: v,
      phase: i * 1.37,
      scale: 0.88 + 0.26 * (0.5 + 0.5 * sin(i * 7.1)),
    })
  }
  const farolGeo = tryGeometry('farol_patio_colgante')
  const tmp = new T.Object3D()
  let lanternInst = null
  let lanternGlowInst = null
  let lanternCapInst = null
  const lanternHalos = []
  let farolNorm = 1

  if (farolGeo) {
    if (!farolGeo.boundingBox) farolGeo.computeBoundingBox()
    const sz = new T.Vector3()
    farolGeo.boundingBox.getSize(sz)
    farolNorm = 2.25 / max(sz.y, 0.01)
    const farolMat = new T.MeshStandardMaterial({
      vertexColors: true,
      color: 0xffffff,
      roughness: 0.54,
      metalness: 0.36,
      emissive: 0x261504,
      emissiveIntensity: 0.25,
      envMapIntensity: 1.15,
      side: T.DoubleSide,
    })
    farolMat.customProgramCacheKey = () => 'farol_patio_emissive'
    farolMat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'attribute float materialKind; varying float vKind;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = materialKind;')
      shader.fragmentShader =
        'varying float vKind;\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           if (vKind > 7.5) {
             totalEmissiveRadiance += vec3(1.55, 0.96, 0.32);
           }`,
        )
    }
    lanternInst = new T.InstancedMesh(farolGeo, farolMat, lanternCoords.length)
    s.add(lanternInst)
    lanternCoords.forEach((l) => {
      lanternHalos.push(halo(s, l.x, l.y + 1.82 * l.scale, l.z, 0xffad38, 2.2 * l.scale, 0.6))
    })
  } else {
    // Refined wrought-iron colonial post + hexagonal amber lantern fallback (instanced)
    const ironMat = new T.MeshStandardMaterial({ color: 0x262228, roughness: 0.52, metalness: 0.72 })
    const amberMat = new T.MeshBasicMaterial({ color: 0xffc45a })
    const postGeo = new T.CylinderGeometry(0.045, 0.075, 1.9, 6)
    postGeo.translate(0, 0.95, 0)
    const cageGeo = new T.CylinderGeometry(0.16, 0.11, 0.38, 6)
    cageGeo.translate(0, 1.98, 0)
    const capGeo = new T.ConeGeometry(0.22, 0.18, 6)
    capGeo.translate(0, 2.24, 0)
    lanternInst = new T.InstancedMesh(postGeo, ironMat, lanternCoords.length)
    lanternGlowInst = new T.InstancedMesh(cageGeo, amberMat, lanternCoords.length)
    lanternCapInst = new T.InstancedMesh(capGeo, ironMat, lanternCoords.length)
    s.add(lanternInst, lanternGlowInst, lanternCapInst)
    lanternCoords.forEach((l) => {
      lanternHalos.push(halo(s, l.x, l.y + 1.98 * l.scale, l.z, 0xffa836, 2.15 * l.scale, 0.58))
    })
  }

  // Expanding translucent tide-ripple shockwave rings across the dark water!
  const ripples = Array.from({ length: 4 }, () => {
    const mesh = createTideRipple()
    s.add(mesh)
    return { mesh, active: false, t: 0, dur: 1.35, maxRadius: 22 }
  })
  function spawnRipple(rx, rz, colorHex, maxRadius = 22, dur = 1.35) {
    const slot = ripples.find((r) => !r.active) || ripples[0]
    slot.active = true
    slot.t = 0
    slot.dur = dur
    slot.maxRadius = maxRadius
    slot.mesh.position.set(rx, -0.42, rz)
    slot.mesh.scale.setScalar(1.2)
    slot.mesh.material.uniforms.uColor.value.setHex(colorHex)
    slot.mesh.material.uniforms.uProgress.value = 0
    slot.mesh.visible = true
  }

  const avatar = player.root.clone()
  s.add(avatar)
  let x,
    z,
    phase,
    collected,
    remaining,
    message,
    portalOpen = 0,
    age = 0

  function reset() {
    x = 4
    z = 8
    phase = 'a'
    collected = new Set()
    remaining = 0
    portalOpen = 0
    message = 'Pisa los relojes dorados para cambiar la marea.'
    avatar.position.set(0, 0, 4 * scale)
    avatar.rotation.y = 0
    for (const r of ripples) {
      r.active = false
      r.mesh.visible = false
    }
  }
  reset()
  const reach = () => tile(x, z) === 'O'

  function input(dx, dz) {
    if (!dx && !dz) {
      if (reach()) {
        phase = phase === 'a' ? 'b' : 'a'
        tone(phase === 'a' ? 523 : 349)
        spawnRipple(
          (x - 4) * scale,
          (z - 4) * scale,
          phase === 'a' ? 0x45f2e6 : 0xc79bff,
          24,
          1.4,
        )
        onTide?.(phase)
        message = phase === 'a' ? 'Suben los rombos turquesa.' : 'Suben los rombos violetas.'
      } else message = 'Cambia la marea sobre un reloj dorado.'
      return
    }
    let next = tile(x + dx, z + dz)
    if (next === ' ' || ('ab'.includes(next) && next !== phase)) {
      tone(125, 0.17)
      message = next === ' ' ? 'No hay camino por ahí.' : 'Vuelve a un reloj para levantar ese camino.'
      return
    }
    if (next === 'D' && collected.size < 4) {
      message = 'Busca las cuatro luces antes de cruzar la puerta.'
      return
    }
    x += dx
    z += dz
    avatar.rotation.y = Math.atan2(-dx, -dz)
    tone(196 + z * 6, 0.16, 0, 0.027)
    if (next === '*' && !collected.has(key(x, z))) {
      const memIdx = collected.size
      const memLabel = memories[memIdx]
      message = 'Recuerdas ' + memLabel + '.'
      collected.add(key(x, z))
      tone(330 + collected.size * 94, 1)
      spawnRipple((x - 4) * scale, (z - 4) * scale, 0xffe074, 15, 1.15)
      if (typeof onMemory === 'function') onMemory(memIdx, memLabel)
    } else
      message = reach()
        ? 'Pulsa E para intercambiar los dos caminos.'
        : collected.size === 4
          ? 'La puerta del norte está abierta.'
          : 'Sigue el camino que está sobre el agua.'
    if (next === 'D') finish()
  }

  function draw(dt, aspect) {
    age += dt
    setFishTime(age)
    let h = Math.max(10.7, 9.35 / aspect)
    cam.left = -h * aspect
    cam.right = h * aspect
    cam.top = h
    cam.bottom = -h
    cam.updateProjectionMatrix()
    cam.position.set(0, 24, 15)
    cam.lookAt(0, 0.41, 0)

    water.material.uniforms.t.value = age
    water.material.uniforms.tide.value +=
      ((phase === 'a' ? 0 : 1) - water.material.uniforms.tide.value) * (1 - Math.exp(-dt * 4))

    avatar.position.lerp(
      new T.Vector3((x - 4) * scale, 0.02, (z - 4) * scale),
      1 - Math.exp(-dt * 15),
    )
    avatar.position.y =
      0.06 +
      Math.min(
        0.4,
        Math.hypot((x - 4) * scale - avatar.position.x, (z - 4) * scale - avatar.position.z) * 0.27,
      )

    for (let t of tiles) {
      let open = t.mark === phase || !'ab'.includes(t.mark)
      t.g.position.y +=
        ((open ? 0.038 * sin(age * 1.8 + t.id) : -0.98) - t.g.position.y) * (1 - Math.exp(-dt * 10))
      if (t.star) {
        t.star.visible = !collected.has(t.id)
        t.star.rotation.y = age * 2
        t.star.position.y = 1.01 + 0.21 * sin(age * 2 + t.id)
      }
    }
    clockPointers.forEach((cp, idx) => {
      cp.rotation.y = (phase === 'a' ? 1 : -1) * age * 0.45 + idx
    })

    // Animate golden doorway portal opening cleanly once 4/4 memories are collected
    const targetOpen = collected.size === 4 ? 1 : 0
    portalOpen += (targetOpen - portalOpen) * (1 - Math.exp(-dt * 4.5))
    portalMat.uniforms.uTime.value = age
    portalMat.uniforms.uOpen.value = portalOpen
    aura.visible = collected.size === 4
    aura.material.opacity = 0.65 + 0.2 * sin(age * 3.2)
    portalLight.intensity = portalOpen * 5.2

    // Gently sway hanging lanterns over the nocturnal water
    for (let i = 0; i < lanternCoords.length; i++) {
      const l = lanternCoords[i]
      const swayZ = 0.055 * sin(age * 1.35 + l.phase)
      const swayX = 0.035 * cos(age * 1.08 + l.phase * 1.3)
      const sc = farolGeo ? farolNorm * l.scale : l.scale
      tmp.position.set(l.x, l.y, l.z)
      tmp.rotation.set(swayX, l.phase, swayZ)
      tmp.scale.setScalar(sc)
      tmp.updateMatrix()
      lanternInst.setMatrixAt(i, tmp.matrix)
      if (lanternGlowInst) {
        lanternGlowInst.setMatrixAt(i, tmp.matrix)
        lanternCapInst.setMatrixAt(i, tmp.matrix)
      }
      const hl = lanternHalos[i]
      hl.position.x = l.x - swayZ * 1.7
      hl.material.opacity = 0.48 + 0.14 * sin(age * 2.7 + l.phase)
    }
    lanternInst.instanceMatrix.needsUpdate = true
    if (lanternGlowInst) {
      lanternGlowInst.instanceMatrix.needsUpdate = true
      lanternCapInst.instanceMatrix.needsUpdate = true
    }

    // Update expanding tide-ripple shockwave shader rings
    for (const r of ripples) {
      if (!r.active) continue
      r.t += dt
      const u = r.t / r.dur
      if (u >= 1) {
        r.active = false
        r.mesh.visible = false
      } else {
        r.mesh.scale.setScalar(1.2 + u * r.maxRadius)
        r.mesh.material.uniforms.uProgress.value = u
      }
    }

    shoal.forEach((f, i) => {
      let a = age * 0.23 + i * 3.87
      f.position.set(8.74 * sin(a), 0.21 + 0.19 * sin(a * 8), 8.76 * cos(a))
      f.rotation.y = a
      const wag = sin(age * 8 + i) * 0.74
      f.userData.tail.rotation.y = wag
      if (f.userData.bodyPivot) f.userData.bodyPivot.rotation.z = wag * 0.08
    })
  }

  return {
    reset,
    draw,
    s,
    cam,
    input,
    reach,
    get message() {
      return message
    },
    get progress() {
      return collected.size
    },
  }
}
