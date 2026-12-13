// Prosa literaria original, reparto, estampas y voces del mediodía para
// Macondo · El oficio del agua — Época V: El tren amarillo y el salitre.
// Licencia del código: GPL-3.0 · Contenido literario original: CC BY-SA 4.0.

export const CAP5_META = {
  slug: 'cap-05-tren-amarillo',
  era: 'Época V',
  title: 'El tren amarillo y el salitre',
  subtitle: 'Época V · El tren amarillo y el salitre',
  subtituloCorto: 'Estación periférica, flores amarillas y cinematógrafo',
  mapaArte: 'cap5_mapa_estacion',
  musica: 'musica_tren',
  introBanner:
    'A las doce en punto un silbato de bronce rasga la siesta al oriente del pueblo. Entre los rieles recién tendidos sobre la sabana de salitre avanza una locomotora pintada de amarillo vivo, mientras una carpa de cine abre sus cortinas y el aire se llena de pétalos amarillos.',
  introCorta:
    'Cruza la planicie oriental hacia la vía férrea, resuelve las tres pruebas de la estación y alinea los espejos de La Cabina del Cinematógrafo.',
  objetivos: {
    resumen: 'Reúne los tres oficios de la estación y el Sello del Cinematógrafo.',
    cap5_senales: 'Abre el paso en el Semáforo de la Vía y regula el vapor junto al Maquinista',
    cap5_cine: 'Ajusta el compás y el enfoque de los tres rollos en la Carpa del Cinematógrafo',
    cap5_flores: 'Teje cuatro guirnaldas doradas en el Quiosco de las Flores Amarillas',
    cap5_encanto: 'Alinea los tres espejos ópticos en La Cabina del Cinematógrafo',
    cap5_cierre: 'Acércate al Andén del Tren Amarillo para cerrar la Época V',
    completado: 'Época V completada · Puedes pasear por el andén o abrir la Crónica de épocas',
  },
  objectiveLabels: [
    { id: 'cap5_senales', label: 'Las señales de la vía y el vapor' },
    { id: 'cap5_cine', label: 'La manivela del cinematógrafo' },
    { id: 'cap5_flores', label: 'La cosecha de flores amarillas' },
    { id: 'cap5_encanto', label: 'El Sello del Cinematógrafo' },
    { id: 'cap5_cierre', label: 'El Andén del Tren Amarillo' },
  ],
}

export const CAP5_PRUEBAS = [
  {
    id: 'cap5_senales',
    lugar: 'Semáforo de la Vía y Torre de Agua',
    personaje: 'El Maquinista',
    personajeId: 'maquinista',
    titulo: 'Las señales de la vía y el vapor',
    arte: 'cap5_tren_amarillo',
    estampa: 'Vía libre entre el salitre',
    intro:
      '«El salitre de la ciénaga endurece las palancas y el mediodía recalienta la caldera. Abre los tres brazos del semáforo y purga el vapor justo en la banda verde para que la locomotora entre al andén sin sacudidas.»',
    susurros: [
      '«Cada aguja del desvío pide un golpe seco; mientras un brazo siga en rojo, los vagones no cruzarán el cambio.»',
      '«Oye el silbido en el manómetro: suelta la válvula en pulsos cortos antes de que la aguja trepe al rojo.»',
      '«Ya chasqueó el segundo cambio sobre el balasto. Mantén el vapor dócil y abre el último semáforo.»',
    ],
    resumen:
      'El Maquinista despeja los cambios cubiertos de salitre y calibra la presión de la caldera para recibir el tren amarillo.',
    victoria: [
      'Con un golpe metálico que resuena a lo largo de los durmientes, el último brazo del semáforo sube hacia la luz verde. Una bocanada blanca escapa por la chimenea de latón con olor a carbón tierno y leña de guayabo, y los rieles calientes vibran con un zumbido parejo que anuncia la llegada sin tropiezos.',
      'El Maquinista se seca la frente con un pañuelo rojo y golpea con cariño el costado caliente del manómetro. «Aquí el hierro también aprende a respirar al ritmo del trópico: basta una pizca de sal en los pernos para recordarle quién manda en la ciénaga.»',
    ],
    revisita: [
      '«Desde que dejaste la vía franca, el vapor sale tan limpio que las golondrinas se posan en el brazo del semáforo.»',
      '«A las dos de la tarde el sol dobla el horizonte sobre los rieles y parece que el tren viajara por un espejo de agua.»',
      '«Cuando pases junto a la torre de madera, escucha el goteo del tanque: es el mismo río que ahora empuja las ruedas.»',
    ],
  },
  {
    id: 'cap5_cine',
    lugar: 'Carpa del Cinematógrafo',
    personaje: 'La Proyeccionista',
    personajeId: 'proyeccionista',
    titulo: 'La manivela del cinematógrafo',
    arte: 'cap5_cinematografo',
    estampa: 'Sombras vivas en la lona',
    intro:
      '«El calor afloja las correas y la cinta tiembla si giras demasiado aprisa o demasiado lento. Sostén el compás de la manivela y afina la rueda del obturador hasta devolver nitidez a los tres rollos de nuestra memoria.»',
    susurros: [
      '«Escucha el chasquido del diente de arrastre: cuando suena parejo como una chicharra al mediodía, el compás es exacto.»',
      '«Si la figura se parte en dos sobre el lienzo, gira el aro de latón despacio hasta que las siluetas se junten.»',
      '«Dos rollos ya lucen dorados y firmes. Falta el tercero, el de las lluvias y los andenes.»',
    ],
    resumen:
      'La Proyeccionista ajusta la cadencia de la manivela y el foco de vidrio para proyectar tres rollos luminosos sobre la lona.',
    victoria: [
      'El traqueteo entrecortado cede ante un zumbido sedoso y la sábana blanca se vuelve ventana: primero aparece un bote cruzando aguas claras, luego una caravana de faroles en la arena y por último una calle empedrada donde ríen vecinos que nadie había visto quietos en un retrato. El público contiene el aliento mientras los bulbos de la marquesina se encienden en guirnalda.',
      'La Proyeccionista apoya la palma sobre la bobina caliente y sonríe a media luz. «Más de un vecino sale discutiendo de la carpa cuando ve que el forastero que lloraba en la función de ayer vuelve a reír en el mismo cuadro; todavía les asombra que la luz sepa repetir una tarde entera sin gastarla.»',
    ],
    revisita: [
      '«Afuera arde el mediodía, pero aquí adentro cada giro de manivela nos regala una noche de brisa fresca.»',
      '«Guardo el polvo de celuloide en un frasco de vidrio: huele a aceite fino, a lona recién tensada y a feria de puerto.»',
      '«Si quieres ver cómo se unen todas las cintas en una sola visión, acércate a la Cabina del Proyector al sur del andén.»',
    ],
  },
  {
    id: 'cap5_flores',
    lugar: 'Quiosco de las Flores Amarillas',
    personaje: 'La Proyeccionista',
    personajeId: 'proyeccionista',
    titulo: 'La cosecha de flores amarillas',
    arte: 'cap5_flores_amarillas',
    estampa: 'Guirnaldas de lluvia dorada',
    intro:
      '«El viento del oriente trajo una nevada suave de corolas menudas que cubre techos, sombreros y durmientes. Guía el canasto tejido entre las ráfagas y trenza cuatro guirnaldas festivas antes de que el viento las disperse.»',
    susurros: [
      '«Sigue las corrientes doradas donde los pétalos remolinan más espesos; el cesto los recoge mejor si acompaña la brisa.»',
      '«Evita las ráfagas secas de salitre gris: si golpean el canasto, sueltan las flores recién atadas.»',
      '«Ya huelen a miel de cañafístula las primeras guirnaldas. Teje las que faltan para vestir el andén entero.»',
    ],
    resumen:
      'Bajo la llovizna dorada del mediodía, un canasto tejido atrapa pétalos al vuelo para vestir la estación con guirnaldas.',
    victoria: [
      'Al anudarse la cuarta guirnalda, la lluvia de flores cambia de cadencia y cae como una cortina serena sobre la estación. Los techos de zinc, las barandas de madera y hasta la trompa negra de la locomotora quedan orlados de amarillo vivo, mientras un perfume de polen y agua lluvia templa el olor seco del salitre.',
      'La Proyeccionista cuelga una corona menuda en el poste del quiosco y sacude los pétalos de su manga. «Nadie acertó a señalar de qué copa tan alta bajaron estas flores; caen parejo sobre los durmientes, las sombrillas y los techos de zinc como si el cielo de mediodía hubiera sacudido un cañaguate entero.»',
    ],
    revisita: [
      '«Los niños barren montones de pétalos junto al quiosco y a los cinco minutos la brisa vuelve a tapar los escalones.»',
      '«Una flor amarilla metida entre las páginas del cuaderno conserva el color del mediodía aunque pasen diez temporadas de sol.»',
      '«Mira el tren desde aquí: cubierto de guirnaldas parece menos máquina de hierro y más barco de fiesta.»',
    ],
  },
]

for (const prueba of CAP5_PRUEBAS) {
  Object.defineProperty(CAP5_PRUEBAS, prueba.id, {
    value: prueba,
    enumerable: false,
  })
}

export const CAP5_ENCANTO = {
  id: 'cap5_encanto',
  lugar: 'Cabina del Proyector',
  personaje: 'La Proyeccionista',
  personajeId: 'proyeccionista',
  titulo: 'La Cabina del Cinematógrafo',
  arte: 'cap5_sala_proyeccion',
  estampa: 'El Sello del Cinematógrafo',
  sello: 'Sello del Cinematógrafo',
  resumen:
    'Una sala interior de madera torneada y terciopelo carmesí donde tres pedestales ópticos proyectan las memorias del pueblo sobre una pantalla plateada.',
  lore: [
    'Tras las cortinas pesadas de la Cabina del Proyector se abre una sala íntima de cedro pulido, molduras art-déco de latón y piso taraceado que huele a aceite de máquina y madera encerada. Al fondo cuelga una pantalla plateada enmarcada por cortinajes carmesí que respiran apenas con la corriente de la cabina.',
    'Desde la galería superior baja un cono de luz ambarina poblado de motas doradas. Sobre el parqué aguardan tres pedestales de espejo y carrete —el Lente del Río, el Carrete de las Flores y el Obturador del Tren— esperando que alguien los oriente hacia la pantalla para fundir sus tres reflejos en un solo montaje vivo.',
  ],
  intro:
    '«Entra despacio, viajero. Camina entre los tres pedestales ópticos y pulsa E para girar cada espejo hasta dirigir su haz hacia el centro de la pantalla plateada.»',
  pedestalNames: ['Lente del Río', 'Carrete de las Flores', 'Obturador del Tren'],
  pedestales: [
    {
      id: 'rio',
      nombre: 'Lente del Río',
      descripcion: 'Refleja las aguas claras de la aldea primera y el pulso de las canoas.',
      alineado: 'El Lente del Río fija un resplandor turquesa sobre el borde izquierdo de la pantalla.',
    },
    {
      id: 'flores',
      nombre: 'Carrete de las Flores',
      descripcion: 'Guarda el giro dorado de los pétalos que cubren los techos al mediodía.',
      alineado: 'El Carrete de las Flores proyecta una lluvia ambarina sobre el lienzo plateado.',
    },
    {
      id: 'tren',
      nombre: 'Obturador del Tren',
      descripcion: 'Marca el compás metálico de los rieles, el vapor y las visitas llegadas del mar.',
      alineado: 'El Obturador del Tren encaja su haz cobrizo y cierra el foco completo de la sala.',
    },
  ],
  pistas: [
    'Acércate a un pedestal de espejo y pulsa E para girar su montura cuarenta y cinco grados.',
    'Sigue con la vista el haz de luz: cada espejo debe apuntar hacia el corazón de la pantalla plateada al norte de la sala.',
    'Cuando el Lente del Río, el Carrete de las Flores y el Obturador del Tren converjan a la vez, se encenderá el montaje dorado de Macondo.',
  ],
  hints: [
    'Acércate a un pedestal óptico y pulsa E para girar su espejo cuarenta y cinco grados.',
    'Alinea cada haz luminoso hasta que alcance la pantalla plateada al fondo de la cabina.',
    'Al converger los tres espejos a la vez, recibirás el Sello del Cinematógrafo.',
  ],
  victoria: [
    'Los tres haces se cruzan frente a la pantalla plateada y la cortina de humo dorado se abre en un montaje continuo: el agua de las veinte casas, las carpas de la feria, los letreros nocturnos, los peces de taller y el tren amarillo desfilan en una misma tira luminosa que baña de oro el terciopelo carmesí.',
    'La Proyeccionista detiene la bobina con un gesto limpio y te tiende el Sello del Cinematógrafo en bronce bruñido. «Desde hoy las imágenes del pueblo quedan guardadas en esta cinta de luz, listas para volver a andar cada vez que alguien gire la manivela.»',
  ],
  revisita: [
    'El montaje dorado sigue corriendo en silencio sobre la pantalla plateada mientras el proyector zumba como una rueca.',
    '«El Sello del Cinematógrafo ya brilla en tu morral. En el Andén del Tren Amarillo te espera el cierre de esta época.»',
  ],
}

export const CAP5_FINAL = {
  id: 'cap5_final',
  titulo: 'El silbato hacia el oriente',
  epigrafe: '«Cuando el hierro trae mundos nuevos al andén, cada flor amarilla recuerda de qué tierra venimos.»',
  arte: 'cap5_final_tren',
  antes:
    'La locomotora amarilla reposa junto al andén de madera con la caldera encendida. Reúne los tres oficios de la estación y el Sello del Cinematógrafo en la Cabina del Proyector para dar la señal de partida.',
  listo:
    'La vía está franca, las guirnaldas visten la estación y el Sello del Cinematógrafo responde en tu morral. Acércate al Andén del Tren Amarillo para contemplar el cierre de la Época V.',
  parrafos: [
    'Al posar el Sello del Cinematógrafo sobre la campanilla de bronce del andén, el faro frontal de la locomotora barre las tablas soleadas con un haz dorado y un silbato largo recorre toda la planicie del oriente. Las flores amarillas se levantan en remolinos luminosos alrededor de los vagones mientras el semáforo parpadea en verde limpio.',
    'El Maquinista saluda desde el estribo con su aceitera de latón y La Proyeccionista descorre la cortina de la carpa para que los vecinos contemplen juntos el desfile de ruedas, salitre y pétalos. Ya nada volverá a ser tan quieto como en los años del río solo: con el ferrocarril entraron músicas desconocidas, cajas de películas, mercaderes impacientes y noticias de puertos remotos.',
    'Cuando el penacho de vapor se confunde con las nubes blancas del mediodía y el eco de los rieles se apaga hacia la costa, el aire sobre la estación se vuelve ligeramente húmedo y grave. Allá arriba, detrás de la claridad ardiente, comienzan a juntarse nubes plateadas que presagian la gran lluvia por venir.',
  ],
}

export const CAP5_ESTAMPAS = [
  {
    tipo: 'prueba',
    id: 'cap5_senales',
    arte: 'cap5_tren_amarillo',
    titulo: 'Semáforo de la Vía',
    subtitulo: 'Vía libre entre el salitre',
    descripcion: 'Tres brazos de señalización se abren en verde mientras el vapor purga la caldera.',
  },
  {
    tipo: 'prueba',
    id: 'cap5_cine',
    arte: 'cap5_cinematografo',
    titulo: 'Carpa del Cinematógrafo',
    subtitulo: 'Sombras vivas en la lona',
    descripcion: 'Una manivela acompasada devuelve nitidez a tres rollos de cine mudo bajo la carpa.',
  },
  {
    tipo: 'prueba',
    id: 'cap5_flores',
    arte: 'cap5_flores_amarillas',
    titulo: 'Quiosco de las Flores',
    subtitulo: 'Guirnaldas de lluvia dorada',
    descripcion: 'Cuatro guirnaldas tejidas al vuelo visten el andén con la lluvia de pétalos amarillos.',
  },
  {
    tipo: 'encanto',
    id: 'cap5_encanto',
    arte: 'cap5_sala_proyeccion',
    titulo: 'La Cabina del Cinematógrafo',
    subtitulo: 'El Sello del Cinematógrafo',
    descripcion: 'Tres espejos ópticos funden sus haces en un montaje dorado sobre la pantalla plateada.',
  },
  {
    tipo: 'final',
    id: 'cap5_final',
    arte: 'cap5_final_tren',
    titulo: 'Andén del Tren Amarillo',
    subtitulo: 'El silbato hacia el oriente',
    descripcion: 'El faro del tren amarillo barre el andén mientras el pueblo entra en un tiempo nuevo.',
  },
]

export const CAP5_REPARTO = [
  {
    id: 'maquinista',
    nombre: 'El Maquinista',
    nombreCorto: 'Maquinista',
    lugar: 'Semáforo de la Vía y Andén del Tren Amarillo',
    oficio: 'Conductor de la locomotora y guardián de los desvíos',
    epigrafe: 'Mide las distancias del trópico en paladas de carbón, gotas de aceite y silbidos de bronce.',
    semblanza:
      'Ferroviario de hombros anchos, gorra azul marino con visera y galón dorado, casaca azul oscuro de botones de latón y pañuelo rojo anudado al cuello. Conoce cada perno de la locomotora amarilla y sabe leer en la vibración del riel cuándo el salitre frena un cambio.',
    frases: [
      '«El tren amarillo llega puntual cuando la caldera, el carbón y la brisa de la ciénaga se ponen de acuerdo.»',
      '«Pon el oído cerca del riel y sabrás si la lluvia viene lejos o si ya bajó por los manglares.»',
      '«Antes todo entraba por canoa; ahora el hierro nos trae el mundo entero en un mediodía.»',
    ],
  },
  {
    id: 'proyeccionista',
    nombre: 'La Proyeccionista',
    nombreCorto: 'Proyeccionista',
    lugar: 'Carpa del Cinematógrafo y Cabina del Proyector',
    oficio: 'Operadora de manivela y tejedora de luz',
    epigrafe: 'Hace caminar las sombras sobre la lona con el pulso exacto de una muñeca paciente.',
    semblanza:
      'Operadora costeña de chaleco carmesí con ribetes dorados, blusa de mangas remangadas y boina ladeada con cinta. Recorre estaciones nuevas afinando bobinas de celuloide y enseñando a mirar el cine mudo con la misma calma con que se oye un cuento en el patio.',
    frases: [
      '«Cada vuelta pareja de la manivela deja ver dos veces lo que en la calle pasa en un parpadeo.»',
      '«Si los vecinos discuten con las sombras de la lona, es señal de que la proyección quedó bien enfocada.»',
      '«Dentro de la cabina el tiempo corre al ritmo de los tres espejos; entra cuando quieras probar el foco.»',
    ],
  },
]

for (const persona of CAP5_REPARTO) {
  Object.defineProperty(CAP5_REPARTO, persona.id, {
    value: persona,
    enumerable: false,
  })
}

export const CAP5_VECINOS = {
  saludos: [
    '«Desde temprano bajamos todos al oriente solo para oír pitar esa locomotora pintada como flor de cañaguate.»',
    '«Dicen que el tren trae hielo, telas de puerto, máquinas de escribir y gente que habla con prisa.»',
    '«Anoche me senté en la primera banca de la carpa y juro que el polvo iluminado del proyector parecía lluvia de oro sobre nuestras cabezas.»',
    '«Mira los rieles al sol: brillan como si alguien hubiera tendido dos ríos derechos sobre el salitre.»',
    '«Sacudo el sombrero cada cinco minutos y al instante vuelven a caerme flores amarillas en la copa.»',
    '«El Maquinista lleva una aceitera de cobre que brilla más que las campanas de la iglesia.»',
    '«Si pasas detrás de la carpa del cine, se oye el zumbido de la Cabina del Proyector como un enjambre dorado.»',
    '«La torre de agua junto al desvío huele a cedro mojado y refresca hasta diez pasos a la redonda.»',
    '«Mi abuelo dice que tanto hierro y tanta bulla acabarán atrayendo un aguacero de los que no olvidan las casas.»',
    '«Las guirnaldas del quiosco dejaron el andén tan alegre que parece domingo a plena mitad de semana.»',
    '«Si pierdes el rumbo entre el gentío del andén, llama el pulso con Espacio para ver qué estación te aguarda.»',
    '«Nunca pensé ver el rostro de Macondo proyectado en grande sobre una sábana blanca.»',
  ],
  pulso: [
    'Una ráfaga dorada agita las flores amarillas y señala hacia el próximo oficio de la estación.',
    'Un eco suave de campanilla ferroviaria vibra sobre los rieles marcando tu camino.',
    'El haz del cinematógrafo destella sobre la planicie de salitre revelando lo que aún falta.',
    'Pétalos amarillos y chispas de vapor giran al mediodía indicando tu siguiente parada.',
  ],
  anden: {
    antes:
      '<p>La locomotora amarilla reposa junto al andén de madera con el vapor en espera. Aún faltan oficios de la estación o el Sello del Cinematógrafo para encender el faro y dar la señal de salida.</p>',
    listo:
      '<p>La vía está libre, la marquesina del cine brilla, las guirnaldas cubren el andén y el Sello del Cinematógrafo vibra en tu morral. Pulsa E para contemplar el cierre de la Época V.</p>',
  },
}

export function getCap5Prueba(id) {
  return CAP5_PRUEBAS.find((p) => p.id === id) || null
}

export function saludoCap5Vecino(i = 0) {
  const list = CAP5_VECINOS.saludos
  return list[Math.abs(i) % list.length]
}

export function revisitaCap5Prueba(id, n = 0) {
  const entry = getCap5Prueba(id)
  if (!entry) return ''
  const pool = entry.revisita?.length ? entry.revisita : [entry.resumen]
  return pool[Math.abs(n) % pool.length]
}

export function fraseCap5Pulso(n = 0) {
  const list = CAP5_VECINOS.pulso
  return list[Math.abs(n) % list.length]
}
