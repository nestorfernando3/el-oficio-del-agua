// Registro canónico de la Crónica por Épocas para Macondo · El oficio del agua.
// Cada capítulo nuevo se registra de forma acumulativa sin alterar la campaña ni el guardado del Cap. 1.

export const CHRONICLE_KEY = 'macondo-cronica-v1'

export const CHRONICLE_CHAPTERS = [
  {
    order: 1,
    slug: 'cap-01-aldea-del-agua',
    era: 'Época I',
    title: 'La aldea del agua',
    subtitle: 'Las veinte casas y las voces del pozo',
    summary:
      'El caserío ribereño anterior al tren: reúne cinco sonidos del agua, resuelve los encantos de las casas y cruza la ciénaga hacia el Patio de las mareas.',
    motifs: ['Cinco sonidos', 'Tres encantos', 'La ciénaga', 'El patio de las mareas'],
    status: 'playable',
    available: true,
    chunkUrl: './chapters/cap-01-aldea-del-agua.json',
  },
  {
    order: 2,
    slug: 'cap-02-caravana-del-hielo',
    era: 'Época II',
    title: 'La caravana del hielo y el imán',
    subtitle: 'Feria de viajeros, taller alquímico y astrolabio',
    summary:
      'Una caravana llega a la ribera con bloques de hielo, imanes que arrastran metales, lentes solares y mapas del firmamento.',
    motifs: ['Carpa del hielo', 'Taller alquímico', 'Brújula imantada', 'Lupa solar'],
    status: 'playable',
    available: true,
    chunkUrl: './chapters/cap-02-caravana-del-hielo.json',
  },
  {
    order: 3,
    slug: 'cap-03-vigilia-de-los-nombres',
    era: 'Época III',
    title: 'La vigilia de los nombres',
    subtitle: 'La peste del insomnio y los letreros colgantes',
    summary:
      'Cuando el sueño abandona las casas, los vecinos cuelgan letreros en cada oficio y esquina para que el olvido no borre el nombre de las cosas.',
    motifs: ['Insomnio luminoso', 'Letreros de memoria', 'Botica nocturna', 'Archivo vivo'],
    status: 'upcoming',
    available: false,
    chunkUrl: './chapters/cap-03-vigilia-de-los-nombres.json',
  },
  {
    order: 4,
    slug: 'cap-04-tiempo-detenido',
    era: 'Época IV',
    title: 'El tiempo detenido y los talleres',
    subtitle: 'La casa ampliada, la platería secreta y el reloj parado',
    summary:
      'Entre ecos de contiendas lejanas, los talleres se cierran sobre sí mismos y las horas se repiten como peces de oro fundidos una y otra vez.',
    motifs: ['Platería secreta', 'Reloj inmóvil', 'Patio de sombra', 'Cartas sin fecha'],
    status: 'upcoming',
    available: false,
    chunkUrl: './chapters/cap-04-tiempo-detenido.json',
  },
  {
    order: 5,
    slug: 'cap-05-tren-amarillo',
    era: 'Época V',
    title: 'El tren amarillo y el salitre',
    subtitle: 'Estación periférica, flores amarillas y cinematógrafo',
    summary:
      'Un silbato metálico parte la tarde: llegan el tren amarillo, las proyecciones de feria y una lluvia dorada que cambia para siempre el pulso del pueblo.',
    motifs: ['Estación del tren', 'Lluvia de flores', 'Cinematógrafo', 'Choque de mundos'],
    status: 'upcoming',
    available: false,
    chunkUrl: './chapters/cap-05-tren-amarillo.json',
  },
  {
    order: 6,
    slug: 'cap-06-diluvio-y-pergaminos',
    era: 'Época VI',
    title: 'El diluvio y los pergaminos',
    subtitle: 'Cuatro años de lluvia, el viento final y el manuscrito',
    summary:
      'Tras las lluvias interminables, el agua devuelve cada nombre en los pergaminos del cuarto secreto antes de que el viento cierre el círculo.',
    motifs: ['Diluvio caribeño', 'Cuarto de pergaminos', 'Viento final', 'Círculo completo'],
    status: 'upcoming',
    available: false,
    chunkUrl: './chapters/cap-06-diluvio-y-pergaminos.json',
  },
]

const chapterModules = new Map()

export function registerChapterModule(slug, mod) {
  if (!slug || !mod) return
  chapterModules.set(slug, mod)
  const meta = CHRONICLE_CHAPTERS.find((c) => c.slug === slug)
  if (meta) {
    meta.status = 'playable'
    meta.available = true
  }
}

export function getChapterModule(slug) {
  return chapterModules.get(slug) || null
}

export function listChapterModules() {
  return [...chapterModules.keys()]
}

function defaultState() {
  return {
    version: 1,
    current: 'cap-01-aldea-del-agua',
    unlocked: ['cap-01-aldea-del-agua'],
    freeSelect: true,
    chapters: {
      'cap-01-aldea-del-agua': { completed: false, ending: null },
    },
  }
}

export function createChronicleStore() {
  let state = defaultState()
  try {
    const raw = localStorage.getItem(CHRONICLE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && parsed.version === 1) {
        state = {
          ...defaultState(),
          ...parsed,
          unlocked: Array.isArray(parsed.unlocked) && parsed.unlocked.length
            ? [...new Set(['cap-01-aldea-del-agua', ...parsed.unlocked])]
            : ['cap-01-aldea-del-agua'],
          chapters: {
            ...defaultState().chapters,
            ...(parsed.chapters || {}),
          },
        }
      }
    }
  } catch {}

  function save() {
    try {
      localStorage.setItem(CHRONICLE_KEY, JSON.stringify(state))
    } catch {}
  }

  return {
    getState() {
      return {
        ...state,
        unlocked: [...state.unlocked],
        chapters: { ...state.chapters },
      }
    },
    setCurrent(slug) {
      if (!CHRONICLE_CHAPTERS.some((c) => c.slug === slug)) return
      state.current = slug
      if (!state.unlocked.includes(slug)) state.unlocked.push(slug)
      save()
    },
    unlock(slug) {
      if (!CHRONICLE_CHAPTERS.some((c) => c.slug === slug)) return
      if (!state.unlocked.includes(slug)) {
        state.unlocked.push(slug)
        save()
      }
    },
    setChapterState(slug, data = {}) {
      if (!CHRONICLE_CHAPTERS.some((c) => c.slug === slug)) return
      state.chapters[slug] = {
        ...(state.chapters[slug] || {}),
        ...(data && typeof data === 'object' ? data : {}),
      }
      if (!state.unlocked.includes(slug)) state.unlocked.push(slug)
      save()
    },
    markCompleted(slug, ending = null) {
      state.chapters[slug] = {
        ...(state.chapters[slug] || {}),
        completed: true,
        ending,
      }
      const idx = CHRONICLE_CHAPTERS.findIndex((c) => c.slug === slug)
      if (idx >= 0 && idx + 1 < CHRONICLE_CHAPTERS.length) {
        const nextSlug = CHRONICLE_CHAPTERS[idx + 1].slug
        if (!state.unlocked.includes(nextSlug)) state.unlocked.push(nextSlug)
      }
      save()
    },
    reset() {
      state = defaultState()
      try {
        localStorage.removeItem(CHRONICLE_KEY)
      } catch {}
    },
  }
}
