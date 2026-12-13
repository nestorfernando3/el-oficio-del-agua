// Spatial Web Audio, MusicGen Soundtrack Crossfader & Caribbean Foley Engine
// for "Macondo · El oficio del agua".
// Zero external dependencies; completely safe in headless/offline browsers.

const MODE_TRACK = {
  village: 'musica_pueblo',
  indoor: 'musica_encantos',
  river: 'musica_cienaga',
  cover: 'musica_cienaga',
  court: 'musica_patio',
  ending: 'musica_patio',
}

const CROSSFADE_SEC = 1.6
const REVERB_WET_MAX = 0.75
const REVERB_WET_INDOOR = 0.36
const REVERB_WET_COURT = 0.22
const REVERB_MUSIC_SEND_INDOOR = 0.18
const REVERB_AMB_SEND_INDOOR = 0.10
const REVERB_TIME_CONST = 0.25

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v
}

function musicSendForWet(wet) {
  if (wet <= 0.0001) return 0.0
  return clamp((wet / REVERB_WET_INDOOR) * REVERB_MUSIC_SEND_INDOOR, 0, REVERB_MUSIC_SEND_INDOOR)
}

function ambSendForWet(wet) {
  if (wet <= 0.0001) return 0.0
  return clamp((wet / REVERB_WET_INDOOR) * REVERB_AMB_SEND_INDOOR, 0, REVERB_AMB_SEND_INDOOR)
}

export function createReverbImpulse(ac, duration = 1.9, decay = 2.6) {
  const sr = ac.sampleRate || 44100
  const safeDur = clamp(Number.isFinite(duration) ? duration : 1.9, 0.15, 6.0)
  const safeDecay = clamp(Number.isFinite(decay) ? decay : 2.6, 0.4, 8.0)
  const len = Math.max(1, Math.floor(sr * safeDur))
  const buf = ac.createBuffer(2, len, sr)

  // Warm colonial cedar-and-stone early reflections (12–68 ms), stereo-decorrelated
  const earlyTaps = [
    [12.4, 0.50, 0.34],
    [17.9, -0.33, 0.46],
    [24.6, 0.39, -0.29],
    [32.5, -0.27, 0.35],
    [41.2, 0.29, -0.24],
    [49.8, -0.21, 0.25],
    [58.7, 0.18, -0.17],
    [66.9, -0.14, 0.16],
  ]

  // Gentle 1-pole high-pass (~110 Hz) to keep the room tail crystalline without sub-bass mud
  const hpAlpha = 1 - Math.exp((-2 * Math.PI * 110) / sr)
  const decayMul = Math.exp(-(safeDecay * 1.35) / sr)
  const fcStart = 6800
  const fcEnd = 900
  const fcMul = Math.pow(fcEnd / fcStart, 1 / len)
  const onsetSamples = Math.max(1, Math.floor(sr * 0.032))
  const endFadeStart = Math.floor(len * 0.92)
  const endFadeLen = Math.max(1, len - endFadeStart)

  // Warm cedar-damped reflection pulse (~2.9 kHz LP), normalized for sample-rate independence
  const erTau = Math.max(1, sr * 0.000055)
  const erSpread = Math.max(3, Math.round(sr * 0.00028))
  let erNorm = 0
  for (let j = 0; j < erSpread; j++) erNorm += Math.exp(-j / erTau)

  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch)
    let lpState = 0
    let hpState = 0
    let expEnv = 1.0
    let fc = fcStart
    let lpAlpha = 1 - Math.exp((-2 * Math.PI * fc) / sr)

    // 1. Smooth exponentially decaying stereo tail with exponential HF air absorption
    for (let i = 0; i < len; i++) {
      if ((i & 31) === 0) {
        lpAlpha = 1 - Math.exp((-2 * Math.PI * fc) / sr)
      }
      const onset = i < onsetSamples ? i / onsetSamples : 1.0
      const endTaper = i > endFadeStart ? (len - i) / endFadeLen : 1.0
      const env = expEnv * onset * endTaper

      const white = Math.random() * 2 - 1
      lpState += lpAlpha * (white - lpState)
      hpState += hpAlpha * (lpState - hpState)
      data[i] = (lpState - hpState) * env * 0.56

      expEnv *= decayMul
      fc *= fcMul
    }

    // 2. Inject early reflections (12–68 ms) with subtle L/R stone-and-cedar asymmetry
    for (let k = 0; k < earlyTaps.length; k++) {
      const [ms, gL, gR] = earlyTaps[k]
      const tapGain = ch === 0 ? gL : gR
      const idx0 = Math.floor(((ms + (ch === 1 ? 0.45 : 0)) * 0.001) * sr)
      for (let j = 0; j < erSpread; j++) {
        const idx = idx0 + j
        if (idx >= len) break
        data[idx] += (tapGain * Math.exp(-j / erTau)) / erNorm
      }
    }

    // 3. Peak-safety normalization
    let peak = 0
    for (let i = 0; i < len; i++) {
      const a = Math.abs(data[i])
      if (a > peak) peak = a
    }
    if (peak > 0.88) {
      const scale = 0.88 / peak
      for (let i = 0; i < len; i++) data[i] *= scale
    }
  }

  return buf
}

function base64ToArrayBuffer(dataUri) {
  if (typeof dataUri !== 'string' || !dataUri) return null
  const comma = dataUri.indexOf(',')
  const b64 = comma >= 0 ? dataUri.slice(comma + 1) : dataUri
  if (typeof atob !== 'function') return null
  const bin = atob(b64)
  const len = bin.length
  const bytes = new Uint8Array(len)
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i)
  return bytes.buffer
}

function createNoiseBuffer(ac, seconds = 4, color = 'pink') {
  const len = Math.max(1, Math.floor(ac.sampleRate * seconds))
  const buf = ac.createBuffer(2, len, ac.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch)
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0,
      brown = 0
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1
      if (color === 'white') {
        data[i] = white * 0.5
      } else if (color === 'brown') {
        brown = (brown + 0.02 * white) / 1.02
        data[i] = brown * 3.1
      } else {
        // Paul Kellet pink noise filter
        b0 = 0.99886 * b0 + white * 0.0555179
        b1 = 0.99332 * b1 + white * 0.0750759
        b2 = 0.96900 * b2 + white * 0.1538520
        b3 = 0.86650 * b3 + white * 0.3104856
        b4 = 0.55000 * b4 + white * 0.5329522
        b5 = -0.7616 * b5 - white * 0.0168980
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.085
        b6 = white * 0.115926
      }
    }
    // Seamless circular edge crossfade (last 0.15s blended into first 0.15s)
    const fade = Math.min(Math.floor(ac.sampleRate * 0.15), Math.floor(len / 4))
    for (let i = 0; i < fade; i++) {
      const a = i / fade
      data[i] = data[i] * a + data[len - fade + i] * (1 - a)
    }
  }
  return buf
}

export function createAudio({ audioMap = {}, enabled = true } = {}) {
  let isEnabled = enabled !== false
  let ac = null
  let masterGain = null
  let compressor = null
  let musicBus = null
  let ambBus = null
  let sfxBus = null
  let reverbConvolver = null
  let reverbWetGain = null
  let reverbSendSfx = null
  let reverbSendMusic = null
  let reverbSendAmb = null
  let reverbLevel = 0.0
  let scheduledReverb = null

  // Cached decoded soundtrack buffers
  const buffers = new Map()
  const decoding = new Map()
  let currentMode = 'cover'
  let desiredTrack = MODE_TRACK.cover
  let activeTrackKey = null
  let activeSlot = null // { src, gain }

  // Continuous ambient nodes
  let amb = null
  let whiteNoiseBuf = null
  let stepSide = 1
  let nextBirdT = 2.4
  let nextCrackleT = 0
  let nextDropT = 0
  let nextTowerBellT = 9.0

  function getAudioContextClass() {
    if (typeof window === 'undefined') return null
    return window.AudioContext || window.webkitAudioContext || null
  }

  function canSound() {
    return !!(isEnabled && ac && ac.state === 'running')
  }

  function makePanner(pan = 0) {
    if (!ac) return null
    if (typeof ac.createStereoPanner === 'function') {
      const p = ac.createStereoPanner()
      p.pan.value = clamp(pan, -0.95, 0.95)
      return p
    }
    return null
  }

  function connectOut(node, dest = sfxBus, pan = 0) {
    if (!node || !dest) return
    const p = pan !== 0 ? makePanner(pan) : null
    if (p) {
      node.connect(p)
      p.connect(dest)
    } else {
      node.connect(dest)
    }
  }

  function initGraph() {
    if (ac) return true
    const Ctx = getAudioContextClass()
    if (!Ctx) return false
    try {
      ac = new Ctx()

      masterGain = ac.createGain()
      masterGain.gain.value = isEnabled ? 0.92 : 0.00001

      if (typeof ac.createDynamicsCompressor === 'function') {
        compressor = ac.createDynamicsCompressor()
        compressor.threshold.value = -13
        compressor.knee.value = 18
        compressor.ratio.value = 3.2
        compressor.attack.value = 0.008
        compressor.release.value = 0.18
        compressor.connect(masterGain)
      } else {
        compressor = masterGain
      }
      masterGain.connect(ac.destination)

      musicBus = ac.createGain()
      musicBus.gain.value = 0.34
      musicBus.connect(compressor)

      ambBus = ac.createGain()
      ambBus.gain.value = 0.86
      ambBus.connect(compressor)

      sfxBus = ac.createGain()
      sfxBus.gain.value = 0.96
      sfxBus.connect(compressor)

      // Parallel procedural ConvolverNode spatial reverb bus (guarded for headless/limited browsers)
      if (typeof ac.createConvolver === 'function') {
        try {
          reverbConvolver = ac.createConvolver()
          reverbConvolver.normalize = true
          reverbConvolver.buffer = createReverbImpulse(ac, 1.9, 2.6)

          reverbWetGain = ac.createGain()
          reverbWetGain.gain.value = reverbLevel

          reverbSendSfx = ac.createGain()
          reverbSendSfx.gain.value = 1.0

          reverbSendMusic = ac.createGain()
          reverbSendMusic.gain.value = musicSendForWet(reverbLevel)

          reverbSendAmb = ac.createGain()
          reverbSendAmb.gain.value = ambSendForWet(reverbLevel)

          sfxBus.connect(reverbSendSfx)
          reverbSendSfx.connect(reverbConvolver)

          musicBus.connect(reverbSendMusic)
          reverbSendMusic.connect(reverbConvolver)

          ambBus.connect(reverbSendAmb)
          reverbSendAmb.connect(reverbConvolver)

          reverbConvolver.connect(reverbWetGain)
          reverbWetGain.connect(compressor)
          scheduledReverb = reverbLevel
        } catch {
          reverbConvolver = null
          reverbWetGain = null
          reverbSendSfx = null
          reverbSendMusic = null
          reverbSendAmb = null
          scheduledReverb = null
        }
      }

      whiteNoiseBuf = createNoiseBuffer(ac, 2.0, 'white')
      initAmbientLayers()
      return true
    } catch {
      ac = null
      return false
    }
  }

  function initAmbientLayers() {
    if (!ac || amb) return
    try {
      const pinkBuf = createNoiseBuffer(ac, 6.0, 'pink')
      const brownBuf = createNoiseBuffer(ac, 6.0, 'brown')

      // 1. River babble (dual bandpass layers: warm stream body + sparkling riffles)
      const riverSrc = ac.createBufferSource()
      riverSrc.buffer = pinkBuf
      riverSrc.loop = true

      const riverBodyFilter = ac.createBiquadFilter()
      riverBodyFilter.type = 'bandpass'
      riverBodyFilter.frequency.value = 330
      riverBodyFilter.Q.value = 0.85

      const riverSparkleFilter = ac.createBiquadFilter()
      riverSparkleFilter.type = 'bandpass'
      riverSparkleFilter.frequency.value = 1420
      riverSparkleFilter.Q.value = 1.35

      const riverBodyGain = ac.createGain()
      riverBodyGain.gain.value = 0.72
      const riverSparkleGain = ac.createGain()
      riverSparkleGain.gain.value = 0.34

      const riverMaster = ac.createGain()
      riverMaster.gain.value = 0.0

      // Gentle LFOs for natural water motion
      const lfo1 = ac.createOscillator()
      const lfo1Gain = ac.createGain()
      lfo1.frequency.value = 0.19
      lfo1Gain.gain.value = 55
      lfo1.connect(lfo1Gain).connect(riverBodyFilter.frequency)

      const lfo2 = ac.createOscillator()
      const lfo2Gain = ac.createGain()
      lfo2.frequency.value = 0.33
      lfo2Gain.gain.value = 260
      lfo2.connect(lfo2Gain).connect(riverSparkleFilter.frequency)

      riverSrc.connect(riverBodyFilter).connect(riverBodyGain).connect(riverMaster)
      riverSrc.connect(riverSparkleFilter).connect(riverSparkleGain).connect(riverMaster)
      riverMaster.connect(ambBus)

      // 2. Caribbean palm breeze
      const breezeSrc = ac.createBufferSource()
      breezeSrc.buffer = brownBuf
      breezeSrc.loop = true
      const breezeFilter = ac.createBiquadFilter()
      breezeFilter.type = 'bandpass'
      breezeFilter.frequency.value = 340
      breezeFilter.Q.value = 0.75
      const breezeGain = ac.createGain()
      breezeGain.gain.value = 0.0
      breezeSrc.connect(breezeFilter).connect(breezeGain).connect(ambBus)

      // 3. Tropical rain wash
      const rainSrc = ac.createBufferSource()
      rainSrc.buffer = pinkBuf
      rainSrc.loop = true
      const rainHP = ac.createBiquadFilter()
      rainHP.type = 'highpass'
      rainHP.frequency.value = 1250
      const rainLP = ac.createBiquadFilter()
      rainLP.type = 'lowpass'
      rainLP.frequency.value = 5800
      const rainGain = ac.createGain()
      rainGain.gain.value = 0.0
      rainSrc.connect(rainHP).connect(rainLP).connect(rainGain).connect(ambBus)

      // 4. Distant pottery kiln hearth glow
      const kilnSrc = ac.createBufferSource()
      kilnSrc.buffer = brownBuf
      kilnSrc.loop = true
      const kilnFilter = ac.createBiquadFilter()
      kilnFilter.type = 'bandpass'
      kilnFilter.frequency.value = 98
      kilnFilter.Q.value = 1.1
      const kilnGain = ac.createGain()
      kilnGain.gain.value = 0.0
      kilnSrc.connect(kilnFilter).connect(kilnGain).connect(ambBus)

      riverSrc.start()
      breezeSrc.start()
      rainSrc.start()
      kilnSrc.start()
      lfo1.start()
      lfo2.start()

      amb = {
        riverMaster,
        riverSparkleGain,
        breezeFilter,
        breezeGain,
        rainLP,
        rainGain,
        kilnGain,
      }
    } catch {
      amb = null
    }
  }

  function decodeTrack(key) {
    if (!ac || !key || buffers.has(key) || decoding.has(key)) return
    const uri = audioMap && audioMap[key]
    if (!uri) return

    const loadBuffer = uri.startsWith('data:')
      ? Promise.resolve(base64ToArrayBuffer(uri))
      : typeof fetch === 'function'
        ? fetch(uri)
            .then((r) => (r && r.ok ? r.arrayBuffer() : null))
            .catch(() => null)
        : Promise.resolve(null)

    const prom = loadBuffer
      .then((ab) => {
        if (!ab || !ac) return null
        return new Promise((resolve) => {
          try {
            const res = ac.decodeAudioData(
              ab,
              (decoded) => resolve(decoded || null),
              () => resolve(null),
            )
            if (res && typeof res.then === 'function') {
              res.then((decoded) => resolve(decoded || null)).catch(() => resolve(null))
            }
          } catch {
            resolve(null)
          }
        })
      })
      .then((buf) => {
        decoding.delete(key)
        if (buf) {
          buffers.set(key, buf)
          if (desiredTrack === key && activeTrackKey !== key && isEnabled) {
            crossfadeToTrack(key)
          }
        }
      })
    decoding.set(key, prom)
  }

  function decodeAllLazy() {
    if (!ac || !audioMap) return
    // Prioritize current desired track first, then decode remaining tracks
    if (desiredTrack && audioMap[desiredTrack]) decodeTrack(desiredTrack)
    for (const k of Object.keys(audioMap)) {
      if (k !== desiredTrack) decodeTrack(k)
    }
  }

  function crossfadeToTrack(trackKey) {
    if (!ac || !musicBus || !trackKey) return
    const buf = buffers.get(trackKey)
    if (!buf) {
      decodeTrack(trackKey)
      return
    }
    if (activeTrackKey === trackKey && activeSlot) return

    try {
      const now = ac.currentTime
      // Fade out previous slot smoothly
      if (activeSlot) {
        const old = activeSlot
        try {
          const curVal = old.gain.gain.value
          old.gain.gain.cancelScheduledValues(now)
          old.gain.gain.setValueAtTime(Math.max(0.0001, curVal), now)
          old.gain.gain.linearRampToValueAtTime(0.0001, now + CROSSFADE_SEC)
          old.src.stop(now + CROSSFADE_SEC + 0.12)
        } catch {}
        activeSlot = null
      }

      // Spin up new seamless looping track with equal-power style smooth fade-in
      const src = ac.createBufferSource()
      src.buffer = buf
      src.loop = true

      const gain = ac.createGain()
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(1.0, now + CROSSFADE_SEC)

      src.connect(gain).connect(musicBus)
      src.start(now)

      activeSlot = { src, gain }
      activeTrackKey = trackKey
    } catch {}
  }

  // -------------------------------------------------------------------------
  // Multi-Species Colombian Caribbean Birdsong FM Synthesizer
  // -------------------------------------------------------------------------

  function triggerBirdsong(pan) {
    if (!canSound()) return
    try {
      const now = ac.currentTime
      const roll = Math.random()

      if (roll < 0.42) {
        // Bichofué (Great Kiskadee) — crisp 3-syllable rising-falling FM call
        const syllables = [
          { off: 0.0, dur: 0.075, f0: 1920, f1: 2480, f2: 2320, modR: 2.08, modIdx: 240, v: 0.017 },
          { off: 0.11, dur: 0.068, f0: 2080, f1: 2640, f2: 2420, modR: 2.12, modIdx: 220, v: 0.016 },
          { off: 0.22, dur: 0.175, f0: 2180, f1: 3120, f2: 2520, modR: 1.96, modIdx: 310, v: 0.022 },
        ]
        const pitchJitter = 0.94 + Math.random() * 0.12
        for (const s of syllables) {
          const car = ac.createOscillator()
          const mod = ac.createOscillator()
          const modG = ac.createGain()
          const env = ac.createGain()
          const t0 = now + s.off

          car.type = 'sine'
          car.frequency.setValueAtTime(s.f0 * pitchJitter, t0)
          car.frequency.exponentialRampToValueAtTime(s.f1 * pitchJitter, t0 + s.dur * 0.48)
          car.frequency.exponentialRampToValueAtTime(s.f2 * pitchJitter, t0 + s.dur)

          mod.type = 'sine'
          mod.frequency.setValueAtTime(s.f0 * s.modR * pitchJitter, t0)
          modG.gain.setValueAtTime(s.modIdx, t0)
          modG.gain.exponentialRampToValueAtTime(20, t0 + s.dur)

          env.gain.setValueAtTime(0.0001, t0)
          env.gain.linearRampToValueAtTime(s.v, t0 + 0.014)
          env.gain.exponentialRampToValueAtTime(0.0001, t0 + s.dur)

          mod.connect(modG).connect(car.frequency)
          car.connect(env)
          connectOut(env, ambBus, pan)

          car.start(t0)
          mod.start(t0)
          car.stop(t0 + s.dur + 0.02)
          mod.stop(t0 + s.dur + 0.02)
        }
      } else if (roll < 0.76) {
        // Azulejo (Blue-gray Tanager) — airy high liquid FM warble trill
        const count = 4 + Math.floor(Math.random() * 3)
        const base = 2650 + Math.random() * 520
        for (let i = 0; i < count; i++) {
          const t0 = now + i * 0.088
          const dur = 0.072 + Math.random() * 0.025
          const fStart = base * (0.92 + ((i % 3) * 0.09))
          const fEnd = fStart * (i % 2 === 0 ? 1.16 : 0.88)

          const car = ac.createOscillator()
          const mod = ac.createOscillator()
          const modG = ac.createGain()
          const env = ac.createGain()

          car.type = 'sine'
          car.frequency.setValueAtTime(fStart, t0)
          car.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur)

          mod.type = 'sine'
          mod.frequency.value = 34 + Math.random() * 14
          modG.gain.value = 115

          env.gain.setValueAtTime(0.0001, t0)
          env.gain.linearRampToValueAtTime(0.015, t0 + 0.012)
          env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

          mod.connect(modG).connect(car.frequency)
          car.connect(env)
          connectOut(env, ambBus, pan)

          car.start(t0)
          mod.start(t0)
          car.stop(t0 + dur + 0.02)
          mod.stop(t0 + dur + 0.02)
        }
      } else {
        // Tórtola / Caribbean Dove — warm wooden 3-note FM coo
        const notes = [
          { off: 0.0, dur: 0.28, f0: 515, f1: 585, v: 0.020 },
          { off: 0.34, dur: 0.22, f0: 565, f1: 525, v: 0.017 },
          { off: 0.62, dur: 0.42, f0: 505, f1: 455, v: 0.021 },
        ]
        const jitter = 0.94 + Math.random() * 0.1
        for (const n of notes) {
          const t0 = now + n.off
          const car = ac.createOscillator()
          const vib = ac.createOscillator()
          const vibG = ac.createGain()
          const lp = ac.createBiquadFilter()
          const env = ac.createGain()

          car.type = 'triangle'
          car.frequency.setValueAtTime(n.f0 * jitter, t0)
          car.frequency.exponentialRampToValueAtTime(n.f1 * jitter, t0 + n.dur)

          vib.type = 'sine'
          vib.frequency.value = 6.5
          vibG.gain.value = 9

          lp.type = 'lowpass'
          lp.frequency.value = 950

          env.gain.setValueAtTime(0.0001, t0)
          env.gain.linearRampToValueAtTime(n.v, t0 + 0.065)
          env.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur)

          vib.connect(vibG).connect(car.frequency)
          car.connect(lp).connect(env)
          connectOut(env, ambBus, pan)

          car.start(t0)
          vib.start(t0)
          car.stop(t0 + n.dur + 0.03)
          vib.stop(t0 + n.dur + 0.03)
        }
      }
    } catch {}
  }

  function triggerEmberCrackle(intensity) {
    if (!canSound() || !whiteNoiseBuf) return
    try {
      const now = ac.currentTime
      const src = ac.createBufferSource()
      src.buffer = whiteNoiseBuf
      const bp = ac.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 2100 + Math.random() * 3400
      bp.Q.value = 3.2
      const env = ac.createGain()
      const vol = (0.018 + Math.random() * 0.028) * intensity
      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime(vol, now + 0.002)
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.016 + Math.random() * 0.014)
      src.connect(bp).connect(env)
      connectOut(env, ambBus, -0.55 + Math.random() * 0.3)
      src.start(now, Math.random() * 1.2, 0.04)
    } catch {}
  }

  function triggerRainDroplet(inside) {
    if (!canSound()) return
    try {
      const now = ac.currentTime
      const o = ac.createOscillator()
      const env = ac.createGain()
      const f = inside ? 900 + Math.random() * 1200 : 1600 + Math.random() * 2400
      o.type = 'sine'
      o.frequency.setValueAtTime(f, now)
      o.frequency.exponentialRampToValueAtTime(f * 1.32, now + 0.024)
      const vol = (inside ? 0.005 : 0.009) * (0.6 + Math.random() * 0.8)
      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime(vol, now + 0.003)
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.032)
      o.connect(env)
      connectOut(env, ambBus, (Math.random() - 0.5) * 1.4)
      o.start(now)
      o.stop(now + 0.038)
    } catch {}
  }

  // -------------------------------------------------------------------------
  // Public API Methods
  // -------------------------------------------------------------------------

  function wake() {
    if (!initGraph()) return
    try {
      if (ac.state === 'suspended') {
        ac.resume().then(() => {
          decodeAllLazy()
          if (isEnabled && desiredTrack && buffers.has(desiredTrack)) {
            crossfadeToTrack(desiredTrack)
          }
        }).catch(() => {})
      } else {
        decodeAllLazy()
        if (isEnabled && desiredTrack && buffers.has(desiredTrack)) {
          crossfadeToTrack(desiredTrack)
        }
      }
    } catch {}
  }

  function setEnabled(bool) {
    isEnabled = !!bool
    if (!ac || !masterGain) {
      if (isEnabled) wake()
      return
    }
    try {
      const now = ac.currentTime
      masterGain.gain.cancelScheduledValues(now)
      masterGain.gain.setTargetAtTime(isEnabled ? 0.92 : 0.0, now, 0.08)
      if (isEnabled) {
        if (ac.state === 'suspended') ac.resume().catch(() => {})
        decodeAllLazy()
        if (desiredTrack && buffers.has(desiredTrack)) {
          crossfadeToTrack(desiredTrack)
        }
      }
    } catch {}
  }

  function setReverb(wet = 0) {
    const next = clamp(Number.isFinite(wet) ? wet : 0, 0, REVERB_WET_MAX)
    reverbLevel = next
    if (!ac || !reverbWetGain) return
    if (scheduledReverb !== null && Math.abs(next - scheduledReverb) < 1e-5) return
    scheduledReverb = next
    try {
      const now = ac.currentTime
      reverbWetGain.gain.setTargetAtTime(next, now, REVERB_TIME_CONST)
      if (reverbSendMusic) {
        reverbSendMusic.gain.setTargetAtTime(musicSendForWet(next), now, REVERB_TIME_CONST)
      }
      if (reverbSendAmb) {
        reverbSendAmb.gain.setTargetAtTime(ambSendForWet(next), now, REVERB_TIME_CONST)
      }
    } catch {}
  }

  function getReverbLevel() {
    return reverbLevel
  }

  function setMode(modeName) {
    if (!modeName) return
    currentMode = modeName
    setReverb(modeName === 'indoor' ? REVERB_WET_INDOOR : modeName === 'court' ? REVERB_WET_COURT : 0.0)
    const nextTrack = MODE_TRACK[modeName] || (audioMap && audioMap[modeName] ? modeName : null)
    if (!nextTrack) return
    desiredTrack = nextTrack
    if (ac && isEnabled) {
      if (buffers.has(nextTrack)) {
        crossfadeToTrack(nextTrack)
      } else {
        decodeTrack(nextTrack)
      }
    }
  }

  function updateAmbient({ mode = currentMode, x = 0, z = 0, rain = false, inside = false, t = 0 } = {}) {
    const isIndoor = inside === true || mode === 'indoor'
    setReverb(isIndoor ? REVERB_WET_INDOOR : mode === 'court' ? REVERB_WET_COURT : 0.0)
    if (!canSound() || !amb) return
    try {
      const now = ac.currentTime

      // 1. River babble attenuation
      let riverLevel = 0.0
      let sparkleLevel = 0.34
      if (isIndoor) {
        riverLevel = 0.022
        sparkleLevel = 0.08
      } else if (mode === 'river') {
        riverLevel = 0.20
        sparkleLevel = 0.42
      } else if (mode === 'cover') {
        riverLevel = 0.13
        sparkleLevel = 0.32
      } else if (mode === 'court' || mode === 'ending') {
        riverLevel = 0.068
        sparkleLevel = 0.18
      } else {
        // Village: river runs along z = 21
        const dz = Math.abs(z - 21)
        riverLevel = 0.21 * Math.exp(-(dz * dz) / 250) + 0.016 * Math.exp(-dz / 44)
        sparkleLevel = 0.18 + 0.30 * Math.exp(-dz / 18)
      }
      amb.riverMaster.gain.setTargetAtTime(riverLevel, now, 0.22)
      amb.riverSparkleGain.gain.setTargetAtTime(sparkleLevel, now, 0.22)

      // 2. Warm Caribbean palm breeze swells
      const breezeWave = 0.56 + 0.28 * Math.sin(t * 0.23) + 0.16 * Math.sin(t * 0.51 + 1.1)
      let breezeBase = isIndoor ? 0.015 : mode === 'court' ? 0.032 : 0.078
      if (rain) breezeBase *= 1.35
      amb.breezeGain.gain.setTargetAtTime(breezeBase * breezeWave, now, 0.28)
      amb.breezeFilter.frequency.setTargetAtTime(isIndoor ? 190 : 250 + 190 * breezeWave, now, 0.3)

      // 3. Rain wash & micro-droplets
      const rainTarget = rain ? (isIndoor ? 0.052 : 0.135) : 0.0
      amb.rainGain.gain.setTargetAtTime(rainTarget, now, 0.4)
      amb.rainLP.frequency.setTargetAtTime(isIndoor ? 2100 : 5800, now, 0.35)
      if (rain && t >= nextDropT) {
        triggerRainDroplet(isIndoor)
        nextDropT = t + 0.14 + Math.random() * 0.24
      }

      // 4. Distant pottery kiln hearth near (-43, 0)
      const dKiln = Math.hypot(x + 43, z)
      const kilnProx = !isIndoor && mode === 'village' ? clamp(1 - dKiln / 30, 0, 1) : 0
      const kilnLevel = kilnProx * kilnProx * 0.16
      amb.kilnGain.gain.setTargetAtTime(kilnLevel, now, 0.25)
      if (kilnProx > 0.12 && t >= nextCrackleT) {
        triggerEmberCrackle(kilnProx)
        nextCrackleT = t + 0.18 + Math.random() * (0.65 / Math.max(0.2, kilnProx))
      }

      // 5. Distant bronze campanario harmonic near (0, -52)
      const dBell = Math.hypot(x, z + 52)
      const bellProx = !isIndoor && mode === 'village' ? clamp(1 - dBell / 38, 0, 1) : 0
      if (bellProx > 0.1 && t >= nextTowerBellT) {
        bellChime(293.66, 0.018 * bellProx, 0.0)
        nextTowerBellT = t + 11.5 + Math.random() * 8.5
      }

      // 6. Multi-species tropical birdsong outdoors
      const birdsAllowed = !isIndoor && !rain && (mode === 'village' || mode === 'river' || mode === 'cover')
      if (birdsAllowed && t >= nextBirdT) {
        triggerBirdsong((Math.random() - 0.5) * 1.45)
        nextBirdT = t + 4.2 + Math.random() * 6.2
      }
    } catch {}
  }

  // Drop-in backwards-compatible upgrade to game.js's tone():
  // Warm marimba/harp harmonic timbre instead of bare sine wave.
  function tone(freq, dur = 0.65, delay = 0, vol = 0.062) {
    if (!canSound()) return
    if (!Number.isFinite(freq) || freq <= 15) return
    const safeDur = clamp(Number.isFinite(dur) ? dur : 0.65, 0.04, 6.0)
    const safeDelay = Math.max(0, Number.isFinite(delay) ? delay : 0)
    const safeVol = clamp(Number.isFinite(vol) ? vol : 0.062, 0.0005, 0.45)
    try {
      const t0 = ac.currentTime + safeDelay

      // Warm fundamental (softly lowpassed triangle + pure sine blend)
      const bodyOsc = ac.createOscillator()
      bodyOsc.type = 'triangle'
      bodyOsc.frequency.setValueAtTime(freq, t0)

      const lp = ac.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.setValueAtTime(Math.min(7200, freq * 3.4), t0)
      lp.frequency.exponentialRampToValueAtTime(Math.min(3400, freq * 1.55), t0 + safeDur * 0.75)

      const bodyGain = ac.createGain()
      bodyGain.gain.setValueAtTime(0.0001, t0)
      bodyGain.gain.linearRampToValueAtTime(safeVol * 0.84, t0 + 0.011)
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, t0 + safeDur)

      bodyOsc.connect(lp).connect(bodyGain).connect(sfxBus)
      bodyOsc.start(t0)
      bodyOsc.stop(t0 + safeDur + 0.03)

      // Gentle 2nd harmonic (harp/marimba warmth)
      const h2Osc = ac.createOscillator()
      h2Osc.type = 'sine'
      h2Osc.frequency.setValueAtTime(freq * 2.0, t0)
      const h2Gain = ac.createGain()
      const h2Dur = Math.max(0.05, safeDur * 0.52)
      h2Gain.gain.setValueAtTime(0.0001, t0)
      h2Gain.gain.linearRampToValueAtTime(safeVol * 0.24, t0 + 0.008)
      h2Gain.gain.exponentialRampToValueAtTime(0.0001, t0 + h2Dur)
      h2Osc.connect(h2Gain).connect(sfxBus)
      h2Osc.start(t0)
      h2Osc.stop(t0 + h2Dur + 0.02)

      // Woody mallet/pluck attack transient (3.98x marimba bar overtone)
      if (freq < 1800) {
        const atkOsc = ac.createOscillator()
        atkOsc.type = 'sine'
        atkOsc.frequency.setValueAtTime(freq * (freq < 320 ? 3.0 : 3.98), t0)
        const atkGain = ac.createGain()
        const atkDur = Math.min(0.14, safeDur * 0.32)
        atkGain.gain.setValueAtTime(0.0001, t0)
        atkGain.gain.linearRampToValueAtTime(safeVol * 0.13, t0 + 0.004)
        atkGain.gain.exponentialRampToValueAtTime(0.0001, t0 + atkDur)
        atkOsc.connect(atkGain).connect(sfxBus)
        atkOsc.start(t0)
        atkOsc.stop(t0 + atkDur + 0.02)
      }
    } catch {}
  }

  function footstep(surface = 'dirt') {
    if (!canSound()) return
    try {
      const now = ac.currentTime
      stepSide = -stepSide
      const pan = stepSide * 0.14
      const jitter = 0.92 + Math.random() * 0.16

      if (surface === 'bridge') {
        // Resonant hollow wooden plank knock
        const o1 = ac.createOscillator()
        const g1 = ac.createGain()
        o1.type = 'triangle'
        o1.frequency.setValueAtTime(162 * jitter, now)
        o1.frequency.exponentialRampToValueAtTime(86 * jitter, now + 0.075)
        g1.gain.setValueAtTime(0.0001, now)
        g1.gain.linearRampToValueAtTime(0.055, now + 0.004)
        g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.095)
        o1.connect(g1)
        connectOut(g1, sfxBus, pan)
        o1.start(now)
        o1.stop(now + 0.11)

        if (whiteNoiseBuf) {
          const ns = ac.createBufferSource()
          ns.buffer = whiteNoiseBuf
          const bp = ac.createBiquadFilter()
          bp.type = 'bandpass'
          bp.frequency.value = 780 * jitter
          bp.Q.value = 2.4
          const ng = ac.createGain()
          ng.gain.setValueAtTime(0.0001, now)
          ng.gain.linearRampToValueAtTime(0.042, now + 0.003)
          ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.042)
          ns.connect(bp).connect(ng)
          connectOut(ng, sfxBus, pan)
          ns.start(now, Math.random(), 0.06)
        }
      } else if (surface === 'indoor') {
        // Warm colonial floorboard/ceramic tile tap
        const o = ac.createOscillator()
        const g = ac.createGain()
        o.type = 'sine'
        o.frequency.setValueAtTime(340 * jitter, now)
        o.frequency.exponentialRampToValueAtTime(135 * jitter, now + 0.045)
        g.gain.setValueAtTime(0.0001, now)
        g.gain.linearRampToValueAtTime(0.036, now + 0.003)
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055)
        o.connect(g)
        connectOut(g, sfxBus, pan)
        o.start(now)
        o.stop(now + 0.065)
      } else {
        // Soft sandy / earthy dirt crunch
        const thump = ac.createOscillator()
        const tg = ac.createGain()
        thump.type = 'sine'
        thump.frequency.setValueAtTime(98 * jitter, now)
        thump.frequency.exponentialRampToValueAtTime(56, now + 0.045)
        tg.gain.setValueAtTime(0.0001, now)
        tg.gain.linearRampToValueAtTime(0.026, now + 0.005)
        tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.055)
        thump.connect(tg)
        connectOut(tg, sfxBus, pan)
        thump.start(now)
        thump.stop(now + 0.065)

        if (whiteNoiseBuf) {
          const ns = ac.createBufferSource()
          ns.buffer = whiteNoiseBuf
          const bp = ac.createBiquadFilter()
          bp.type = 'bandpass'
          bp.frequency.value = 1650 * jitter
          bp.Q.value = 1.15
          const ng = ac.createGain()
          ng.gain.setValueAtTime(0.0001, now)
          ng.gain.linearRampToValueAtTime(0.028, now + 0.008)
          ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.058)
          ns.connect(bp).connect(ng)
          connectOut(ng, sfxBus, pan)
          ns.start(now, Math.random(), 0.08)
        }
      }
    } catch {}
  }

  function paddle() {
    if (!canSound()) return
    try {
      const now = ac.currentTime
      const jitter = 0.92 + Math.random() * 0.16
      // Wooden oar water entry plop
      const o = ac.createOscillator()
      const og = ac.createGain()
      o.type = 'sine'
      o.frequency.setValueAtTime(145 * jitter, now)
      o.frequency.exponentialRampToValueAtTime(76 * jitter, now + 0.11)
      og.gain.setValueAtTime(0.0001, now)
      og.gain.linearRampToValueAtTime(0.052, now + 0.015)
      og.gain.exponentialRampToValueAtTime(0.0001, now + 0.14)
      o.connect(og).connect(sfxBus)
      o.start(now)
      o.stop(now + 0.16)

      // Sweeping water displacement swirl
      if (whiteNoiseBuf) {
        const ns = ac.createBufferSource()
        ns.buffer = whiteNoiseBuf
        const bp = ac.createBiquadFilter()
        bp.type = 'bandpass'
        bp.frequency.setValueAtTime(340, now)
        bp.frequency.exponentialRampToValueAtTime(980 * jitter, now + 0.12)
        bp.frequency.exponentialRampToValueAtTime(310, now + 0.34)
        bp.Q.value = 1.4
        const ng = ac.createGain()
        ng.gain.setValueAtTime(0.0001, now)
        ng.gain.linearRampToValueAtTime(0.068, now + 0.055)
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.36)
        ns.connect(bp).connect(ng).connect(sfxBus)
        ns.start(now, Math.random(), 0.4)
      }
    } catch {}
  }

  function splash() {
    if (!canSound()) return
    try {
      const now = ac.currentTime
      if (whiteNoiseBuf) {
        const ns = ac.createBufferSource()
        ns.buffer = whiteNoiseBuf
        const bp = ac.createBiquadFilter()
        bp.type = 'bandpass'
        bp.frequency.setValueAtTime(2200, now)
        bp.frequency.exponentialRampToValueAtTime(780, now + 0.28)
        bp.Q.value = 0.85
        const ng = ac.createGain()
        ng.gain.setValueAtTime(0.0001, now)
        ng.gain.linearRampToValueAtTime(0.095, now + 0.018)
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.32)
        ns.connect(bp).connect(ng).connect(sfxBus)
        ns.start(now, Math.random(), 0.36)
      }
      // Rising bubbly water droplets
      for (let i = 0; i < 3; i++) {
        const t0 = now + 0.02 + i * 0.055
        const o = ac.createOscillator()
        const g = ac.createGain()
        const f = 460 + i * 190 + Math.random() * 140
        o.type = 'sine'
        o.frequency.setValueAtTime(f, t0)
        o.frequency.exponentialRampToValueAtTime(f * 1.55, t0 + 0.065)
        g.gain.setValueAtTime(0.0001, t0)
        g.gain.linearRampToValueAtTime(0.028, t0 + 0.008)
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.075)
        o.connect(g)
        connectOut(g, sfxBus, (i - 1) * 0.35)
        o.start(t0)
        o.stop(t0 + 0.085)
      }
    } catch {}
  }

  function memoryPulse() {
    if (!canSound()) return
    try {
      const now = ac.currentTime
      // Shimmering Colombian harp glissando (G Lydian / Major 9)
      const gliss = [196.0, 246.94, 293.66, 369.99, 440.0, 493.88, 587.33, 739.99, 880.0]
      gliss.forEach((f, idx) => {
        const t0 = now + idx * 0.048
        const dur = 1.45 - idx * 0.06
        const o1 = ac.createOscillator()
        const o2 = ac.createOscillator()
        const g = ac.createGain()
        const pan = -0.45 + (idx / (gliss.length - 1)) * 0.9

        o1.type = 'triangle'
        o1.frequency.setValueAtTime(f, t0)
        o2.type = 'sine'
        o2.frequency.setValueAtTime(f * 2.0, t0)

        const g2 = ac.createGain()
        g2.gain.value = 0.25

        g.gain.setValueAtTime(0.0001, t0)
        g.gain.linearRampToValueAtTime(0.042, t0 + 0.012)
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

        o1.connect(g)
        o2.connect(g2).connect(g)
        connectOut(g, sfxBus, pan)

        o1.start(t0)
        o2.start(t0)
        o1.stop(t0 + dur + 0.03)
        o2.stop(t0 + dur + 0.03)
      })

      // Warm golden bronze harmonic swell beneath
      for (const [f, v] of [
        [196.0, 0.036],
        [293.66, 0.022],
        [587.33, 0.014],
      ]) {
        const o = ac.createOscillator()
        const g = ac.createGain()
        o.type = 'sine'
        o.frequency.setValueAtTime(f, now)
        g.gain.setValueAtTime(0.0001, now)
        g.gain.linearRampToValueAtTime(v, now + 0.35)
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.1)
        o.connect(g).connect(sfxBus)
        o.start(now)
        o.stop(now + 2.15)
      }
    } catch {}
  }

  function pageTurn() {
    if (!canSound() || !whiteNoiseBuf) return
    try {
      const now = ac.currentTime
      for (const [off, f0, f1, dur, vol] of [
        [0.0, 1400, 2900, 0.095, 0.038],
        [0.065, 2400, 1150, 0.075, 0.026],
      ]) {
        const t0 = now + off
        const ns = ac.createBufferSource()
        ns.buffer = whiteNoiseBuf
        const bp = ac.createBiquadFilter()
        bp.type = 'bandpass'
        bp.frequency.setValueAtTime(f0, t0)
        bp.frequency.exponentialRampToValueAtTime(f1, t0 + dur)
        bp.Q.value = 1.6
        const g = ac.createGain()
        g.gain.setValueAtTime(0.0001, t0)
        g.gain.linearRampToValueAtTime(vol, t0 + 0.018)
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
        ns.connect(bp).connect(g).connect(sfxBus)
        ns.start(t0, Math.random(), dur + 0.02)
      }
    } catch {}
  }

  function uiClick() {
    if (!canSound()) return
    try {
      const now = ac.currentTime
      const o = ac.createOscillator()
      const g = ac.createGain()
      o.type = 'triangle'
      o.frequency.setValueAtTime(520, now)
      o.frequency.exponentialRampToValueAtTime(310, now + 0.028)
      g.gain.setValueAtTime(0.0001, now)
      g.gain.linearRampToValueAtTime(0.036, now + 0.003)
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.035)
      o.connect(g).connect(sfxBus)
      o.start(now)
      o.stop(now + 0.04)
    } catch {}
  }

  function solveFanfare() {
    if (!canSound()) return
    try {
      // Warm Colombian Caribbean marimba + harp celebratory arpeggio (Gmaj9)
      tone(196.0, 2.2, 0.0, 0.055)
      tone(392.0, 1.35, 0.0, 0.062)
      tone(493.88, 1.35, 0.12, 0.058)
      tone(587.33, 1.5, 0.24, 0.064)
      tone(739.99, 1.6, 0.36, 0.056)
      tone(880.0, 1.9, 0.48, 0.052)
      tone(783.99, 2.3, 0.62, 0.066)
    } catch {}
  }

  function bellChime(pitch = 440, vol = 0.075, delay = 0) {
    if (!canSound()) return
    if (!Number.isFinite(pitch) || pitch <= 20) return
    try {
      const t0 = ac.currentTime + Math.max(0, delay)
      // Authentic bronze bell inharmonic partials
      const partials = [
        { r: 0.5, a: 0.36, d: 2.6 },
        { r: 1.0, a: 1.0, d: 2.2 },
        { r: 2.0, a: 0.48, d: 1.45 },
        { r: 2.404, a: 0.32, d: 1.05 },
        { r: 3.001, a: 0.22, d: 0.78 },
        { r: 4.18, a: 0.14, d: 0.48 },
      ]
      for (const p of partials) {
        const o = ac.createOscillator()
        const g = ac.createGain()
        o.type = 'sine'
        o.frequency.setValueAtTime(pitch * p.r, t0)
        g.gain.setValueAtTime(0.0001, t0)
        g.gain.linearRampToValueAtTime(vol * p.a * 0.45, t0 + 0.005)
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + p.d)
        o.connect(g).connect(sfxBus)
        o.start(t0)
        o.stop(t0 + p.d + 0.04)
      }
    } catch {}
  }

  return {
    wake,
    setEnabled,
    isEnabled: () => isEnabled,
    setMode,
    setReverb,
    getReverbLevel,
    updateAmbient,
    tone,
    footstep,
    paddle,
    splash,
    memoryPulse,
    pageTurn,
    uiClick,
    solveFanfare,
    bellChime,
    registerTracks(extra = {}) {
      if (extra && typeof extra === 'object') Object.assign(audioMap, extra)
    },
    setModeTrackMap(overrides = {}) {
      if (overrides && typeof overrides === 'object') Object.assign(MODE_TRACK, overrides)
    },
  }
}
