import * as T from 'three'

// Zero-dependency WebGL2 post-processing pipeline:
// - HDR HalfFloat scene target (safe UnsignedByte fallback)
// - Selective quarter-res warm bloom pass
// - Final ACES Filmic tone mapping + subtle Caribbean golden-teal grade + gentle vignette
// - Clean standard-quality direct render bypass & 100% safe when draw calls are stubbed
export function createPostFX(gl, { quality = 'high' } = {}) {
  let mode = quality === 'standard' ? 'standard' : 'high'
  let width = 1,
    height = 1,
    pixelRatio = 1

  const mood = {
    bloom: 0.24,
    threshold: 1.02,
    exposure: 1.0,
    vignette: 0.16,
    warmth: 0.06,
  }

  let halfFloatOk = false
  try {
    const ctx = gl.getContext()
    halfFloatOk =
      !!gl.capabilities.isWebGL2 &&
      Boolean(ctx.getExtension('EXT_color_buffer_half_float') || ctx.getExtension('EXT_color_buffer_float'))
  } catch {
    halfFloatOk = false
  }

  const targetType = halfFloatOk ? T.HalfFloatType : T.UnsignedByteType
  const rtOpts = {
    type: targetType,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    format: T.RGBAFormat,
    depthBuffer: true,
    stencilBuffer: false,
  }
  const bloomOpts = {
    type: targetType,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    format: T.RGBAFormat,
    depthBuffer: false,
    stencilBuffer: false,
  }

  const sceneRT = new T.WebGLRenderTarget(2, 2, rtOpts)
  sceneRT.texture.colorSpace = T.LinearSRGBColorSpace
  const bloomA = new T.WebGLRenderTarget(2, 2, bloomOpts)
  bloomA.texture.colorSpace = T.LinearSRGBColorSpace
  const bloomB = new T.WebGLRenderTarget(2, 2, bloomOpts)
  bloomB.texture.colorSpace = T.LinearSRGBColorSpace

  const fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const fsGeo = new T.PlaneGeometry(2, 2)
  const fsVert = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`

  const extractMat = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tScene: { value: sceneRT.texture },
      uThreshold: { value: mood.threshold },
      uTexel: { value: new T.Vector2(1 / 512, 1 / 512) },
    },
    vertexShader: fsVert,
    fragmentShader: `
      uniform sampler2D tScene;
      uniform float uThreshold;
      uniform vec2 uTexel;
      varying vec2 vUv;
      vec3 bright(vec3 c) {
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        float knee = 0.16;
        float soft = clamp(l - uThreshold + knee, 0.0, 2.0 * knee);
        soft = (soft * soft) / (4.0 * knee + 1e-4);
        float contrib = max(soft, l - uThreshold) / max(l, 1e-4);
        vec3 warmBias = mix(vec3(1.0), vec3(1.14, 1.02, 0.82), 0.38);
        return clamp(c * contrib * warmBias, 0.0, 4.0);
      }
      void main() {
        vec2 o = uTexel * 1.25;
        vec3 c = (
          bright(texture2D(tScene, vUv + vec2(-o.x, -o.y)).rgb) +
          bright(texture2D(tScene, vUv + vec2( o.x, -o.y)).rgb) +
          bright(texture2D(tScene, vUv + vec2(-o.x,  o.y)).rgb) +
          bright(texture2D(tScene, vUv + vec2( o.x,  o.y)).rgb)
        ) * 0.25;
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  })

  const blurMat = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tInput: { value: bloomA.texture },
      uDir: { value: new T.Vector2(1 / 256, 0) },
    },
    vertexShader: fsVert,
    fragmentShader: `
      uniform sampler2D tInput;
      uniform vec2 uDir;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tInput, vUv).rgb * 0.227027;
        c += (texture2D(tInput, vUv + uDir * 1.384615).rgb + texture2D(tInput, vUv - uDir * 1.384615).rgb) * 0.316216;
        c += (texture2D(tInput, vUv + uDir * 3.230769).rgb + texture2D(tInput, vUv - uDir * 3.230769).rgb) * 0.070270;
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  })

  const compositeMat = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tScene: { value: sceneRT.texture },
      tBloom: { value: bloomA.texture },
      uBloom: { value: mood.bloom },
      uExposure: { value: mood.exposure },
      uVignette: { value: mood.vignette },
      uWarmth: { value: mood.warmth },
      uTexel: { value: new T.Vector2(1 / 1280, 1 / 800) },
      uLinearInput: { value: halfFloatOk ? 1.0 : 0.0 },
    },
    vertexShader: fsVert,
    fragmentShader: `
      uniform sampler2D tScene;
      uniform sampler2D tBloom;
      uniform float uBloom;
      uniform float uExposure;
      uniform float uVignette;
      uniform float uWarmth;
      uniform vec2 uTexel;
      uniform float uLinearInput;
      varying vec2 vUv;

      vec3 acesFilm(vec3 x) {
        const float a = 2.51;
        const float b = 0.03;
        const float c = 2.43;
        const float d = 0.59;
        const float e = 0.14;
        return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
      }

      vec3 linearToSRGB(vec3 c) {
        vec3 lo = c * 12.92;
        vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
        return mix(lo, hi, step(vec3(0.0031308), c));
      }

      void main() {
        vec3 center = texture2D(tScene, vUv).rgb;
        // Subtle 4-tap edge smoothing (lightweight FXAA-lite) for crisp offscreen rendering
        vec3 n = texture2D(tScene, vUv + vec2(0.0, uTexel.y)).rgb;
        vec3 s = texture2D(tScene, vUv - vec2(0.0, uTexel.y)).rgb;
        vec3 e = texture2D(tScene, vUv + vec2(uTexel.x, 0.0)).rgb;
        vec3 w = texture2D(tScene, vUv - vec2(uTexel.x, 0.0)).rgb;
        float lc = dot(center, vec3(0.299, 0.587, 0.114));
        float lmin = min(lc, min(min(dot(n, vec3(0.299, 0.587, 0.114)), dot(s, vec3(0.299, 0.587, 0.114))),
                                 min(dot(e, vec3(0.299, 0.587, 0.114)), dot(w, vec3(0.299, 0.587, 0.114)))));
        float lmax = max(lc, max(max(dot(n, vec3(0.299, 0.587, 0.114)), dot(s, vec3(0.299, 0.587, 0.114))),
                                 max(dot(e, vec3(0.299, 0.587, 0.114)), dot(w, vec3(0.299, 0.587, 0.114)))));
        float edge = smoothstep(0.08, 0.28, lmax - lmin);
        vec3 base = mix(center, (center * 2.0 + n + s + e + w) / 6.0, edge * 0.42);

        vec3 glow = texture2D(tBloom, vUv).rgb;
        vec3 col = base + glow * uBloom;

        col *= uExposure;
        col = acesFilm(col);

        // Subtle Caribbean golden-hour highlight warmth & deep-teal shadow balance
        float lum = dot(col, vec3(0.299, 0.587, 0.114));
        vec3 shadowTint = vec3(0.95, 1.01, 1.04);
        vec3 hiTint = vec3(1.04, 1.005, 0.94);
        col *= mix(vec3(1.0), mix(shadowTint, hiTint, smoothstep(0.18, 0.82, lum)), uWarmth * 2.1);

        // Gentle filmic saturation lift
        col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, 1.06);

        // Gentle edge vignette
        vec2 p = vUv * 2.0 - 1.0;
        float vig = 1.0 - smoothstep(0.62, 1.52, dot(p, p)) * uVignette;
        col *= vig;

        col = linearToSRGB(clamp(col, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })

  const extractScene = new T.Scene()
  extractScene.add(new T.Mesh(fsGeo, extractMat))
  const blurScene = new T.Scene()
  blurScene.add(new T.Mesh(fsGeo, blurMat))
  const compositeScene = new T.Scene()
  compositeScene.add(new T.Mesh(fsGeo, compositeMat))

  function resize(w, h, pr = gl.getPixelRatio()) {
    width = Math.max(1, Math.floor(w))
    height = Math.max(1, Math.floor(h))
    pixelRatio = Math.max(0.5, pr || 1)
    const pw = Math.max(2, Math.floor(width * pixelRatio))
    const ph = Math.max(2, Math.floor(height * pixelRatio))
    const bw = Math.max(2, Math.floor(pw / 4))
    const bh = Math.max(2, Math.floor(ph / 4))
    sceneRT.setSize(pw, ph)
    bloomA.setSize(bw, bh)
    bloomB.setSize(bw, bh)
    extractMat.uniforms.uTexel.value.set(1 / pw, 1 / ph)
    compositeMat.uniforms.uTexel.value.set(1 / pw, 1 / ph)
  }

  function setQuality(q) {
    mode = q === 'standard' ? 'standard' : 'high'
  }

  function setMood(opts = {}) {
    if (opts.bloom !== undefined) {
      mood.bloom = opts.bloom
      compositeMat.uniforms.uBloom.value = opts.bloom
    }
    if (opts.threshold !== undefined) {
      mood.threshold = opts.threshold
      extractMat.uniforms.uThreshold.value = opts.threshold
    }
    if (opts.exposure !== undefined) {
      mood.exposure = opts.exposure
      compositeMat.uniforms.uExposure.value = opts.exposure
    }
    if (opts.vignette !== undefined) {
      mood.vignette = opts.vignette
      compositeMat.uniforms.uVignette.value = opts.vignette
    }
    if (opts.warmth !== undefined) {
      mood.warmth = opts.warmth
      compositeMat.uniforms.uWarmth.value = opts.warmth
    }
  }

  let lastSceneStats = { calls: 0, triangles: 0 }

  function render(scene, cam) {
    if (mode === 'standard') {
      gl.setRenderTarget(null)
      gl.render(scene, cam)
      lastSceneStats = { calls: gl.info.render.calls, triangles: gl.info.render.triangles }
      return
    }
    const prevTarget = gl.getRenderTarget()
    const prevTone = gl.toneMapping
    const prevExposure = gl.toneMappingExposure

    // Render linear HDR scene into sceneRT
    gl.toneMapping = T.NoToneMapping
    gl.setRenderTarget(sceneRT)
    gl.render(scene, cam)
    lastSceneStats = { calls: gl.info.render.calls, triangles: gl.info.render.triangles }

    // Bright extract -> quarter-res bloomA
    gl.setRenderTarget(bloomA)
    gl.render(extractScene, fsCam)

    // Separable Gaussian blur passes (2 iterations for soft painterly halo)
    const bw = Math.max(2, bloomA.width)
    const bh = Math.max(2, bloomA.height)
    for (let pass = 0; pass < 2; pass++) {
      const spread = pass === 0 ? 1.0 : 1.75
      blurMat.uniforms.tInput.value = bloomA.texture
      blurMat.uniforms.uDir.value.set(spread / bw, 0)
      gl.setRenderTarget(bloomB)
      gl.render(blurScene, fsCam)

      blurMat.uniforms.tInput.value = bloomB.texture
      blurMat.uniforms.uDir.value.set(0, spread / bh)
      gl.setRenderTarget(bloomA)
      gl.render(blurScene, fsCam)
    }

    // Final composite to screen (handles ACES Filmic + grade + vignette + sRGB)
    gl.setRenderTarget(prevTarget)
    gl.render(compositeScene, fsCam)

    gl.toneMapping = prevTone
    gl.toneMappingExposure = prevExposure
  }

  function dispose() {
    sceneRT.dispose()
    bloomA.dispose()
    bloomB.dispose()
    fsGeo.dispose()
    extractMat.dispose()
    blurMat.dispose()
    compositeMat.dispose()
  }

  return {
    render,
    resize,
    setQuality,
    getQuality: () => mode,
    getLastSceneStats: () => ({ ...lastSceneStats }),
    setMood,
    dispose,
  }
}
