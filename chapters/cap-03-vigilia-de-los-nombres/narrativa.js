// Prosa literaria original, reparto, estampas y voces de vigilia para
// Macondo · El oficio del agua — Época III: La vigilia de los nombres.
// Licencia del código: GPL-3.0 · Contenido literario original: CC BY-SA 4.0.

export const CAP3_META = {
  slug: 'cap-03-vigilia-de-los-nombres',
  era: 'Época III',
  title: 'La vigilia de los nombres',
  subtitle: 'Época III · La vigilia de los nombres',
  subtituloCorto: 'La peste del insomnio, la botica nocturna y los letreros vivos',
  mapaArte: 'cap3_mapa_vigilia',
  musica: 'musica_vigilia',
  introBanner:
    'Una luna plateada y persistente se ha quedado quieta sobre los tejados. Sin el alivio del sueño, la neblina empieza a desdibujar el nombre de las cosas cotidianas, y el pueblo entero cuelga papeles escritos a tinta bajo los faroles para no perder su memoria.',
  introCorta:
    'Cruza el Arco de los Letreros, ayuda a Mateo y Amparo a sostener los nombres de la plaza y ordena los tres atriles en La Sala de los Letreros Vivos.',
  objetivos: {
    resumen: 'Sostén los nombres del pueblo en las tres vigilias y reúne el Sello de los Nombres.',
    cap3_etiquetas: 'Anuda los seis letreros antes de que la bruma los borre en la Mesa de Tintas',
    cap3_botica: 'Equilibra el brebaje de memoria junto a Amparo en la Botica Nocturna',
    cap3_sonidos_dormidos: 'Teje las cuatro olas de calma en el Telar de los Sonidos Dormidos',
    cap3_encanto: 'Alinea los tres atriles mnemotécnicos en La Sala de los Letreros Vivos',
    cap3_cierre: 'Acércate a la Pizarra Mayor de la Plaza para cerrar la Época III',
    completado: 'Época III completada · Puedes pasear bajo la luna serena o cambiar de época',
  },
  objectiveLabels: [
    { id: 'cap3_etiquetas', label: 'Los letreros de la vigilia' },
    { id: 'cap3_botica', label: 'El brebaje de la botica nocturna' },
    { id: 'cap3_sonidos_dormidos', label: 'El telar de los sonidos dormidos' },
    { id: 'cap3_encanto', label: 'El Sello de los Nombres' },
    { id: 'cap3_cierre', label: 'La Pizarra Mayor de la Plaza' },
  ],
}

export const CAP3_PRUEBAS = [
  {
    id: 'cap3_etiquetas',
    lugar: 'Mesa de Tintas y Etiquetas',
    personaje: 'Mateo',
    personajeId: 'mateo',
    titulo: 'Los letreros de la vigilia',
    arte: 'cap3_letreros_plaza',
    estampa: 'Tinta contra la niebla',
    intro:
      '«Cuando falta el descanso, el olvido entra sin hacer ruido por las rendijas. Enlaza cada letrero luminoso con su silueta antes de que la bruma lunar desvanezca el trazo.»',
    susurros: [
      '«Comienza por lo más cercano al cuerpo: el agua, el río y el pozo sostienen todo lo demás.»',
      '«Si la neblina empaña un borde, escucha el pulso del papel y busca la forma exacta en la mesa.»',
      '«Ya brillan varios rótulos con tinta firme; ata los últimos antes de que cambie la brisa de medianoche.»',
    ],
    resumen:
      'Mateo moja la pluma en tinta de nogal y escribe letreros de algodón para devolver su nombre al agua, al pan, al pozo y a las casas.',
    victoria: [
      'Al quedar anudado el último cordel, un brillo dorado de cera y tinta nueva recorre los letreros colgados a lo largo del callejón oriental. Donde antes solo flotaban manchas pálidas entre la bruma, ahora cada cuerda sostiene palabras nítidas que la brisa mece sin borrar.',
      'Mateo limpia la plumilla con un retazo de lino y levanta el farol hacia la plaza. «Cada rótulo atado a una puerta o a un cántaro sirve de amarre contra la madrugada larga; así mañana nadie tendrá que adivinar para qué sirve el agua ni dónde queda su mesa.»',
    ],
    revisita: [
      '«Desde que fijaste los seis letreros, hasta los muchachos pasan leyendo en voz alta para recordar el sabor del pan recién hecho.»',
      '«La tinta de nogal huele a corteza húmeda y aguanta mejor el sereno que cualquier promesa apurada.»',
      '«Mira cómo bailan las etiquetas sobre los aleros: parecen pequeñas velas que no se apagan con el viento.»',
    ],
  },
  {
    id: 'cap3_botica',
    lugar: 'Botica Nocturna',
    personaje: 'Amparo',
    personajeId: 'amparo',
    titulo: 'El brebaje de la botica nocturna',
    arte: 'cap3_botica_nocturna',
    estampa: 'Rocío en el alambique',
    intro:
      '«Nadie recuerda cuándo cerró los ojos por última vez, pero las hierbas del patio todavía guardan el compás del rocío. Ajusta las tres llaves de latón hasta que las esencias respiren en armonía.»',
    susurros: [
      '«La hierba nocturna pide mano liviana; si la abres de golpe, ahoga el perfume del agua de pozo.»',
      '«Observa el temblor azulado en los frascos de vidrio: cuando los tres niveles coinciden en su franja dorada, el vapor se aclara.»',
      '«Ya casi cae la primera gota limpia en la redoma. Sostén el equilibrio sin dejar enfriar el alambique.»',
    ],
    resumen:
      'Amparo destila hojas de toronjil, agua serena de pozo y rocío lunar en frascos de vidrio para despejar el sopor del olvido.',
    victoria: [
      'En cuanto las tres llaves encuentran su punto exacto, la niebla espesa que rodeaba el mostrador se condensa en un rocío iridiscente con aroma de albahaca, menta fresca y lluvia lejana. Los frascos alineados en los anaqueles tintinean a la vez con una claridad que devuelve el color a los ojos cansados.',
      'Amparo destapa la redoma principal y sirve dos vasos pequeños de líquido aromático. «Bebe un sorbo despacio: el toronjil despeja la frente, quita el óxido del recuerdo y devuelve a cada vecino el camino exacto de su puerta.»',
    ],
    revisita: [
      '«El vapor de la botica ya no nubla el callejón: ahora deja sobre las hojas un rocío claro que huele a madrugada.»',
      '«Los vecinos pasan a mojarse las sienes con esencia de toronjil y salen recordando el nombre de sus abuelos.»',
      '«Quien mantiene un farol encendido en la botica a medianoche acompaña al caserío entero hasta que aclara el cielo.»',
    ],
  },
  {
    id: 'cap3_sonidos_dormidos',
    lugar: 'Telar de los Sonidos Dormidos',
    personaje: 'Amparo',
    personajeId: 'amparo',
    titulo: 'El telar de los sonidos dormidos',
    arte: 'cap3_pizarra_memoria',
    estampa: 'Compás del primer descanso',
    intro:
      '«Para que el sueño regrese al caserío hay que devolverle su cadencia antigua. Suelta cada onda de campana de agua al paso exacto del péndulo plateado y teje cuatro olas de reposo sobre la plaza.»',
    susurros: [
      '«No persigas el péndulo con ansiedad: aguarda a que cruce el centro luminoso del bastidor.»',
      '«Cada campanilla que acierta en su compás enciende una hebra dorada en el telar de la memoria.»',
      '«El viento del norte ya trae un rumor más manso; teje la última ola para acunar los tejados.»',
    ],
    resumen:
      'Un bastidor de madera y péndulo de plata entrelaza campanillas de agua y arrullos costeros para invocar el primer descanso.',
    victoria: [
      'Con la cuarta ola tejida a tiempo, el bastidor entero vibra como una marimba de agua suave. Un resplandor ámbar asciende por los hilos tensados, y por primera vez en muchas noches se escucha desde las casas cercanas el suspiro hondo de quienes apoyan la cabeza sin temor a olvidar su nombre al despertar.',
      'Amparo detiene el péndulo con la yema de los dedos y contempla las hebras luminosas. «Escucha cómo bajan las voces en las ventanas: el sueño regresa despacio cuando el oído reconoce la cadencia antigua de la casa.»',
    ],
    revisita: [
      '«Si acercas el oído al bastidor, todavía se oye el vaivén del río mezclándose con el canto de los grillos.»',
      '«Las campanillas ya no suenan frías bajo la luna; guardan un eco suave que invita a bajar la voz.»',
      '«Cada hilo que tejiste en el telar devolvió un pedazo de tregua a las familias del caserío.»',
    ],
  },
]

for (const prueba of CAP3_PRUEBAS) {
  Object.defineProperty(CAP3_PRUEBAS, prueba.id, {
    value: prueba,
    enumerable: false,
  })
}

export const CAP3_ENCANTO = {
  id: 'cap3_encanto',
  lugar: 'Archivo de las Velas',
  personaje: 'Mateo',
  personajeId: 'mateo',
  titulo: 'La Sala de los Letreros Vivos',
  arte: 'cap3_archivo_velas',
  estampa: 'El Sello de los Nombres',
  sello: 'Sello de los Nombres',
  resumen:
    'Un archivo abovedado de madera e índigo donde cientos de etiquetas flotan alrededor de una lámpara central aguardando que tres atriles unan sus haces.',
  lore: [
    'Al cruzar el umbral del Archivo de las Velas se abre una cámara abovedada de cedro oscuro y bóveda índigo, iluminada por faroles claros que flotan sin humo. Sobre el suelo pintado como un gran libro de cuentas se extienden renglones dorados que conducen hacia el centro.',
    'Bajo la lámpara monumental de los nombres giran despacio cientos de papeletas escritas a mano, suspendidas como mariposas de algodón. Alrededor descansan tres atriles tallados —del Agua, de los Oficios y del Sueño— cuyos prismas de tinta esperan converger en un solo haz.',
  ],
  intro:
    '«Bienvenido a La Sala de los Letreros Vivos. Camina hacia los tres atriles y pulsa E para orientar sus haces dorados hasta que el Agua, los Oficios y el Sueño enciendan juntos la lámpara de los nombres.»',
  lecternNames: ['Atril del Agua', 'Atril de los Oficios', 'Atril del Sueño'],
  atriles: [
    {
      id: 'agua',
      nombre: 'Atril del Agua',
      descripcion: 'Conserva los nombres del río, el pozo, la lluvia y los cántaros de la ribera.',
      alineado: 'El Atril del Agua enlaza su haz dorado con la lámpara de los nombres.',
    },
    {
      id: 'oficios',
      nombre: 'Atril de los Oficios',
      descripcion: 'Resguarda el pulso del pan, la alfarería, las herramientas y las casas del pueblo.',
      alineado: 'El Atril de los Oficios fija su línea cálida en el corazón del archivo.',
    },
    {
      id: 'sueno',
      nombre: 'Atril del Sueño',
      descripcion: 'Guarda los arrullos nocturnos, la pausa del cuerpo y la vuelta del amanecer.',
      alineado: 'El Atril del Sueño cierra el triángulo de luz y despierta la bóveda entera.',
    },
  ],
  pistas: [
    'Acércate a un atril y pulsa E para girar su lector de latón hasta apuntar hacia la lámpara central.',
    'Sigue las líneas doradas pintadas sobre el suelo del archivo para comprobar cuándo el haz alcanza el centro.',
    'Cuando el Atril del Agua, el Atril de los Oficios y el Atril del Sueño converjan a la vez, recibirás el Sello de los Nombres.',
  ],
  hints: [
    'Acércate a un atril y pulsa E para girar su lector de latón hacia la lámpara central.',
    'Observa cómo cada haz dorado se alarga hasta alcanzar el núcleo luminoso de los letreros.',
    'Al alinear los tres atriles a la vez despertarás la corona de nombres y recibirás el Sello de los Nombres.',
  ],
  victoria: [
    'Al cerrarse el tercer haz sobre la lámpara central, los cientos de papeletas flotantes se ordenan en una espiral dorada que sube hasta la bóveda de madera. Ninguna palabra choca ni se borra: los nombres del río, de las manos que trabajan y del descanso nocturno forman una constelación serena sobre toda la sala.',
    'Mateo cierra con cuidado el libro mayor y pone en tu palma el Sello de los Nombres. «Ya podemos bajar los letreros de las esquinas: cuando el caserío vuelve a decir sus palabras en voz alta, la memoria camina por su cuenta.»',
  ],
  revisita: [
    'Los letreros de algodón siguen orbitando en paz alrededor de la lámpara encendida, bañando de ámbar los estantes.',
    '«El Sello de los Nombres ya reposa contigo. Afuera, la Pizarra Mayor de la Plaza aguarda el cierre de esta vigilia.»',
  ],
}

export const CAP3_FINAL = {
  id: 'cap3_final',
  titulo: 'El regreso del sueño y la memoria',
  epigrafe: '«Ninguna niebla borra para siempre aquello que un pueblo entero se atreve a nombrar en voz alta.»',
  arte: 'cap3_final_vigilia',
  antes:
    'La Pizarra Mayor aguarda en el corazón de la plaza bajo el resplandor de la luna. Completa las tres vigilias y reúne el Sello de los Nombres en el Archivo de las Velas para disipar la bruma del insomnio.',
  listo:
    'Los letreros firmes, el rocío de la botica, el compás del sueño y el Sello de los Nombres responden juntos. Acércate a la Pizarra Mayor de la Plaza para cerrar la Época III.',
  parrafos: [
    'Al estampar el Sello de los Nombres sobre la Pizarra Mayor, la bruma lunar que envolvía los callejones se abre despacio como un telón húmedo. Los letreros colgados de los aleros pierden su urgencia angustiosa y brillan una última vez con luz de miel antes de quedarse quietos bajo la brisa fresca del alba.',
    'Amparo guarda sus frascos de toronjil en el morral de cuero y Mateo seca sus plumillas antes de cerrar los cuadernos de tinta fresca. Tras las celosías de madera se apagan los faroles uno a uno mientras las hamacas vuelven a mecerse con el peso tranquilo de cuerpos al fin vencidos por el descanso.',
    'Cuando los primeros gallos cantan junto a la ribera y el olor a café recién colado cruza los patios, las familias abren sus postigos y reconocen sin titubear la tinaja de barro, el pan en la mesa y el curso claro del río. De la larga noche solo quedan pizarras limpias y cuadernos compartidos para recordar juntos.',
  ],
}

export const CAP3_ESTAMPAS = [
  {
    tipo: 'prueba',
    id: 'cap3_etiquetas',
    arte: 'cap3_letreros_plaza',
    titulo: 'Mesa de Tintas y Etiquetas',
    subtitulo: 'Tinta contra la niebla',
    descripcion: 'Mateo anuda letreros de algodón iluminados para que la bruma no borre los nombres cotidianos.',
  },
  {
    tipo: 'prueba',
    id: 'cap3_botica',
    arte: 'cap3_botica_nocturna',
    titulo: 'Botica Nocturna',
    subtitulo: 'Rocío en el alambique',
    descripcion: 'Amparo destila hierba nocturna, agua de pozo y rocío lunar hasta despejar el aire del callejón.',
  },
  {
    tipo: 'prueba',
    id: 'cap3_sonidos_dormidos',
    arte: 'cap3_pizarra_memoria',
    titulo: 'Telar de los Sonidos Dormidos',
    subtitulo: 'Compás del primer descanso',
    descripcion: 'Un péndulo plateado teje campanillas de agua y devuelve al caserío el ritmo del sueño.',
  },
  {
    tipo: 'encanto',
    id: 'cap3_encanto',
    arte: 'cap3_archivo_velas',
    titulo: 'Archivo de las Velas',
    subtitulo: 'El Sello de los Nombres',
    descripcion: 'Tres atriles alineados ordenan cientos de etiquetas flotantes bajo la bóveda de madera.',
  },
  {
    tipo: 'final',
    id: 'cap3_final',
    arte: 'cap3_final_vigilia',
    titulo: 'Pizarra Mayor de la Plaza',
    subtitulo: 'El regreso del sueño y la memoria',
    descripcion: 'La neblina del insomnio se levanta al alba y el caserío vuelve a dormir en paz.',
  },
]

export const CAP3_REPARTO = [
  {
    id: 'amparo',
    nombre: 'Amparo la boticaria',
    nombreCorto: 'Amparo',
    lugar: 'Botica Nocturna y Telar de los Sonidos Dormidos',
    oficio: 'Boticaria nocturna y guardiana de las esencias del sueño',
    epigrafe: 'Mide infusiones de toronjil y rocío lunar para mantener despierto el recuerdo cuando falta el descanso.',
    semblanza:
      'Boticaria serena de piel tostada por la costa, chal tejido en tonos índigo y verde esmeralda, morral de cuero con frascos de botica al costado y cabello oscuro recogido en un moño trenzado con hebras plateadas. Conoce el pulso de las hierbas ribereñas y atiende el mostrador a cualquier hora de la madrugada sin perder la templanza.',
    frases: [
      '«Un frasco bien medido aclara el aire antes de que la bruma se meta en los ojos.»',
      '«El sueño vuelve solo cuando las manos confían en que nada importante se perderá mientras descansan.»',
      '«Huele estas hojas de albahaca recién cortadas: el aroma recuerda mucho antes que la prisa.»',
    ],
  },
  {
    id: 'mateo',
    nombre: 'Mateo el escribano',
    nombreCorto: 'Mateo',
    lugar: 'Mesa de Tintas y Archivo de las Velas',
    oficio: 'Escribano de plaza y custodio de los letreros',
    epigrafe: 'Lleva los dedos manchados de tinta de nogal y un morral lleno de cordeles para rotular la aldea entera.',
    semblanza:
      'Escribano de complexión ancha, guayabera de lino marfil, chaleco oscuro salpicado de tinta, anteojos redondos de latón y gorra baja de tela. Recorre los callejones fijando papeletas en puertas, cántaros y esquinas, convencido de que la letra clara es el dique más noble contra el olvido.',
    frases: [
      '«Mientras quede tinta en el tintero y cordel en el bolsillo, ningún oficio perderá su nombre.»',
      '«En el Archivo de las Velas los papeles parecen sueltos, pero basta orientar tres atriles para oír su orden.»',
      '«Escribir despacio es una manera de alumbrar la calle sin despertar al viento.»',
    ],
  },
]

for (const persona of CAP3_REPARTO) {
  Object.defineProperty(CAP3_REPARTO, persona.id, {
    value: persona,
    enumerable: false,
  })
}

export const CAP3_VECINOS = {
  saludos: [
    '«Llevo cuatro noches con los ojos abiertos mirando cómo la luna se queda quieta encima del flamboyán.»',
    '«Mateo me colgó un letrero en el cántaro para que no olvide que sirve para traer agua fresca del pozo.»',
    '«El aroma de toronjil y albahaca que sale de la botica de Amparo es lo único que me despeja la frente.»',
    '«Al pasar bajo el Arco de los Letreros sentí que las palabras susurraban juntas con la brisa.»',
    '«Dicen que en el Archivo de las Velas las etiquetas flotan solas como mariposas de papel.»',
    '«Esta tarde casi olvido cómo se llamaba la escoba del patio hasta que leí el cartel atado al mango.»',
    '«Cuando suenan las campanillas allá al norte, cerca del telar, me dan unas ganas mansas de recostarme.»',
    '«Las polillas lunares dan vueltas alrededor de los faroles índigo como si también estuvieran leyendo.»',
    '«La Pizarra Mayor del centro guarda el recuento de todo el pueblo; ojalá pronto podamos borrar el miedo.»',
    '«Nunca había visto el caserío tan azul ni tan silencioso a esta hora de la madrugada.»',
    '«Si la neblina te confunde en algún callejón, pulsa Espacio: las chispas lunares muestran dónde hace falta tu mano.»',
    '«Dicen los mayores que cuando vuelva el primer sueño profundo, el agua del río sonará el doble de clara.»',
  ],
  pulso: [
    'Una onda plateada cruza los callejones y las luciérnagas lunares señalan los letreros que aún aguardan.',
    'Los faroles del insomnio responden en cadencia y un destello cálido marca el rumbo en la plaza.',
    'El pulso recorre las cuerdas de papeletas y aviva las tintas que todavía esperan tu visita.',
    'Chispas de luna y ámbar giran sobre los tejados indicando tu próximo paso en la vigilia.',
  ],
  cierre: {
    antes:
      '<p>La Pizarra Mayor permanece velada por la bruma nocturna en el corazón de la plaza. Aún faltan vigilias por completar o el Sello de los Nombres del Archivo de las Velas para disipar el insomnio.</p>',
    listo:
      '<p>Los letreros firmes, el rocío limpio de la botica, el compás del sueño y el Sello de los Nombres brillan juntos sobre la Pizarra Mayor. Pulsa E para contemplar el cierre de la Época III.</p>',
  },
}

export function getCap3Prueba(id) {
  return CAP3_PRUEBAS.find((p) => p.id === id) || null
}

export function saludoCap3Vecino(i = 0) {
  const list = CAP3_VECINOS.saludos
  return list[Math.abs(i) % list.length]
}

export function revisitaCap3Prueba(id, n = 0) {
  const entry = getCap3Prueba(id)
  if (!entry) return ''
  const pool = entry.revisita?.length ? entry.revisita : [entry.resumen]
  return pool[Math.abs(n) % pool.length]
}

export function fraseCap3Pulso(n = 0) {
  const list = CAP3_VECINOS.pulso
  return list[Math.abs(n) % list.length]
}
