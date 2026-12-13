import * as M from './modelos.js'
import * as T from 'three'
import { halo, hasModel, tryGeometry } from './encantos.js'

const { sin, cos, PI, min, max, abs } = Math,
  limit = (n, a, b) => Math.max(a, Math.min(b, n))
const bend = (d) => 4.6 * sin(d * 0.048) + 2 * sin(d * 0.093)
const span = 240
export const reaches = ['El paso de los lirios', 'La vuelta del olvido', 'El cielo sumergido']

function fitScale(geo, targetHeight) {
  if (!geo.boundingBox) geo.computeBoundingBox()
  const h = max(geo.boundingBox.max.y - geo.boundingBox.min.y, 0.01)
  return targetHeight / h
}

function createWakeRibbon() {
  const geo = new T.PlaneGeometry(3.4, 6.6, 14, 26)
  geo.rotateX(-PI / 2)
  // Shift so front tip is near boat center and extends backward (+Z in local boat space)
  geo.translate(0, 0.035, 3.1)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uPhase: { value: 0 },
      uSpeed: { value: 1 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime, uPhase, uSpeed;
      void main(){
        // vUv.y = 1 near bow/stern origin, 0 at far trailing end
        float along = 1.0 - vUv.y;
        float x = (vUv.x - 0.5) * 2.0;
        // V-shaped widening wake arms
        float armPos = 0.16 + along * 0.62;
        float armDist = abs(abs(x) - armPos);
        float armWidth = 0.12 + along * 0.16;
        float arm = exp(-pow(armDist / armWidth, 2.0));
        // Subtle center churn ripple directly behind stern
        float center = exp(-pow(x / (0.18 + along * 0.14), 2.0)) * 0.42 * (1.0 - along * 0.65);
        // Animated lacy foam wavelets
        float wave1 = 0.5 + 0.5 * sin(along * 26.0 - uTime * (9.5 * uSpeed) + abs(x) * 8.0);
        float wave2 = 0.5 + 0.5 * sin(along * 43.0 - uTime * (13.0 * uSpeed) - x * 11.0);
        float lace = mix(0.45, 1.0, smoothstep(0.25, 0.85, wave1 * 0.6 + wave2 * 0.4));
        float headFade = smoothstep(0.0, 0.12, along);
        float tailFade = pow(1.0 - along, 1.3);
        float alpha = (arm * 0.84 + center) * lace * headFade * tailFade * 0.66;
        if(alpha < 0.006) discard;
        vec3 col = uPhase > 1.5
          ? vec3(0.92, 0.96, 1.0)
          : (uPhase > 0.5 ? vec3(0.76, 0.82, 1.0) : vec3(1.0, 0.93, 0.78));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  })
  return new T.Mesh(geo, mat)
}

function createGateShockwave() {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: { uProgress: { value: 1 }, uColor: { value: new T.Color(0xffe074) } },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec2 vUv;uniform float uProgress;uniform vec3 uColor;
      void main(){
        float r=length(vUv*2.-1.);
        float ring=exp(-pow((r-uProgress)*14.,2.))*smoothstep(1.,.78,r);
        float inner=exp(-pow((r-max(0.,uProgress-.18))*11.,2.))*.42;
        float fade=(1.-uProgress)*(1.-uProgress);
        float a=(ring+inner)*fade*.95;
        if(a<.004)discard;
        gl_FragColor=vec4(uColor*1.35,a);
      }
    `,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), mat)
  mesh.visible = false
  return mesh
}

function createMistMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { uTime: { value: 0 }, uColor: { value: new T.Color(0xffcca0) } },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec2 vUv;uniform float uTime;uniform vec3 uColor;
      void main(){
        vec2 p=vUv*2.-1.;
        float d=length(p*vec2(.85,1.25));
        float wisp=.75+.25*sin(p.x*5.+uTime*.45)*cos(p.y*3.-uTime*.3);
        float a=smoothstep(1.,.12,d)*wisp*.095;
        if(a<.004)discard;
        gl_FragColor=vec4(uColor,a);
      }
    `,
  })
}

function makeHeronFallback() {
  const g = new T.Group()
  const whiteMat = new T.MeshStandardMaterial({
    color: 0xfbf8f0,
    roughness: 0.72,
    metalness: 0.02,
    side: T.DoubleSide,
  })
  const beakMat = new T.MeshStandardMaterial({ color: 0xe2972c, roughness: 0.55 })
  const body = new T.Mesh(new T.SphereGeometry(0.18, 10, 8), whiteMat)
  body.scale.set(0.65, 0.55, 2.0)
  g.add(body)
  const neck = new T.Mesh(new T.CylinderGeometry(0.032, 0.045, 0.34, 8), whiteMat)
  neck.rotation.x = PI / 2 - 0.18
  neck.position.set(0, 0.04, 0.36)
  g.add(neck)
  const beak = new T.Mesh(new T.ConeGeometry(0.026, 0.22, 6), beakMat)
  beak.rotation.x = PI / 2
  beak.position.set(0, 0.06, 0.62)
  g.add(beak)
  const wingShape = new T.Shape()
  wingShape.moveTo(0, 0)
  wingShape.quadraticCurveTo(0.42, 0.16, 0.88, -0.08)
  wingShape.quadraticCurveTo(0.55, -0.24, 0, -0.18)
  wingShape.closePath()
  const wingGeo = new T.ShapeGeometry(wingShape, 8)
  wingGeo.rotateX(PI / 2)
  const leftW = new T.Mesh(wingGeo, whiteMat)
  const rightW = new T.Mesh(wingGeo, whiteMat)
  rightW.scale.x = -1
  g.add(leftW, rightW)
  g.userData.wings = [leftW, rightW]
  return g
}

export function river({
  cam,
  player,
  leaf,
  texture,
  noise,
  notify,
  tone,
  stop,
  envMap,
  getTexture,
  onPaddle,
  onGate,
  onHit,
}) {
  const s = new T.Scene()
  if (envMap) s.environment = envMap
  let seed = 73634
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    range = (a, b) => a + (b - a) * r(),
    pick = (a) => a[Math.floor(r() * a.length)]
  s.fog = new T.FogExp2(0xd88856, 0.022)
  let sun = new T.DirectionalLight(0xffb86b, 1.85)
  sun.position.set(3, 7, -12)
  s.add(sun, new T.HemisphereLight(0xffdcb8, 0x3b4d70, 0.92))
  const phase = { value: 0 }

  const sky = new T.Mesh(
    new T.SphereGeometry(125, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      fog: false,
      uniforms: { phase, n: { value: noise }, time: { value: 0 } },
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;uniform float phase;uniform sampler2D n;uniform float time;
 void main(){vec3 d=normalize(v);float h=max(0.,d.y);float l=distance(d,normalize(vec3(.214,.149,-1.)));
 vec3 c=mix(vec3(.92,.44,.16),vec3(.76,.19,.15),smoothstep(.03,.28,h));
 c=mix(c,vec3(.028,.062,.17),smoothstep(.17,.54,h));
 vec2 uv=vec2(atan(d.x,-d.z)*.3,h*1.75);
 float cl=texture2D(n,uv+vec2(time*.001,0.)).r;
 c+=smoothstep(.5,.74,cl)*.12*smoothstep(.06,.31,h);
 float disc=1.-smoothstep(.046,.064,l);
 if(phase>1.5){
   c=mix(c,vec3(.24,.34,.56)*(.52+.55*c.b),.56);
   c+=vec3(.75,.38,.32)*exp(-5.8*l)+vec3(.32,.18,.18)*exp(-2.2*l);
   c+=vec3(1.18,.86,.62)*disc;
 }else if(phase>.5){
   c=vec3(.11*c.r+.028,.11*c.g+.032,.34*c.b+.11);
   c+=vec3(.42,.34,.78)*exp(-6.5*l)+vec3(.18,.14,.36)*exp(-2.4*l);
   c+=vec3(.96,.94,1.18)*disc;
 }else{
   c+=vec3(.88,.44,.12)*exp(-6.0*l)+vec3(.38,.18,.05)*exp(-2.2*l);
   c+=vec3(1.28,.88,.40)*disc;
 }
 gl_FragColor=vec4(c,1.);}`,
    }),
  )
  s.add(sky)

  // Enhanced river water shader calibrated for ACES Filmic + PostFX Bloom
  const water = new T.Mesh(
    new T.PlaneGeometry(90, 175),
    new T.ShaderMaterial({
      uniforms: { phase, n: { value: noise }, time: { value: 0 } },
      vertexShader: `varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `uniform float phase;uniform sampler2D n;uniform float time;varying vec3 w;
 void main(){
 vec3 d=w-cameraPosition;vec3 v=normalize(d);vec2 uv=w.xz*vec2(.067,.29);
 float q=texture2D(n,uv+vec2(0.,time*.081)).r+texture2D(n,uv*vec2(.46,.52)+vec2(time*.04,0.)).r-1.1;
 float b=abs(w.x+4.6*sin(w.z*.048)+2.*sin(w.z*.093));
 float light=exp(-abs(v.x-.214+.24*q)*10.5);
 float fres=pow(1.-clamp(abs(v.y),0.,1.),3.2);
 vec3 c=mix(vec3(.012,.085,.105),vec3(.085,.22,.235),smoothstep(2.,24.,length(d)));
 c+=q*vec3(.05,.09,.10);
 vec3 refl=mix(vec3(.88,.26,.09),vec3(.96,.52,.18),fres);
 c=mix(c,refl,light*.84+fres*.14);
 c+=smoothstep(.08,.36,q)*light*vec3(1.45,1.25,.55);
 float bankFoam=smoothstep(6.2,7.8,b+.65*q)*(1.-smoothstep(7.8,9.2,b+.5*q));
 c=mix(c,vec3(.65,.58,.46),bankFoam*.26*smoothstep(-.2,.35,q));
 c*=1.-smoothstep(5.5,9.3,b+.75*q)*.62;
 c=mix(c,vec3(.85,.42,.18),smoothstep(22.,66.,length(d)));
 if(phase>1.5)c=mix(c,vec3(.16,.34,.56)*(.52+.55*c.b),.62);
 else if(phase>.5)c=vec3(.12*c.r+.03,.12*c.g+.035,.38*c.b+.135);
 gl_FragColor=vec4(c,1.);}`,
    }),
  )
  water.rotation.x = -PI / 2
  s.add(water)

  const ball = new T.IcosahedronGeometry(1, 1),
    cube = new T.BoxGeometry(),
    cyl = new T.CylinderGeometry(0.7, 1.15, 1, 8),
    pad = new T.CylinderGeometry(1, 1, 1, 13, 1, false, 0.2, 5.8),
    batches = new Map(),
    tmp = new T.Object3D()
  const solid = new T.MeshStandardMaterial({ roughness: 0.85, metalness: 0.03, side: T.DoubleSide })
  const glbMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.8,
    metalness: 0.04,
    side: T.DoubleSide,
  })
  function put(g, c, x, y, z, a, b, h, rx = 0, ry = 0, rz = 0) {
    tmp.position.set(x, y, z)
    tmp.scale.set(a, b, h)
    tmp.rotation.set(rx, ry, rz, 'YXZ')
    tmp.updateMatrix()
    let chunk = Math.floor(z / 42)
    if (!batches.has(g)) batches.set(g, {})
    ;(batches.get(g)[chunk] ??= []).push([tmp.matrix.clone(), new T.Color(c)])
  }

  // Sculpted riverbanks: instanced manglar_arco_cienaga + Blender palms + flamboyanes + water lilies!
  const manglarGeo = tryGeometry('manglar_arco_cienaga')
  const palmAltaGeo = tryGeometry('palma_caribena_alta')
  const palmIncGeo = tryGeometry('palma_caribena_inclinada')
  const flambGeo = tryGeometry('flamboyan_verde_sombra')
  const manglarScale = manglarGeo ? fitScale(manglarGeo, 6.4) : 1
  const palmAltaScale = palmAltaGeo ? fitScale(palmAltaGeo, 8.8) : 1
  const palmIncScale = palmIncGeo ? fitScale(palmIncGeo, 7.6) : 1
  const flambScale = flambGeo ? fitScale(flambGeo, 7.8) : 1

  const greens = [0x0e3d37, 0x355e35, 0x254736, 0x5c6b2c, 0x236147]
  for (let j = -32; j < 332; j += 2.2)
    for (let k of [-1, 1]) {
      let x = bend(j) + k * range(10.2, 12.4)
      // Subtle low mossy shoreline shelf (replaces tall dark mud spheres!)
      put(ball, 0x2c3227, x + k * 0.8, -0.45, -j, 3.6, range(0.55, 0.92), 3.4)
      for (let i = 0; i < 2; i++) {
        let v = range(0.55, 1.35)
        put(
          ball,
          pick(greens),
          x + k * range(-0.4, 2.6),
          range(0.25, 1.05),
          -j + range(-1.1, 1.1),
          v,
          v * 0.62,
          v,
        )
      }
      const slot = Math.floor((j + 32) / 2.2)
      if (manglarGeo && slot % 2 === (k > 0 ? 0 : 1)) {
        // Instanced sculpted arching Caribbean mangroves along the banks!
        const sc = manglarScale * range(0.82, 1.24)
        const yaw = (k > 0 ? PI : 0) + range(-0.55, 0.55)
        put(manglarGeo, 0xffffff, x - k * 1.15, -0.18, -j, sc, sc, sc, 0, yaw, 0)
      } else if (r() < 0.56) {
        // Instanced sculpted Blender palms & lush rainforest shade trees!
        const pickRoll = r()
        if (pickRoll < 0.42 && palmIncGeo) {
          const sc = palmIncScale * range(0.78, 1.22)
          const yaw = (k > 0 ? -PI * 0.5 : PI * 0.5) + range(-0.45, 0.45)
          put(palmIncGeo, 0xffffff, x + k * 0.2, -0.2, -j, sc, sc, sc, 0, yaw, 0)
        } else if (pickRoll < 0.78 && palmAltaGeo) {
          const sc = palmAltaScale * range(0.78, 1.26)
          put(palmAltaGeo, 0xffffff, x + k * 0.6, -0.2, -j, sc, sc, sc, 0, range(0, 6.28), 0)
        } else if (flambGeo) {
          const sc = flambScale * range(0.84, 1.22)
          put(flambGeo, 0xffffff, x + k * 1.4, -0.2, -j, sc, sc, sc, 0, range(0, 6.28), 0)
        } else {
          // Ultra-rare fallback if no palm/tree GLB exists
          let y = range(5.2, 9.6),
            a = k * range(-0.14, 0.34)
          put(cyl, 0x44352a, x - 0.5 * y * sin(a), y * 0.49, -j, 0.22, y, 0.22, 0, 0, a)
          for (let i = 0; i < 10; i++)
            put(
              leaf,
              pick(greens),
              x - y * sin(a),
              y * cos(a),
              -j,
              1.4,
              1.3,
              1.4,
              range(-0.8, 0.3),
              i * 2.4,
            )
        }
      }
      // Low mossy mangrove shrubbery when manglar GLB is not packed yet
      if (!manglarGeo && slot % 3 === 0) {
        for (let t = 0; t < 3; t++) {
          let v = range(0.7, 1.45)
          put(
            ball,
            pick(greens),
            x - k * range(0.6, 1.9),
            range(0.15, 0.7),
            -j + range(-1.4, 1.4),
            v * 1.15,
            v * 0.55,
            v * 1.15,
          )
        }
      }
      // Floating lily pads & blooming pink-gold lotus flowers along shallow margins
      for (let i = 0; i < 4; i++) {
        let u = bend(j) + k * range(5.85, 8.6),
          z = -j + range(-1.2, 1.2),
          v = range(0.18, 0.58)
        put(pad, pick(greens), u, 0.04, z, v, 0.036, v, 0, range(0, 6))
        if (r() < 0.28)
          for (let l = 0; l < 6; l++)
            put(
              ball,
              l % 2 ? 0xec6780 : 0xffb8a4,
              u + 0.08 * sin(l),
              0.15,
              z + 0.08 * cos(l),
              0.06,
              0.15,
              0.065,
              0.68,
              l,
            )
      }
    }
  for (let [g, chunks] of batches) {
    const useMat = g.hasAttribute('color') ? glbMat : solid
    for (let list of Object.values(chunks)) {
      const m = new T.InstancedMesh(g, useMat, list.length)
      list.forEach(([matrix, color], i) => {
        m.setMatrixAt(i, matrix)
        m.setColorAt(i, color)
      })
      s.add(m)
    }
  }
  batches.clear()

  function mesh(group, geo, c, x, y, z, a = 1, b = 1, d = 1, lit = false) {
    const m = new T.Mesh(
      geo,
      lit
        ? new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })
        : new T.MeshStandardMaterial({ color: c, roughness: 0.78, metalness: 0.05, side: T.DoubleSide }),
    )
    group.add(m)
    m.position.set(x, y, z)
    m.scale.set(a, b, d)
    return m
  }

  // Canoe + rider + paddle + sleek translucent foam wake ribbon
  let boat = new T.Group()
  s.add(boat)
  const canoe = M.prop(boat, 'canoa_ribera', 0, -0.165, 0, 1.15)
  canoe.scale.x = 1.24
  const wakeRibbon = createWakeRibbon()
  boat.add(wakeRibbon)

  const rider = player.root.clone()
  boat.add(rider)
  rider.position.set(0, -0.6, 0.03)
  for (const side of ['L', 'R']) {
    rider.getObjectByName('thigh' + side).rotation.x = 1.62
    rider.getObjectByName('shin' + side).rotation.x = -0.42
    rider.getObjectByName('forearm' + side).rotation.x = 0.69
  }
  let paddle = new T.Group()
  boat.add(paddle)
  mesh(paddle, cyl, 0xd4914b, 0, -0.77, 0, 0.024, 1.6, 0.024)
  mesh(paddle, ball, 0xa7592e, 0, -1.45, 0, 0.05, 0.29, 0.133)
  mesh(paddle, ball, 0x733718, 0, 0.045, 0, 0.084, 0.038, 0.039)

  // Solve each elbow from the shoulder and the corresponding grip on the shaft.
  function reach(side, target) {
    const arm = rider.getObjectByName('arm' + side),
      fore = rider.getObjectByName('forearm' + side)
    const delta = target.clone().sub(rider.position).sub(arm.position)
    const length = Math.min(0.595, delta.length()),
      dir = delta.normalize()
    const a = 0.271,
      b = 0.33,
      u = (a * a - b * b + length * length) / (2 * length)
    const v = new T.Vector3(side === 'L' ? -1 : 1, -1, 0.38)
    v.addScaledVector(dir, -dir.dot(v)).normalize()
    const bendVec = dir
      .clone()
      .multiplyScalar(u)
      .addScaledVector(v, Math.sqrt(Math.max(0, a * a - u * u)))
    arm.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), bendVec.clone().normalize())
    const below = dir
      .multiplyScalar(length)
      .sub(bendVec)
      .normalize()
      .applyQuaternion(arm.quaternion.clone().invert())
    fore.quaternion.setFromUnitVectors(new T.Vector3(0, -0.99, -0.15).normalize(), below)
  }

  // Dynamic translucent water splash droplets clustered organically around the paddle blade
  const splashCount = 28
  const splashMat = new T.MeshBasicMaterial({
    color: 0xfff3d4,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  })
  const droplets = new T.InstancedMesh(ball, splashMat, splashCount)
  s.add(droplets)

  // 4 Gliding White Caribbean Herons (garza_blanca_vuelo) sweeping across the sky!
  const heronGeo = tryGeometry('garza_blanca_vuelo')
  const heronMat = new T.MeshStandardMaterial({
    vertexColors: true,
    color: 0xffffff,
    roughness: 0.65,
    metalness: 0.02,
    emissive: 0x2b241d,
    emissiveIntensity: 0.14,
    side: T.DoubleSide,
  })
  const herons = []
  for (let i = 0; i < 4; i++) {
    let hGroup
    if (heronGeo) {
      hGroup = new T.Group()
      const hm = new T.Mesh(heronGeo, heronMat)
      if (!heronGeo.boundingBox) heronGeo.computeBoundingBox()
      const sz = new T.Vector3()
      heronGeo.boundingBox.getSize(sz)
      const hScale = 1.7 / max(sz.x, sz.z, 0.01)
      hm.scale.setScalar(hScale)
      hGroup.add(hm)
    } else {
      hGroup = makeHeronFallback()
    }
    s.add(hGroup)
    herons.push({
      g: hGroup,
      offsetZ: 12 + i * 9.5,
      baseY: 4.5 + (i % 3) * 1.25,
      speed: 0.36 + i * 0.09,
      ampX: 5.6 + (i % 2) * 2.4,
      phase: i * 1.73,
    })
  }

  // Soft drifting river mist banks hovering along the water surface
  const mistMat = createMistMaterial()
  const mistGeo = new T.PlaneGeometry(14, 3.2)
  const mists = []
  for (let i = 0; i < 10; i++) {
    const m = new T.Mesh(mistGeo, mistMat)
    s.add(m)
    mists.push({
      m,
      side: i % 2 ? 1 : -1,
      zOff: 10 + i * 6.8,
      y: 0.72 + (i % 3) * 0.35,
      xPad: 4.5 + (i % 3) * 1.4,
    })
  }

  // Golden gates + shockwave rings + sparkle burst on capture
  const gates = [],
    hazards = [],
    ringGeo = new T.TorusGeometry(1.61, 0.049, 8, 64)
  const light = 0xffe887
  for (let i = 0; i < 8; i++) {
    let group = new T.Group()
    s.add(group)
    mesh(group, ringGeo, light, 0, 0, 0, 1, 1, 1, true)
    mesh(group, ringGeo, 0xff9d30, 0, 0, 0, 1.055, 1.055, 1, true)
    let mark = mesh(group, new T.OctahedronGeometry(0.44), 0xfff5a2, 0, 0.16, 0, 0.71, 1, 0.71, true)
    for (let k of [-1, 1]) mesh(group, ball, light, k * 1.54, -0.41, 0, 0.09, 0.09, 0.09, true)
    halo(group, 0, 0.25, 0, 0xffd066, 4.2, 0.34)
    gates.push({ group, mark })
  }

  // Expanding golden ring shockwaves & sparkle burst pool for passing arches
  const gateRings = Array.from({ length: 3 }, () => {
    const rMesh = createGateShockwave()
    s.add(rMesh)
    return { mesh: rMesh, active: false, t: 0, dur: 0.78 }
  })
  const burstCount = 36
  const gateBurst = new T.InstancedMesh(
    ball,
    new T.MeshBasicMaterial({ color: 0xffe87d, transparent: true, opacity: 0.92 }),
    burstCount,
  )
  gateBurst.visible = false
  s.add(gateBurst)
  const burstMeta = { active: false, t: 0, x: 0, y: 1.1, z: 0 }
  const burstSeeds = Array.from({ length: burstCount }, (_, i) => ({
    a: i * 2.39996,
    rad: 1.2 + ((i * 53) % 100) * 0.032,
    vy: 1.4 + ((i * 29) % 100) * 0.028,
  }))

  function spawnGateFX(gx, gz) {
    const slot = gateRings.find((r) => !r.active) || gateRings[0]
    slot.active = true
    slot.t = 0
    slot.mesh.position.set(gx, 1.1, gz)
    slot.mesh.scale.setScalar(1.8)
    slot.mesh.material.uniforms.uProgress.value = 0
    slot.mesh.visible = true
    burstMeta.active = true
    burstMeta.t = 0
    burstMeta.x = gx
    burstMeta.y = 1.05
    burstMeta.z = gz
    gateBurst.visible = true
  }

  for (let i = 0; i < 13; i++) {
    let group = new T.Group()
    s.add(group)
    for (let k of [-1, 0, 1])
      mesh(
        group,
        ball,
        0x423338,
        0.61 * k,
        0.08,
        0.14 * k,
        0.69,
        1.06 - 0.44 * abs(k),
        0.87,
      ).rotation.z = -0.26 * k
    const m = mesh(
      group,
      new T.TorusGeometry(1.48, 0.055, 6, 30),
      0xff6241,
      0,
      0.067,
      0,
      1,
      1,
      1,
      true,
    )
    m.rotation.x = PI / 2
    for (let k of [-1, 1])
      mesh(group, cube, 0xff4e34, 0, 1.67, 0, 0.145, 0.88, 0.08, true).rotation.z = k * 0.76
    hazards.push({ group })
  }

  const points = new T.BufferGeometry()
  let xyz = []
  for (let i = 0; i < 980; i++) xyz.push(range(-9, 9), range(0.5, 8), range(-70, 0))
  points.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  const sparks = new T.Points(points, new T.PointsMaterial({ color: 0xffdf73, size: 0.05 }))
  sparks.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      'void main() {',
      'void main() { if(distance(gl_PointCoord,vec2(.5))>.49)discard;',
    )
  }
  s.add(sparks)

  // Reach 2 Filigree Clocks (reloj_filigrana_cienaga) & Reach 3 Floating Blender Houses!
  const clocks = new T.Group(),
    floating = new T.Group()
  s.add(clocks, floating)

  const clockGlb = tryGeometry('reloj_filigrana_cienaga')
  const clockGlbMat = new T.MeshStandardMaterial({
    vertexColors: true,
    color: 0xffffff,
    metalness: 0.84,
    roughness: 0.25,
    envMapIntensity: 1.35,
    side: T.DoubleSide,
  })
  clockGlbMat.customProgramCacheKey = () => 'reloj_filigrana_twilight'
  clockGlbMat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float materialKind; varying float vKind;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = materialKind;')
    shader.fragmentShader =
      'varying float vKind;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          if (vKind < 5.5) {
            diffuseColor.rgb *= vec3(0.36, 0.32, 0.48);
          } else {
            diffuseColor.rgb *= vec3(1.12, 0.96, 0.72);
          }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          if (vKind < 5.5) roughnessFactor = 0.92;`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
          if (vKind < 5.5) metalnessFactor = 0.04;`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          if (vKind >= 5.5) {
            totalEmissiveRadiance += vec3(0.55, 0.38, 0.16);
          }`,
        )
  }
  const houseFamilies = ['casa_caribena_rio', 'casa_caribena_horas', 'casa_caribena_primavera']
  const houseGeos = houseFamilies.map(tryGeometry)
  const houseFloatMat = new T.MeshStandardMaterial({
    vertexColors: true,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.05,
    emissive: 0x261d30,
    emissiveIntensity: 0.18,
    side: T.DoubleSide,
  })
  const circle = new T.TorusGeometry(1.7, 0.055, 8, 52)
  const innerCircle = new T.TorusGeometry(1.32, 0.028, 6, 42)
  const clockHands = []

  for (let i = 0; i < 11; i++) {
    let d = 16 + 22 * i,
      k = i % 2 ? 1 : -1
    let clock = new T.Group()
    clocks.add(clock)
    clock.position.set(bend(d) + k * 6.4, 4.19, -d)

    if (clockGlb) {
      if (!clockGlb.boundingBox) clockGlb.computeBoundingBox()
      const sz = new T.Vector3(),
        ctr = new T.Vector3()
      clockGlb.boundingBox.getSize(sz)
      clockGlb.boundingBox.getCenter(ctr)
      const cMesh = new T.Mesh(clockGlb, clockGlbMat)
      // Orient flat clock face toward camera (+Z)
      let spanDim = max(sz.x, sz.y)
      if (sz.y < min(sz.x, sz.z) * 0.45) {
        cMesh.rotation.x = PI / 2
        spanDim = max(sz.x, sz.z)
      } else if (sz.x < min(sz.y, sz.z) * 0.45) {
        cMesh.rotation.y = PI / 2
        spanDim = max(sz.y, sz.z)
      }
      const cScale = 3.55 / max(spanDim, 0.01)
      cMesh.scale.setScalar(cScale)
      const b3 = new T.Box3().setFromObject(cMesh)
      const c3 = new T.Vector3()
      b3.getCenter(c3)
      cMesh.position.sub(c3)
      clock.add(cMesh)
    } else {
      mesh(clock, circle, 0xffd383, 0, 0, 0, 1, 1, 1, true)
      mesh(clock, innerCircle, 0xd8b2ff, 0, 0, 0.01, 1, 1, 1, true)
      for (let j = 0; j < 12; j++)
        mesh(
          clock,
          cube,
          0xffe6a1,
          1.48 * sin((j * PI) / 6),
          1.48 * cos((j * PI) / 6),
          0,
          0.06,
          0.24,
          0.08,
          true,
        ).rotation.z = (-j * PI) / 6
    }
    const hands = []
    for (let j = 0; j < 2; j++) {
      hands.push(
        mesh(
          clock,
          cube,
          0xffeb9c,
          0,
          0,
          clockGlb ? 0.34 : 0.08,
          0.065,
          (clockGlb ? 0.88 : 1.24) - (clockGlb ? 0.28 : 0.39) * j,
          0.045,
          true,
        ),
      )
    }
    clockHands.push(hands)
    halo(clock, 0, clockGlb ? 0.44 : 0, -0.1, 0xb682ff, 5.4, 0.52)

    // Reach 3 Floating Houses: real sculpted Caribbean Blender houses suspended in the dawn sky!
    const home = new T.Group()
    floating.add(home)
    home.position.set(bend(d) + k * 6.6, 5.2, -d)
    home.rotation.set(0, 0.38 * k + (k > 0 ? -0.35 : 0.35), k * 0.09)
    const hGeo = houseGeos[i % 3]
    if (hGeo) {
      if (!hGeo.boundingBox) hGeo.computeBoundingBox()
      const sz = new T.Vector3(),
        ctr = new T.Vector3()
      hGeo.boundingBox.getSize(sz)
      hGeo.boundingBox.getCenter(ctr)
      const hm = new T.Mesh(hGeo, houseFloatMat)
      const hScale = 3.6 / max(sz.y, 0.01)
      hm.scale.setScalar(hScale)
      hm.position.set(-ctr.x * hScale, -hGeo.boundingBox.min.y * hScale - 0.4, -ctr.z * hScale)
      home.add(hm)
      // Warm dawn glow halos under eaves & windows
      halo(home, 0, 1.35, 1.55, 0xffd078, 3.2, 0.5)
      halo(home, 0, -0.3, 0, 0x9ed2ff, 4.4, 0.28)
    } else {
      mesh(home, cube, 0xf6c682, 0, 1, 0, 3.47, 2.21, 2.4)
      mesh(home, cube, 0x385962, 0, 0.2, 0, 3.52, 0.46, 2.48)
      mesh(home, cube, 0x632c25, 0, 0.94, 1.211, 0.81, 1.97, 0.075)
      for (let a of [-1, 1]) {
        mesh(home, cube, 0xbb4828, 0, 2.46, a * 0.9, 4.1, 0.18, 2.06).rotation.x = a * 0.47
        mesh(home, cube, 0xffd675, a * 1.05, 1.2, 1.24, 0.69, 0.99, 0.081, true)
        halo(home, a * 1.05, 1.22, 1.41, 0xffc058, 1.63)
      }
    }
  }

  let dist = 0,
    x = 0,
    vel = 0,
    damage = 0,
    count = 0,
    stage = 0,
    grace = 0,
    boosts,
    active = false,
    time = 0,
    lastFrameT = 0,
    prevDip = false

  function prepare(index, perks) {
    stage = index
    boosts = perks
    phase.value = stage
    clocks.visible = stage === 1
    floating.visible = stage === 2
    sun.color.setHex([0xffb86b, 0xa892eb, 0xebc2b8][stage])
    s.fog.color.setHex([0xd88856, 0x352550, 0x6f7f9e][stage])
    sparks.material.color.setHex(stage === 1 ? 0xa7e7ff : 0xffdf78)
    mistMat.uniforms.uColor.value.setHex([0xeb9e6e, 0x6b57a8, 0xb8cceb][stage])
    splashMat.color.setHex([0xfff3d4, 0xc9d6ff, 0xedf6ff][stage])
    wakeRibbon.material.uniforms.uPhase.value = stage
    dist = x = vel = damage = count = grace = time = 0
    active = true
    burstMeta.active = false
    gateBurst.visible = false
    for (const r of gateRings) {
      r.active = false
      r.mesh.visible = false
    }
    let side = [
      [0, 2, 4, 1, -3, -4, 0, 3],
      [1, -3, 2, 4, -2, 1, 4, -3],
      [-2, 3, -3, 2, -4, 3, 0, -4],
    ][stage]
    gates.forEach((g, i) => {
      g.d = 21 + i * 28
      g.x = side[i]
      g.group.position.set(bend(g.d) + g.x, 0.95, -g.d)
      g.group.visible = true
      g.past = false
    })
    hazards.forEach((g, i) => {
      let j = i % 7
      g.d = 35 + 28 * j
      let lanes = [-4, 0, 4].sort(
        (a, b) => abs(b - (side[j] + side[j + 1]) * 0.5) - abs(a - (side[j] + side[j + 1]) * 0.5),
      )
      g.x = lanes[i < 7 ? 0 : 1]
      g.hit = false
      g.warned = false
      g.group.visible = i < 7 + stage * 3
      g.group.position.set(bend(g.d) + g.x, 0, -g.d)
    })
  }

  function step(dt, steer, speed) {
    if (!active) return
    time += dt
    grace = max(0, grace - dt)
    let rate = (7.7 + stage * 1.35) * (speed > 0 ? 1.46 : speed < 0 ? (boosts.slow ? 0.32 : 0.57) : 1)
    dist += dt * rate
    vel += (steer * 8.7 + stage * 1.14 * sin(dist * 0.157) - vel) * (1 - Math.exp(-8 * dt))
    x = limit(x + vel * dt, -5.85, 5.85)
    for (let g of gates) {
      if (g.past || dist < g.d) continue
      g.past = true
      g.group.visible = false
      if (abs(g.x - x) < (boosts.wide ? 2.42 : 1.85)) {
        count++
        tone(390 + count * 55)
        tone(780 + count * 110, 0.5, 0.08)
        spawnGateFX(bend(g.d) + g.x, -g.d)
        onGate?.(count)
        notify('Luz recuperada  ·  ' + count + ' / 8')
      } else notify('El arco quedó atrás')
    }
    for (let g of hazards) {
      if (!g.group.visible || grace > 0 || g.hit) continue
      let side = g.x + (stage > 0 ? 0.69 * sin(time * 1.59 + g.d) : 0)
      if (boosts.warn && !g.warned && g.d - dist < 12 && g.d > dist && abs(x - side) < 2.2) {
        g.warned = true
        tone(970, 0.39)
        tone(750, 0.34, 0.13)
        notify('Roca delante')
      }
      if (abs(g.d - dist) > 1.43 || abs(x - side) > 1.56) continue
      g.hit = true
      damage++
      grace = 1.65
      tone(78, 0.85)
      onHit?.(damage)
      notify('La canoa chocó con una roca')
    }
    let hp = boosts.hp - damage
    if (hp <= 0 || dist >= span) {
      active = false
      stop({ win: hp > 0 && count >= boosts.need, count, time, hp })
    }
  }

  function frame(t, intro = false) {
    const dt = min(0.08, max(0.001, t - lastFrameT || 0.016))
    lastFrameT = t
    let d = intro ? 2 + sin(t * 0.22) * 1.7 : dist
    let u = intro ? 1.3 : x,
      globalX = bend(d) + u
    water.material.uniforms.time.value = sky.material.uniforms.time.value = t
    mistMat.uniforms.uTime.value = t
    wakeRibbon.material.uniforms.uTime.value = t
    wakeRibbon.material.uniforms.uSpeed.value = intro ? 0.55 : 1.0 + stage * 0.14
    water.position.z = -d - 52
    sparks.position.set(0, sin(t * 0.65) * 0.37, -d + 5)
    boat.position.set(globalX, 0.112 + 0.036 * sin(t * 3.3), -d)
    boat.rotation.set(
      0.017 * sin(t * 2.4),
      -0.031 * vel - 0.17 * cos(d * 0.048) - 0.12 * cos(d * 0.093),
      -0.015 * vel + 0.031 * sin(t * 4),
    )
    boat.rotation.z += grace * 0.094 * sin(t * 12)

    let a = t * 4
    const grip = new T.Vector3(0.046, 0.935 + 0.066 * sin(a), -0.376 + 0.093 * cos(a))
    const shaft = new T.Vector3(0.77, -0.76, 0.59 * cos(a)).normalize()
    paddle.position.copy(grip)
    paddle.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), shaft)
    reach('L', grip)
    reach('R', grip.clone().addScaledVector(shaft, 0.56))

    // Trigger optional paddle audio hook cleanly on each paddle dip during gameplay
    const dipped = sin(a) < -0.68
    if (!intro && active && dipped && !prevDip) {
      onPaddle?.()
    }
    prevDip = dipped

    // Dynamic translucent water splash droplets clustered organically around the paddle blade
    const strokePower = max(0.12, 0.5 - 0.5 * sin(a))
    const activeDrops = intro ? 10 : splashCount
    droplets.count = activeDrops
    for (let i = 0; i < activeDrops; i++) {
      let k = (i / activeDrops + t * (intro ? 1.05 : 1.65) + sin(i * 11.7) * 0.13) % 1
      let jitter = sin(i * 31.3) * 0.26
      let px =
        globalX +
        (0.76 + k * 0.58 + jitter) +
        k * 1.9 * sin(boat.rotation.y)
      let py = 0.03 + sin(k * PI) * ((intro ? 0.14 : 0.26) * strokePower + (i % 3) * 0.035)
      let pz = -d - 0.08 + k * 1.85 + cos(i * 23.1) * 0.24
      let sc = (0.011 + 0.015 * (1 - k) * ((i % 4) * 0.25 + 0.4)) * (0.6 + 0.4 * strokePower)
      tmp.position.set(px, py, pz)
      tmp.scale.set(sc, sc * 0.7, sc * 1.35)
      tmp.rotation.set(0, i * 0.7, 0)
      tmp.updateMatrix()
      droplets.setMatrixAt(i, tmp.matrix)
    }
    droplets.instanceMatrix.needsUpdate = true

    // Gliding White Herons sweeping across the sunset / twilight / dawn sky
    herons.forEach((h, i) => {
      const cyc = t * h.speed + h.phase
      const hz = -d - h.offsetZ - 6 * sin(cyc * 0.6)
      const hx = bend(-hz) + sin(cyc) * h.ampX
      const hy = h.baseY + 0.85 * sin(cyc * 1.7 + i)
      const vx = cos(cyc) * h.ampX * h.speed
      const vz = -6 * cos(cyc * 0.6) * 0.6 * h.speed - 3.2
      h.g.position.set(hx, hy, hz)
      h.g.rotation.y = Math.atan2(vx, vz)
      h.g.rotation.z = -cos(cyc) * 0.24
      if (h.g.userData.wings) {
        const flap = sin(t * 5.2 + h.phase) * 0.38
        h.g.userData.wings[0].rotation.z = flap
        h.g.userData.wings[1].rotation.z = -flap
      }
    })

    // Position drifting mist banks ahead of the canoe along both banks
    for (const ms of mists) {
      const mz = -d - ms.zOff + ((t * 1.4) % 12)
      ms.m.position.set(bend(-mz) + ms.side * ms.xPad, ms.y, mz)
      ms.m.rotation.y = ms.side * -0.18
    }

    // Update golden arch capture shockwaves & sparkle bursts
    for (const rObj of gateRings) {
      if (!rObj.active) continue
      rObj.t += dt
      const uProg = rObj.t / rObj.dur
      if (uProg >= 1) {
        rObj.active = false
        rObj.mesh.visible = false
      } else {
        rObj.mesh.scale.setScalar(2.4 + uProg * 7.2)
        rObj.mesh.material.uniforms.uProgress.value = uProg
      }
    }
    if (burstMeta.active) {
      burstMeta.t += dt
      const bt = burstMeta.t
      if (bt > 0.95) {
        burstMeta.active = false
        gateBurst.visible = false
      } else {
        const fade = max(0, 1 - bt / 0.95)
        gateBurst.material.opacity = fade
        for (let i = 0; i < burstCount; i++) {
          const bs = burstSeeds[i]
          const rr = bs.rad * bt * 2.4
          tmp.position.set(
            burstMeta.x + cos(bs.a) * rr,
            burstMeta.y + bs.vy * bt - 1.2 * bt * bt,
            burstMeta.z + sin(bs.a) * rr * 0.6,
          )
          const sc = 0.055 * fade
          tmp.scale.set(sc, sc, sc)
          tmp.rotation.set(0, 0, 0)
          tmp.updateMatrix()
          gateBurst.setMatrixAt(i, tmp.matrix)
        }
        gateBurst.instanceMatrix.needsUpdate = true
      }
    }

    gates.forEach((g) => {
      g.mark.rotation.y = t * 2
      g.mark.position.y = 0.21 * sin(t * 3)
    })
    hazards.forEach((g) => {
      g.group.position.x = bend(g.d) + g.x + (stage > 0 ? 0.69 * sin(time * 1.59 + g.d) : 0)
    })
    if (stage === 1)
      clocks.children.forEach((m, i) => {
        m.position.y = 4.2 + 0.45 * sin(t + i)
        const pair = clockHands[i]
        const cy = clockGlb ? 0.44 : 0
        const cz = clockGlb ? 0.34 : 0.12
        for (let j = 0; j < 2; j++) {
          let ang = t * (j ? 0.42 : 2) + i,
            c = pair[j],
            len = (clockGlb ? 0.44 : 0.62) - (clockGlb ? 0.14 : 0.195) * j
          c.rotation.z = ang
          c.position.set(-len * sin(ang), cy + len * cos(ang), cz)
        }
      })
    if (stage === 2)
      floating.children.forEach((m, i) => {
        m.position.y = 5.2 + 0.62 * sin(t + i)
        m.rotation.z = 0.12 * cos(t * 0.54 + i)
      })
    if (intro) {
      cam.position.set(globalX - 4.3 + 0.4 * cos(t * 0.2), 2.17 + 0.12 * sin(t * 0.3), -d + 6.54)
      cam.lookAt(
        globalX + (cam.aspect < 0.8 ? 0.55 : -Math.min(2.34, cam.aspect * 1.54)),
        cam.aspect < 0.8 ? 2.18 : 1.54,
        -d - 3.7,
      )
    } else {
      const portrait = max(0, 1 - cam.aspect)
      cam.position.set(
        globalX * 0.72 + 0.28 * bend(d),
        3.83 + portrait * 3,
        -d + 7.64 + portrait * 6,
      )
      cam.lookAt(bend(d + 10 - portrait * 12) + u * (0.52 + 0.32 * portrait), 0.62, -d - 7.2)
    }
    sky.position.copy(cam.position)
    return s
  }
  return {
    prepare,
    frame,
    step,
    get stats() {
      return { count, hp: boosts.hp - damage, percent: dist / span, meters: Math.floor(dist), time }
    },
    preview() {
      prepare(0, {})
      active = false
      gates.forEach((g) => (g.group.visible = false))
      hazards.forEach((g) => (g.group.visible = false))
    },
  }
}
