// Prosa literaria original, reparto, estampas y voces del diluvio para
// Macondo · El oficio del agua — Época VI: El diluvio y los pergaminos (Gran Epílogo).
// Licencia del código: GPL-3.0 · Contenido literario original: CC BY-SA 4.0.

export const CAP6_META = {
  slug: 'cap-06-diluvio-y-pergaminos',
  era: 'Época VI',
  title: 'El diluvio y los pergaminos',
  subtitle: 'Época VI · El diluvio y los pergaminos',
  subtituloCorto: 'Cuatro años de lluvia, el cuarto de los pergaminos y el viento final',
  mapaArte: 'cap6_mapa_diluvio',
  musica: 'musica_diluvio',
  introBanner:
    'Hace cuatro años que llueve sin tregua sobre los techos de palma y barro. Las calles reflejan nubes de pizarra y plata, pero bajo los aleros persisten los faroles de bronce y un cuarto intacto donde alguien guardó la memoria entera de las seis épocas.',
  introCorta:
    'Cruza el puente bajo el aguacero, abre los diques, descifra los pergaminos, doma la veleta del viento final y entra al Cuarto de los Pergaminos.',
  objetivos: {
    resumen: 'Resuelve las tres pruebas del diluvio y despierta El Cuarto de los Pergaminos.',
    cap6_diques: 'Abre las cuatro compuertas de madera en la Pasarela de los Diques',
    cap6_pergaminos: 'Descifra los tres anillos de glifos en la Mesa de los Pergaminos',
    cap6_viento: 'Acomoda los cuatro folios al viento junto a la Veleta del Viento Final',
    cap6_encanto: 'Alinea los tres atriles en El Cuarto de los Pergaminos',
    cap6_cierre: 'Acércate al Monolito del Círculo del Agua para cerrar la crónica de las seis épocas',
    completado: 'Crónica de Macondo completada · Puedes pasear bajo el claro de oro o visitar cualquier época',
  },
  objectiveLabels: [
    { id: 'cap6_diques', label: 'Los diques del diluvio' },
    { id: 'cap6_pergaminos', label: 'La cifra de los pergaminos' },
    { id: 'cap6_viento', label: 'La rosa del viento final' },
    { id: 'cap6_encanto', label: 'El Cuarto de los Pergaminos' },
    { id: 'cap6_cierre', label: 'El Monolito del Círculo del Agua' },
  ],
}

export const CAP6_PRUEBAS = [
  {
    id: 'cap6_diques',
    lugar: 'Pasarela de los Diques',
    personaje: 'El Pregonero',
    personajeId: 'pregonero',
    titulo: 'Los diques del diluvio',
    arte: 'cap6_diluvio_aldea',
    estampa: 'Aguas de vuelta al río',
    intro:
      '«El aguacero llenó los solares hasta las rodillas, pero el río todavía sabe tragarse lo que es suyo. Gira las cuatro compuertas de cedro y devuélvele cauce a la calle mayor.»',
    susurros: [
      '«Escucha el golpeteo contra la tabla: donde el chorro se detiene, la compuerta todavía mira hacia el patio.»',
      '«Una zanja limpia ya busca la ribera sur. Falta abrir paso en los tablones del medio.»',
      '«Los faroles de bronce empiezan a reflejarse sin espuma. Ya casi baja la crecida.»',
    ],
    resumen:
      'El Pregonero vigila las pasarelas anegadas mientras cuatro compuertas de madera esperan encauzar el agua de vuelta al río.',
    victoria: [
      'Al girar la cuarta compuerta, un crujido hondo recorre los tablones de cedro y el agua estancada se echa a correr en cintas plateadas hacia la boca del río. Los charcos de la calle mayor dejan de hervir bajo la lluvia y se vuelven espejos mansos donde se encienden, uno tras otro, todos los faroles de bronce de la ribera.',
      'El Pregonero se sacude las gotas del ala del sombrero y respira el olor a barro recién lavado. «Tantas tardes oyendo golpear los techos enseñan un oficio sencillo: basta recordar dónde quedaron las compuertas para que el río vuelva a recoger su propia agua.»',
    ],
    revisita: [
      '«Desde que abriste los cuatro diques, el aguacero suena más delgado, como si por fin estuviera pidiendo permiso para escampar.»',
      '«Mira los faroles de bronce junto al puente: llevan cuatro temporadas de lluvia esperando arder con esa calma.»',
      '«A las barcas amarradas ya les sobra agua limpia para flotar sin golpear los postes de la orilla.»',
    ],
  },
  {
    id: 'cap6_pergaminos',
    lugar: 'Mesa de los Pergaminos',
    personaje: 'La Archivista',
    personajeId: 'archivista',
    titulo: 'La cifra de los pergaminos',
    arte: 'cap6_lectura_manuscrito',
    estampa: 'Tinta que resiste al agua',
    intro:
      '«Cada época dejó una marca distinta en el margen de estos folios: el agua, el hielo, los nombres, el oro y el tren. Gira los tres aros de latón hasta que los símbolos del río lean una sola historia.»',
    susurros: [
      '«El aro exterior guarda los oficios antiguos; busca el trazo que responde al pulso del pozo y del hielo.»',
      '«Cuando dos aros coinciden en tinta dorada, el pergamino deja de oler a humedad y huele a cedro seco.»',
      '«Ya se distinguen las cinco épocas anteriores en la curva de bronce. Ajusta el último anillo para revelar la lectura.»',
    ],
    resumen:
      'La Archivista protege bajo un farol de cobre tres anillos concéntricos que enlazan los signos de las cinco épocas anteriores.',
    victoria: [
      'Cuando el tercer aro encaja con un chasquido seco de relojería, la tinta sepia de los pergaminos se aviva con un resplandor tibio de lámpara de aceite. Sobre la mesa se alzan hojas sueltas que no se mojan bajo la garúa, dejando leer en sus márgenes el agua del pozo, el frío de la caravana, los letreros del insomnio, los peces de oro y el paso del tren amarillo.',
      'La Archivista seca el borde del atril con la manga de lino y te mira con una serenidad antigua. «Nada de lo que vivió esta aldea se perdió con la lluvia. Solo hacía falta juntar en una misma página las claves que cada generación escribió por separado.»',
    ],
    revisita: [
      '«Las hojas siguen flotando tibias sobre la mesa; ni una sola gota del aguacero se atreve a correr la tinta.»',
      '«Quien lee con paciencia descubre que el primer pozo y el último diluvio fueron trazados con la misma mano.»',
      '«El Santuario al fondo de la plaza ya percibió el pulso de estos anillos. Entra cuando estés listo.»',
    ],
  },
  {
    id: 'cap6_viento',
    lugar: 'Veleta del Viento Final',
    personaje: 'El Pregonero',
    personajeId: 'pregonero',
    titulo: 'La rosa del viento final',
    arte: 'cap6_viento_final',
    estampa: 'Ráfaga de oro y ceniza',
    intro:
      '«Cuando escampa un diluvio tan largo, el viento llega de golpe y amenaza con llevarse los papeles sin leer. Guíalo con suavidad para posar los cuatro folios sobre el atril sin rasgar un solo borde.»',
    susurros: [
      '«No pelees contra el remolino: acompaña su giro hasta que la hoja baje despacio hacia la madera.»',
      '«El primer folio ya descansa firme bajo la pesa de latón. Busca los que todavía bailan entre las nubes.»',
      '«Las nubes grises se están abriendo hacia el poniente; sostén el rumbo para recoger el último pliego.»',
    ],
    resumen:
      'En el costado oeste de la plaza, una veleta de bronce gira sin pausa mientras cuatro pliegos manuscritos revolotean en la ráfaga.',
    victoria: [
      'Al posarse el cuarto folio sobre el atril de madera, la ráfaga deja de azotar los tejados y se convierte en una espiral dorada que asciende por encima de la veleta. Como si una mano tibia corriera una cortina pesada, el cielo de pizarra se parte en dos y derrama sobre los charcos de Macondo un resplandor tardío de naranja, cobre y agua limpia.',
      'El Pregonero alza la cara hacia el boquete de claridad que se ensancha sobre los almendros. «Esta brisa despeja el cielo a tiempo para que termines la última página bajo la luz del atardecer.»',
    ],
    revisita: [
      '«Siente la brisa ahora: ya huele a tierra oreada, a cedro recién lavado y a naranjo en flor.»',
      '«La veleta de bronce dejó de chirriar; apunta serena hacia donde el sol se abre paso entre las nubes.»',
      '«Los cuatro folios siguen quietos bajo la pesa, como si el viento hubiera aprendido a pasar de puntillas.»',
    ],
  },
]

for (const prueba of CAP6_PRUEBAS) {
  Object.defineProperty(CAP6_PRUEBAS, prueba.id, {
    value: prueba,
    enumerable: false,
  })
}

export const CAP6_ENCANTO = {
  id: 'cap6_encanto',
  lugar: 'Santuario de los Manuscritos',
  personaje: 'La Archivista',
  personajeId: 'archivista',
  titulo: 'El Cuarto de los Pergaminos',
  arte: 'cap6_cuarto_pergaminos',
  estampa: 'El Sello de los Pergaminos',
  sello: 'Sello de los Pergaminos',
  resumen:
    'Una cámara circular de piedra y cedro donde el tiempo no oxida el papel y tres atriles de bronce aguardan cerrar la lectura.',
  lore: [
    'Al trasponer el umbral del Santuario al norte de la plaza, el estruendo del aguacero se apaga de golpe. Adentro se abre una sala circular de piedra ribereña y costillas de cedro donde el aire huele a cera virgen, tinta ferrogálica y polvo quieto de muchas décadas.',
    'En el suelo de laja oscura brilla un mandala de latón que enlaza el sol caribeño con los seis meandros del río. En el centro flota un reloj de arena dorado junto al manuscrito mayor, rodeado por tres atriles de bronce —el del Origen, el de los Prodigios y el del Retorno— que esperan quedar orientados a la vez.',
  ],
  intro:
    '«Has entrado al Cuarto de los Pergaminos, donde ningún diluvio moja la tinta. Camina entre los tres atriles de bronce y pulsa E para girar cada lectura hacia el centro hasta despertar la espiral final.»',
  atrilNames: ['Atril del Origen', 'Atril de los Prodigios', 'Atril del Retorno'],
  atriles: [
    {
      id: 'origen',
      nombre: 'Atril del Origen',
      descripcion: 'Guarda el eco del pozo de piedra, las veinte casas de barro y el primer camino del agua.',
      alineado: 'El Atril del Origen enlaza su haz turquesa con el manuscrito central.',
    },
    {
      id: 'prodigios',
      nombre: 'Atril de los Prodigios',
      descripcion: 'Reúne el hielo, los imanes, los letreros del insomnio, los peces de oro y el tren amarillo.',
      alineado: 'El Atril de los Prodigios enciende su línea de latón dorado hacia el reloj de arena.',
    },
    {
      id: 'retorno',
      nombre: 'Atril del Retorno',
      descripcion: 'Recoge el largo aguacero, el desagüe de los diques y la voz serena del viento final.',
      alineado: 'El Atril del Retorno completa el triángulo y despierta la espiral de las seis épocas.',
    },
  ],
  pistas: [
    'Acércate a uno de los tres atriles de bronce y pulsa E para girar su lector cuarenta y cinco grados.',
    'Observa cómo la cinta de luz de cada atril busca el reloj de arena dorado en el centro del mandala.',
    'Cuando el Atril del Origen, el Atril de los Prodigios y el Atril del Retorno apunten juntos al manuscrito central, se abrirá la espiral de las seis épocas.',
  ],
  hints: [
    'Acércate a un atril de bronce y pulsa E para orientar su lectura hacia el centro de la sala.',
    'Cada pulsación gira el atril cuarenta y cinco grados sobre el mandala de piedra y latón.',
    'Alinea los tres atriles a la vez para recibir el Sello de los Pergaminos.',
  ],
  victoria: [
    'Al quedar alineado el tercer atril, las cintas de luz convergen sobre el reloj de arena y desatan una espiral dorada que asciende hasta el óculo de la bóveda. Los pergaminos que orbitaban en silencio se abren todos al mismo tiempo, y sus renglones muestran con nitidez el curso completo de Macondo desde el primer brocal hasta la última gota de lluvia.',
    'La Archivista cierra el broche de bronce sobre el Sello de los Pergaminos y lo deposita en tus manos. «Ahora el manuscrito está completo. Sal a la plaza y acércate al Monolito del Círculo del Agua: las seis épocas aguardan cerrar su ronda.»',
  ],
  revisita: [
    'La espiral dorada gira serena bajo el óculo de cedro y piedra mientras los pergaminos murmuran las seis épocas.',
    '«El Sello de los Pergaminos ya reposa contigo. Afuera, el Monolito del Círculo del Agua espera en la plaza.»',
  ],
}

export const CAP6_FINAL = {
  id: 'cap6_final',
  titulo: 'El círculo completo del agua',
  subtitulo: 'Gran Epílogo de la Saga · Las seis épocas de Macondo',
  epigrafe:
    '«Todo lo que el agua trajo, el viento lo nombra y la memoria lo vuelve a poner en pie.»',
  arte: 'cap6_final_circulo',
  antes:
    'El Monolito del Círculo del Agua aguarda al norte del pozo bajo la lluvia plateada. Resuelve los tres oficios del diluvio y obtén el Sello de los Pergaminos en el Santuario para despertar sus seis aros.',
  listo:
    'Los diques corren limpios, los pergaminos brillan, las nubes se abren y el Sello de los Pergaminos vibra en tus manos. Acércate al Monolito del Círculo del Agua para contemplar el Gran Epílogo de la Saga.',
  epocasResumen: [
    { era: 'Época I', titulo: 'La aldea del agua', eco: 'Las veinte casas, el pozo y el patio de las mareas.' },
    { era: 'Época II', titulo: 'La caravana del hielo y el imán', eco: 'El frío turquesa, el hierro despierto y el astrolabio.' },
    { era: 'Época III', titulo: 'La vigilia de los nombres', eco: 'Los letreros colgantes, la botica y el archivo de velas.' },
    { era: 'Época IV', titulo: 'El tiempo detenido y los talleres', eco: 'Los peces de oro, el reloj quieto y la platería secreta.' },
    { era: 'Época V', titulo: 'El tren amarillo y el salitre', eco: 'El andén de madera, el cinematógrafo y las flores doradas.' },
    { era: 'Época VI', titulo: 'El diluvio y los pergaminos', eco: 'Los diques abiertos, el cuarto intacto y el claro de oro.' },
  ],
  parrafos: [
    'Al posar el Sello de los Pergaminos sobre la piedra tallada del Monolito, un halo dorado de seis anillos se eleva despacio sobre la plaza de Macondo. En cada giro relucen las marcas de todo lo recorrido: el rumor del primer pozo y las begonias de la orilla, el tintineo del hielo bajo la lona, los letreros que vencieron al insomnio, los peces de oro fundidos en el taller silencioso, las flores amarillas junto al andén del tren y los folios salvados del diluvio.',
    'El aguacero interminable se disuelve en una llovizna tibia que huele a cedro mojado y a río en calma. Por encima de los techos recién lavados, la brisa dorada abre un poniente limpio donde las nubes de pizarra se retiran hacia la ciénaga. Los vecinos salen de debajo de los aleros sin prisa; El Pregonero guarda su linterna de tormenta y La Archivista apoya la mano sobre el brocal del viejo pozo, comprobando que el agua vuelve a devolver cada voz por su nombre.',
    'Las tejas de barro humean al sol bajo, los aleros gotean sus últimas gotas claras y las piedras blancas vuelven a brillar en el fondo del cauce. Lo que comenzó como una aldea ribereña queda reunido en una crónica entera que puede caminarse otra vez desde cualquier orilla: basta abrir el cuaderno, elegir una época y dejar que el agua vuelva a contar la historia.',
  ],
}

export const CAP6_ESTAMPAS = [
  {
    tipo: 'prueba',
    id: 'cap6_diques',
    arte: 'cap6_diluvio_aldea',
    titulo: 'Pasarela de los Diques',
    subtitulo: 'Aguas de vuelta al río',
    descripcion: 'Cuatro compuertas de cedro encauzan el agua del diluvio y encienden los faroles de bronce.',
  },
  {
    tipo: 'prueba',
    id: 'cap6_pergaminos',
    arte: 'cap6_lectura_manuscrito',
    titulo: 'Mesa de los Pergaminos',
    subtitulo: 'Tinta que resiste al agua',
    descripcion: 'Tres anillos de latón reúnen las claves de las cinco épocas anteriores en una sola lectura.',
  },
  {
    tipo: 'prueba',
    id: 'cap6_viento',
    arte: 'cap6_viento_final',
    titulo: 'Veleta del Viento Final',
    subtitulo: 'Ráfaga de oro y ceniza',
    descripcion: 'Una espiral dorada recoge cuatro pliegos al vuelo y abre las nubes del aguacero.',
  },
  {
    tipo: 'encanto',
    id: 'cap6_encanto',
    arte: 'cap6_cuarto_pergaminos',
    titulo: 'El Cuarto de los Pergaminos',
    subtitulo: 'El Sello de los Pergaminos',
    descripcion: 'Tres atriles de bronce alineados desatan la espiral luminosa de las seis épocas.',
  },
  {
    tipo: 'final',
    id: 'cap6_final',
    arte: 'cap6_final_circulo',
    titulo: 'Monolito del Círculo del Agua',
    subtitulo: 'El círculo completo del agua',
    descripcion: 'El cielo escampa sobre Macondo y el monolito corona la crónica de las seis épocas.',
  },
]

export const CAP6_REPARTO = [
  {
    id: 'archivista',
    nombre: 'La Archivista',
    nombreCorto: 'Archivista',
    lugar: 'Mesa de los Pergaminos y El Cuarto de los Pergaminos',
    oficio: 'Guardiana de los pergaminos y cronista de las seis épocas',
    epigrafe: 'Custodia los folios que ningún aguacero pudo borrar y lee el hilo secreto que une cada época.',
    semblanza:
      'Mujer de porte sereno, capa impermeable encapuchada en azul petróleo-índigo con ribete dorado en el cuello y anteojos de montura plateada. Pasa los días del diluvio secando pergaminos al calor de un farol y ordenando las claves que sobrevivieron a tantos aguaceros.',
    frases: [
      '«La humedad borra los muros de cal, pero nunca deshace una frase escrita con verdad.»',
      '«Dentro del Santuario el tiempo se sienta a escuchar; gira los tres atriles sin apuro.»',
      '«Si miras el mandala del suelo, verás que el primer pozo y este diluvio son el mismo río.»',
    ],
  },
  {
    id: 'pregonero',
    nombre: 'El Pregonero',
    nombreCorto: 'Pregonero',
    lugar: 'Pasarela de los Diques y Veleta del Viento Final',
    oficio: 'Último vigía del viento y guardián de las compuertas',
    epigrafe: 'Mide la altura del agua con una vara de cedro y anuncia cuándo el viento cambia de rumbo.',
    semblanza:
      'Vigía ribereño de hombros anchos, poncho encerado de tormenta, sombrero costeño de ala amplia y corneta con hebillas de bronce. Recorre las pasarelas de madera escuchando crujir las compuertas y anunciando a los vecinos cuándo empieza a escampar.',
    frases: [
      '«Después de tanto diluvio todavía sé distinguir el aguacero de madrugada del chubasco de mediodía.»',
      '«Abre los diques de la calle mayor y verás cómo hasta los faroles vuelven a respirar.»',
      '«Cuando gira la veleta hacia el poniente, el cielo empieza a abrir su ventana de claridad.»',
    ],
  },
]

for (const persona of CAP6_REPARTO) {
  Object.defineProperty(CAP6_REPARTO, persona.id, {
    value: persona,
    enumerable: false,
  })
}

export const CAP6_VECINOS = {
  saludos: [
    '«Llevamos tanto tiempo caminando sobre tablas de cedro que ya se nos olvidó cómo sonaba el polvo seco.»',
    '«El Pregonero dice que hoy cambia el viento; por si acaso, tengo las ventanas amarradas con cabuya.»',
    '«Desde la esquina se ve brillar la mesa de La Archivista como una brasa chiquita en medio del aguacero.»',
    '«Las barcas de refugio duermen junto al puente desde el segundo año de lluvia, listas por si sube la ciénaga.»',
    '«A veces, cuando amaina el chubasco, en el monolito de la plaza se alcanzan a oír las voces de las épocas pasadas.»',
    '«Dicen que detrás del Santuario del norte hay un cuarto donde no entra ni una gota de agua ni una mota de óxido.»',
    '«Si llamas el pulso con Espacio, las chispas doradas cruzan la lluvia para señalarte el camino.»',
    '«Mira los charcos de la calle mayor: cuando prenden los faroles de bronce, parecen caminos de oro hundidos.»',
    '«Mi abuela guardaba un pez de oro y un letrero viejo en una lata; hoy amanecieron tibios, como anunciando escampada.»',
    '«Quien logre alinear los tres atriles del Cuarto de los Pergaminos verá abrirse el cielo entero sobre Macondo.»',
    '«Al caer la lluvia sobre el zinc uno aprende a contar el tiempo por goteras y no por calendarios.»',
    '«Qué ganas de ver salir el sol de tarde sobre los almendros y oír otra vez el río sin crecida.»',
  ],
  pulso: [
    'Una chispa dorada atraviesa la cortina plateada de lluvia y señala el próximo oficio del diluvio.',
    'Los faroles de tormenta responden en cadena sobre los charcos de la calle mayor.',
    'Un soplo tibio levanta hojas de pergamino y muestra el rumbo hacia el Santuario del norte.',
    'Seis destellos tenues rodean el monolito indicando lo que falta para cerrar la crónica.',
  ],
  monolito: {
    antes:
      '<p>El Monolito del Círculo del Agua reposa cubierto de llovizna al norte del pozo. Aún faltan oficios del diluvio o el Sello de los Pergaminos para despertar sus seis anillos.</p>',
    listo:
      '<p>Los seis anillos del Monolito vibran bajo el claro dorado que rompe las nubes. Pulsa E para contemplar el Gran Epílogo de la Saga.</p>',
  },
}

export function getCap6Prueba(id) {
  return CAP6_PRUEBAS.find((p) => p.id === id) || null
}

export function saludoCap6Vecino(i = 0) {
  const list = CAP6_VECINOS.saludos
  return list[Math.abs(i) % list.length]
}

export function revisitaCap6Prueba(id, n = 0) {
  const entry = getCap6Prueba(id)
  if (!entry) return ''
  const pool = entry.revisita?.length ? entry.revisita : [entry.resumen]
  return pool[Math.abs(n) % pool.length]
}

export function fraseCap6Pulso(n = 0) {
  const list = CAP6_VECINOS.pulso
  return list[Math.abs(n) % list.length]
}
