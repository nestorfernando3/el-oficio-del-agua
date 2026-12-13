// Prosa literaria original, reparto, estampas y voces crepusculares para
// Macondo · El oficio del agua — Época II: La caravana del hielo y el imán.
// Licencia del código: GPL-3.0 · Contenido literario original: CC BY-SA 4.0.

export const CAP2_META = {
  slug: 'cap-02-caravana-del-hielo',
  era: 'Época II',
  title: 'La caravana del hielo y el imán',
  subtitle: 'Época II · La caravana del hielo y el imán',
  subtituloCorto: 'Feria de viajeros, taller alquímico y astrolabio',
  mapaArte: 'cap2_mapa_caravana',
  musica: 'musica_caravana',
  introBanner:
    'Un crepúsculo de marzo enciende sus faroles al norte de la plaza. La caravana trajo imanes que llaman al hierro dormido, lentes que despiertan estrellas ocultas y un bloque de frío guardado bajo lona.',
  introCorta:
    'Cruza el arco de faroles de la Explanada Norte, reúne los tres prodigios de la feria y alinea el Gabinete del Astrolabio.',
  objetivos: {
    resumen: 'Reúne los tres prodigios de la caravana y el Sello del Astrolabio.',
    cap2_iman: 'Rescata las cinco reliquias en el Carro de los Imanes',
    cap2_lupa: 'Revela las tres constelaciones en el Pedestal de la Lupa Solar',
    cap2_hielo: 'Enciende las tres facetas en la Carpa del Hielo',
    cap2_encanto: 'Alinea los tres meridianos en el Gabinete del Astrolabio',
    cap2_astrolabio: 'Acércate al Astrolabio de la Explanada para cerrar la Época II',
    completado: 'Época II completada · Puedes pasear por la feria o volver a la Época I',
  },
  objectiveLabels: [
    { id: 'cap2_iman', label: 'El imán y los metales perdidos' },
    { id: 'cap2_lupa', label: 'La lupa solar y el mapa del cielo' },
    { id: 'cap2_hielo', label: 'El bloque de hielo' },
    { id: 'cap2_encanto', label: 'El Sello del Astrolabio' },
    { id: 'cap2_astrolabio', label: 'El Astrolabio de la Explanada' },
  ],
}

export const CAP2_PRUEBAS = [
  {
    id: 'cap2_iman',
    lugar: 'Carro de los Imanes',
    personaje: 'Melchor',
    personajeId: 'melchor',
    titulo: 'El imán y los metales perdidos',
    arte: 'cap2_iman_metales',
    estampa: 'Los metales despiertos',
    intro:
      '«El hierro duerme bajo el polvo, pero nunca olvida quién lo llamó por primera vez. Acerca los dos lingotes y escucha cómo despiertan las cinco reliquias.»',
    susurros: [
      '«Rodea los tabiques de cedro con calma; el pulso magnético atraviesa la sombra mejor que la prisa.»',
      '«Las espirales de cobre empujan hacia afuera lo que los lingotes llaman hacia adentro. Úsalas a tu favor.»',
      '«Ya tintinea una reliquia contra el borde de la bandeja. Falta menos para completar las cinco.»',
    ],
    resumen:
      'Melchor desliza dos lingotes oscuros sobre el carro y despierta llaves, agujas y monedas dormidas bajo la arena.',
    victoria: [
      'Al caer la quinta reliquia en la bandeja de madera —la llave antigua junto al clavo de astillero, la aguja de marear, el dedal y la moneda gastada—, los lingotes se quedan zumbando con un rumor manso de colmena. Sobre el polvo cobrizo quedan dibujados abanicos invisibles que brillan un instante a la luz de los faroles.',
      'Melchor envuelve los hierros en un paño azul noche y te tiende la mano. «No es magia que el metal corra detrás de la piedra: lo milagroso es comprobar que las cosas separadas por los años todavía conservan la inclinación de volver a encontrarse.»',
    ],
    revisita: [
      '«Desde que recogiste las cinco piezas, hasta las bisagras de la plaza amanecieron mirando hacia el norte.»',
      '«Una aguja de marear que duerme en el polvo sigue soñando con barcos que todavía no se construyen.»',
      '«Guarda silencio junto al carro: cuando baja la brisa de marzo, el latón y el hierro conversan en voz baja.»',
    ],
  },
  {
    id: 'cap2_lupa',
    lugar: 'Pedestal de la Lupa Solar',
    personaje: 'Candelaria',
    personajeId: 'candelaria',
    titulo: 'La lupa solar y el mapa del cielo',
    arte: 'cap2_lupa_solar',
    estampa: 'Estrellas de tinta oculta',
    intro:
      '«En este pergamino el cielo viaja escondido bajo la noche. Busca la altura justa de la lente hasta que el rayo despierte las tres constelaciones.»',
    susurros: [
      '«Sube o baja el aro de latón poco a poco; cuando la luz se afina como una aguja, la tinta oculta responde.»',
      '«Ese crepitar tibio sobre el pergamino anuncia el primer trazo dorado. Sostén el foco sin apuro.»',
      '«Dos figuras ya arden sobre la carta costera; busca la última en la esquina oscura del mapa.»',
    ],
    resumen:
      'Candelaria suspende una lente de latón sobre un mapa costero hasta encender constelaciones escritas con tinta invisible.',
    victoria: [
      'Cuando el foco alcanza su punto exacto, el haz rasante del atardecer se condensa en una chispa dócil que recorre el pergamino con un chisporroteo de brasa nueva. Una tras otra emergen tres constelaciones finas, trazadas sobre el perfil del río y la ciénaga como si el cielo entero cupiera en una mesa de viaje.',
      'Candelaria se acomoda las gafas de latón sobre la frente y señala el borde luminoso del mapa. «El sol nunca se va del todo al caer la tarde: deja escondida una brasa limpia en el vidrio para quien aprende a graduar la distancia.»',
    ],
    revisita: [
      '«Los muchachos de la aldea pasan a mirar por la lente y juran que ven barcos cruzando las nubes.»',
      '«Una buena lente no agranda el mundo: simplemente le quita el polvo a lo que ya estaba dibujado.»',
      '«Cuando necesites orientarte en la explanada, recuerda el arco de esas tres constelaciones sobre el río.»',
    ],
  },
  {
    id: 'cap2_hielo',
    lugar: 'Carpa del Hielo',
    personaje: 'Candelaria',
    personajeId: 'candelaria',
    titulo: 'El bloque de hielo',
    arte: 'cap2_carpa_hielo',
    estampa: 'Escarcha bajo la lona',
    intro:
      '«Trajimos un pedazo de claridad intacta desde las cumbres. Gira los tres espejos de latón para que la luz del farol atraviese el hielo y despierte sus tres facetas.»',
    susurros: [
      '«Cada espejo gira en octavos precisos; busca el ángulo donde el haz cruza el corazón turquesa del bloque.»',
      '«Si el vaho tibio de la tarde empaña el cristal, limpia el aire antes de que oculte los reflejos.»',
      '«Ya canta la primera faceta con un timbre de vidrio puro. Alinea los espejos restantes para encender las tres a la vez.»',
    ],
    resumen:
      'Bajo la lona rayada reposa un monolito de hielo turquesa que resuena como campana de cristal cuando lo atraviesa la luz.',
    victoria: [
      'Al encajar el tercer espejo, el rayo ámbar del farol parte en tres hilos turquesa que recorren las aristas del monolito. Un acorde límpido llena la carpa y suspende en el aire motas plateadas de escarcha que no mojan la piel, mientras el cofre de cedro huele de pronto a amanecer en la sierra.',
      'Candelaria acerca la palma sin tocar el bloque y sonríe al reflejo azulado en sus lentes. «Todos llegan preguntando si quema o si hiela, pero nadie adivina lo primero que enseña: que el agua también sabe quedarse quieta para mirar pasar los siglos.»',
    ],
    revisita: [
      '«Afuera aprieta el bochorno de marzo y aquí dentro todavía resuena el tintineo de las tres facetas.»',
      '«Quien entra a la carpa con una pena antigua sale con las manos frescas y el pulso sosegado.»',
      '«Mira el vapor alrededor del arca: cada chispa turquesa guarda el recuerdo de una lluvia que bajó de lo alto.»',
    ],
  },
]

for (const prueba of CAP2_PRUEBAS) {
  Object.defineProperty(CAP2_PRUEBAS, prueba.id, {
    value: prueba,
    enumerable: false,
  })
}

export const CAP2_ENCANTO = {
  id: 'cap2_encanto',
  lugar: 'Pabellón del Alquimista',
  personaje: 'Melchor',
  personajeId: 'melchor',
  titulo: 'El Gabinete del Astrolabio y el Alquimista',
  arte: 'cap2_gabinete_alquimista',
  estampa: 'El Sello del Astrolabio',
  sello: 'Sello del Astrolabio',
  resumen:
    'Una cámara octagonal de piedra azulada donde tres meridianos de bronce aguardan converger sobre una esfera armilar.',
  lore: [
    'Detrás de la puerta cobalto y oro del Pabellón del Alquimista se abre una sala octagonal que parece mucho más vasta que la carpa vista desde afuera. Sobre el suelo de baldosas hidráulicas reposan mesas con alambiques de cobre, serpentines, morteros de barro y folios cubiertos de ángulos dorados.',
    'En el centro gira despacio una esfera armilar monumental bajo una cúpula tachonada de estrellas. Tres pedestales rodean el núcleo: cada uno proyecta un haz direccional que mide un pulso distinto de la aldea y espera su alineación exacta.',
  ],
  intro:
    '«Bienvenido al gabinete, viajero. Camina entre los tres pedestales y gira cada anillo con E hasta que los tres meridianos converjan a la vez en el prisma de la esfera armilar.»',
  meridianNames: ['Meridiano del Río', 'Meridiano del Solsticio', 'Meridiano del Imán'],
  meridianos: [
    {
      id: 'rio',
      nombre: 'Meridiano del Río',
      descripcion: 'Mide el curso antiguo de las aguas y el regreso nocturno de las canoas.',
      alineado: 'El Meridiano del Río apunta al núcleo con un pulso turquesa sereno.',
    },
    {
      id: 'solsticio',
      nombre: 'Meridiano del Solsticio',
      descripcion: 'Guarda la inclinación exacta de las tardes doradas y los mapas del cielo.',
      alineado: 'El Meridiano del Solsticio fija su trazo áureo sobre el prisma central.',
    },
    {
      id: 'iman',
      nombre: 'Meridiano del Imán',
      descripcion: 'Reúne la atracción secreta que une a los metales dispersos y a los viajeros.',
      alineado: 'El Meridiano del Imán vibra en bronce limpio y cierra el triángulo de luz.',
    },
  ],
  pistas: [
    'Acércate a un pedestal y pulsa E para girar su anillo concéntrico cuarenta y cinco grados.',
    'Observa cómo el haz de cada pedestal busca el prisma luminoso en el centro de la esfera armilar.',
    'Cuando el Meridiano del Río, el Meridiano del Solsticio y el Meridiano del Imán apunten juntos al corazón de bronce, despertará la constelación de la sala.',
  ],
  hints: [
    'Acércate a un pedestal y pulsa E para girar su anillo concéntrico cuarenta y cinco grados.',
    'Observa cómo el haz de cada pedestal busca el prisma luminoso en el centro de la esfera armilar.',
    'Cuando los tres meridianos converjan a la vez en el núcleo, recibirás el Sello del Astrolabio.',
  ],
  victoria: [
    'Los tres haces se encuentran en el corazón de la esfera armilar y un acorde celeste recorre los alambiques de cobre. Sobre toda la cámara se despliega una constelación de oro suspendida en el aire, uniendo en un mismo dibujo los recodos del río, la explanada de la feria y el cielo de marzo.',
    'Melchor apoya una mano serena sobre el pedestal de piedra y te entrega el Sello del Astrolabio. «Ahora el pueblo tiene algo más que caminos de tierra: tiene medidas para mirar lejos sin perder el rumbo de regreso.»',
  ],
  revisita: [
    'La constelación dorada sigue girando despacio bajo la cúpula azul, reflejándose en las redomas de vidrio.',
    '«El Sello del Astrolabio ya es tuyo. En la explanada, la esfera grande aguarda para cerrar esta época.»',
  ],
}

export const CAP2_FINAL = {
  id: 'cap2_final',
  titulo: 'La partida de la caravana',
  epigrafe: '«Quien aprende a leer el frío, el hierro y las estrellas nunca vuelve a mirar el horizonte como antes.»',
  arte: 'cap2_final_caravana',
  antes:
    'El gran astrolabio de bronce aguarda en el extremo norte de la explanada. Reúne los tres prodigios de la feria y el Sello del Astrolabio en el Pabellón del Alquimista para despertar sus anillos.',
  listo:
    'Los tres prodigios y el Sello del Astrolabio responden en tu morral. Acércate al Astrolabio de la Explanada para contemplar la despedida de la caravana.',
  parrafos: [
    'Al encajar el Sello del Astrolabio en la esfera de la explanada, los anillos de bronce giran por sí solos y tiñen de oro cobrizo el borde del cielo. El crepúsculo de marzo cede despacio ante un alba límpida sobre la ribera, mientras las luciérnagas de la feria se apagan una a una entre los mástiles.',
    'Melchor y Candelaria recogen las lonas rayadas, aseguran las cajas de cedro en las carretas y se detienen un instante junto al arco de faroles para despedirse sin tristeza. No dejan atrás únicamente asombros pasajeros: en las mesas de la aldea quedan brújulas calibradas, mapas costeros recién revelados y la certeza luminosa de que el mundo es mucho más ancho que las veinte casas.',
    'Cuando el último carro dobla el recodo del río envuelto en un vapor azulado, los vecinos regresan a la plaza mirando hacia arriba con ojos nuevos. En Macondo el agua sigue guardando las voces, pero desde esta mañana también refleja las constelaciones que la caravana enseñó a nombrar.',
  ],
}

export const CAP2_ESTAMPAS = [
  {
    tipo: 'prueba',
    id: 'cap2_iman',
    arte: 'cap2_iman_metales',
    titulo: 'Carro de los Imanes',
    subtitulo: 'Los metales despiertos',
    descripcion: 'Dos lingotes de hierro atraen cinco reliquias perdidas entre polvo dorado.',
  },
  {
    tipo: 'prueba',
    id: 'cap2_lupa',
    arte: 'cap2_lupa_solar',
    titulo: 'Pedestal de la Lupa Solar',
    subtitulo: 'Estrellas de tinta oculta',
    descripcion: 'Una lente de latón enfoca la última luz de la tarde para revelar tres constelaciones.',
  },
  {
    tipo: 'prueba',
    id: 'cap2_hielo',
    arte: 'cap2_carpa_hielo',
    titulo: 'Carpa del Hielo',
    subtitulo: 'Escarcha bajo la lona',
    descripcion: 'Un bloque translúcido de hielo turquesa canta cuando tres espejos unen su luz.',
  },
  {
    tipo: 'encanto',
    id: 'cap2_encanto',
    arte: 'cap2_gabinete_alquimista',
    titulo: 'Pabellón del Alquimista',
    subtitulo: 'El Sello del Astrolabio',
    descripcion: 'Tres meridianos alineados encienden una constelación de oro sobre la esfera armilar.',
  },
  {
    tipo: 'final',
    id: 'cap2_final',
    arte: 'cap2_final_caravana',
    titulo: 'Astrolabio de la Explanada',
    subtitulo: 'La partida de la caravana',
    descripcion: 'La caravana se aleja al alba junto al río mientras el pueblo conserva sus nuevos mapas.',
  },
]

export const CAP2_REPARTO = [
  {
    id: 'melchor',
    nombre: 'Melchor el caminante',
    nombreCorto: 'Melchor',
    lugar: 'Carro de los Imanes y Pabellón del Alquimista',
    oficio: 'Viajero, imantador y guardián del astrolabio',
    epigrafe: 'Trae en su morral lingotes de hierro, mapas de mares lejanos y la paciencia de quien cruzó siete ríos.',
    semblanza:
      'Viajero mayor de barba plateada, sombrero de fieltro índigo oscuro, manto azul noche y tahalí de bronce. Colecciona instrumentos que miden lo invisible y asegura que cada aldea tiene su propio norte esperando ser descubierto.',
    frases: [
      '«Cada hierro olvidado bajo la arena espera que alguien pase con la piedra justa.»',
      '«Si cruzas la puerta del pabellón, tómate tu tiempo con los tres meridianos: el cielo no entiende de apuros.»',
      '«En los caminos largos se aprende que la memoria y la brújula sirven para el mismo oficio.»',
    ],
  },
  {
    id: 'candelaria',
    nombre: 'Candelaria la vidriera',
    nombreCorto: 'Candelaria',
    lugar: 'Pedestal de la Lupa Solar y Carpa del Hielo',
    oficio: 'Óptica costeña y custodia del cristal',
    epigrafe: 'Sabe pulir lentes de bronce y leer en el brillo del hielo el agua que bajó de la sierra.',
    semblanza:
      'Óptica costeña de pañuelo turquesa, gafas de latón apoyadas sobre la frente, blusa crema y morral de lentes. Recorre las ferias del Caribe afinando espejos prismáticos y enseñando a mirar lo que la luz corriente pasa por alto.',
    frases: [
      '«Quien ajusta bien una lente descubre constelaciones donde otros solo veían papel oscuro.»',
      '«El hielo de la carpa no le teme a la tarde: solo pide que lo miren con la luz en el ángulo exacto.»',
      '«Guarda siempre un espejo limpio en el bolsillo; nunca se sabe cuándo hará falta desviar un rayo de sol.»',
    ],
  },
]

for (const persona of CAP2_REPARTO) {
  Object.defineProperty(CAP2_REPARTO, persona.id, {
    value: persona,
    enumerable: false,
  })
}

export const CAP2_VECINOS = {
  saludos: [
    '«Llegaron con el primer viento de marzo y en media hora encendieron más faroles que todo el pueblo junto.»',
    '«Vi un clavo saltar solo desde la esquina hasta el carro de Melchor, como si alguien lo llamara por su nombre.»',
    '«Dicen que dentro de la carpa rayada guardan un pedazo de frío tan claro que uno se ve reflejado entero.»',
    '«Candelaria me prestó su lente un momento y en el mapa viejo aparecieron tres estrellas que nadie conocía.»',
    '«Al caer la tarde, las luciérnagas de la plaza se pasan todas a la Explanada Norte detrás de los faroles.»',
    '«Nadie sabe cómo caben tantos alambiques de cobre dentro de ese pabellón al oriente de la feria.»',
    '«Si acercas la mano a la carpa del hielo, sientes una brisa de madrugada aunque el aire esté tibio.»',
    '«El gran astrolabio del fondo parece quieto, pero cada vez que alguien resuelve una prueba sus anillos se mueven un poco.»',
    '«Mi hermana compró una aguja imantada y ahora asegura que hasta las sábanas del patio señalan el norte.»',
    '«Aprovecha la feria antes de que levanten las lonas; una caravana así tarda años en volver por el río.»',
    '«Si te pierdes entre los toldos, llama el pulso con Espacio: las luciérnagas ámbar te muestran lo que aún falta.»',
    '«Nunca había visto el cielo de Macondo tan azul y tan cobrizo a la misma hora de la tarde.»',
  ],
  pulso: [
    'Una onda áurea cruza la explanada y las luciérnagas de marzo señalan el rumbo de la feria.',
    'Los faroles del arco parpadean en cadencia y un destello turquesa responde desde la carpa.',
    'El pulso recorre los anillos de bronce del astrolabio y despierta los prodigios que aún esperan.',
    'Motas de escarcha y chispas doradas giran en el crepúsculo indicando tu próximo paso.',
  ],
  astrolabio: {
    antes:
      '<p>La esfera armilar de la explanada aguarda en silencio bajo el cielo crepuscular. Aún faltan prodigios de la feria o el Sello del Astrolabio para despertar sus anillos.</p>',
    listo:
      '<p>Los anillos de bronce vibran con el pulso del hierro, la lente, el hielo y el Sello del Astrolabio. Pulsa E para contemplar el cierre de la Época II.</p>',
  },
}

export function getCap2Prueba(id) {
  return CAP2_PRUEBAS.find((p) => p.id === id) || null
}

export function saludoCap2Vecino(i = 0) {
  const list = CAP2_VECINOS.saludos
  return list[Math.abs(i) % list.length]
}

export function revisitaCap2Prueba(id, n = 0) {
  const entry = getCap2Prueba(id)
  if (!entry) return ''
  const pool = entry.revisita?.length ? entry.revisita : [entry.resumen]
  return pool[Math.abs(n) % pool.length]
}

export function fraseCap2Pulso(n = 0) {
  const list = CAP2_VECINOS.pulso
  return list[Math.abs(n) % list.length]
}
