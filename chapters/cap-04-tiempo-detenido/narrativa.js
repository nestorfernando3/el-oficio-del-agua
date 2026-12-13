// Prosa literaria original, reparto, estampas y voces de taller para
// Macondo · El oficio del agua — Época IV: El tiempo detenido y los talleres.
// Licencia del código: GPL-3.0 · Contenido literario original: CC BY-SA 4.0.

export const CAP4_META = {
  slug: 'cap-04-tiempo-detenido',
  era: 'Época IV',
  title: 'El tiempo detenido y los talleres',
  subtitle: 'Época IV · El tiempo detenido y los talleres',
  subtituloCorto: 'La casa ampliada, la platería secreta y el reloj parado',
  mapaArte: 'cap4_mapa_talleres',
  musica: 'musica_talleres',
  introBanner:
    'Una tarde de ámbar y polvo quieto pesa sobre el barrio de los talleres. El reloj de la plaza detuvo su péndulo en un martes repetido, las cartas se apilan sin fecha en el corredor y en el patio interior arde todavía un crisol que convierte el metal en peces diminutos.',
  introCorta:
    'Recorre el barrio de los talleres, despierta el oficio del oro, el correo detenido y el reloj de la plaza, y entra en la Platería Secreta del Patio.',
  objetivos: {
    resumen: 'Reúne los tres oficios del barrio detenido y el Sello de la Filigrana.',
    cap4_peces: 'Forja los cuatro peces de oro en el Taller de la Platería',
    cap4_cartas: 'Sella las cuatro cartas sin fecha en el Corredor de las Cartas',
    cap4_reloj: 'Engrana los tres aros de latón en la Torre del Reloj Detenido',
    cap4_encanto: 'Alinea los tres pedestales en La Platería Secreta del Patio',
    cap4_cierre: 'Acércate a la Fuente del Patio Quieto para cerrar la Época IV',
    completado: 'Época IV completada · El agua del patio corre de nuevo y la tarde vuelve a avanzar',
  },
  objectiveLabels: [
    { id: 'cap4_peces', label: 'Los peces de filigrana' },
    { id: 'cap4_cartas', label: 'Las cartas sin fecha' },
    { id: 'cap4_reloj', label: 'El reloj de la plaza' },
    { id: 'cap4_encanto', label: 'La Platería Secreta del Patio' },
    { id: 'cap4_cierre', label: 'La Fuente del Patio Quieto' },
  ],
}

export const CAP4_PRUEBAS = [
  {
    id: 'cap4_peces',
    lugar: 'Taller de la Platería',
    personaje: 'El Platero',
    personajeId: 'coronel',
    titulo: 'Los peces de filigrana',
    arte: 'cap4_plateria_peces',
    estampa: 'El oficio del crisol',
    intro:
      '«El fuego demasiado alto devora las escamas; la brasa fría endurece el alambre. Aviva el crisol hasta su punto justo y deja caer el martillo cuando el oro respire.»',
    susurros: [
      '«No apresures el fuelle: el metal avisa con un brillo de miel clara cuándo acepta el golpe.»',
      '«Un golpe limpio vale más que diez golpes de rabia. Escucha el timbre del yunque antes de volver a bajar.»',
      '«Ya brillan las primeras aletas sobre la madera caliente. Faltan pocos peces para completar la tanda.»',
    ],
    resumen:
      'El Platero funde y vuelve a labrar pequeños peces de oro al calor del brasero para no perder el pulso en una tarde que parece interminable.',
    victoria: [
      'Al caer el cuarto martillazo en la franja exacta de lumbre, el último pez de filigrana queda perfilado sobre el yunque con aletas tan finas que tiemblan al paso de la brisa. En la vitrina de cedro, las escamas recién labradas recogen el reflejo del brasero y devuelven al taller un resplandor cálido que disipa el sopor del polvo.',
      'El Platero enfría las tenazas en la vasija de agua y deja escapar un suspiro sereno. «Durante años creí que repetir un oficio servía para olvidar los calendarios; hoy veo que también sirve para guardar intactas las manos hasta que el tiempo vuelva a abrir las puertas.»',
    ],
    revisita: [
      '«La vitrina entera tintinea cuando pasa un viento seco por el callejón, como si los peces recordaran el río.»',
      '«Quien aprende a esperar la temperatura justa del oro ya no le teme a las tardes largas.»',
      '«Mira el rescoldo del crisol: todavía conserva el pulso exacto de tus cuatro golpes.»',
    ],
  },
  {
    id: 'cap4_cartas',
    lugar: 'Corredor de las Cartas',
    personaje: 'Soledad',
    personajeId: 'soledad',
    titulo: 'Las cartas sin fecha',
    arte: 'cap4_cartas_sin_fecha',
    estampa: 'Lacre de tarde inmóvil',
    intro:
      '«El correo se quedó sin días en el calendario, pero cada sobre todavía guarda su seña en el papel. Reconoce el emblema de cada carta y séllala con lacre en su casilla.»',
    susurros: [
      '«Mira la marca de agua y el sello del borde: cada pliego pertenece a un oficio distinto del pueblo.»',
      '«El lacre caliente fija el rumbo del sobre para que la brisa de la galería no lo vuelva a extraviar.»',
      '«Ya reposan varios paquetes atados con bramante. Solo queda dar destino a las últimas cartas.»',
    ],
    resumen:
      'En el corredor de arcos, Soledad ordena sobres amarillentos atados con cordel que aguardan un sello de lacre para encontrar por fin su destinatario.',
    victoria: [
      'Cuando el cuarto sello de lacre carmesí muerde el papel doblado, los cuatro haces de cartas dejan de revolotear sin sentido bajo la galería. Un rumor limpio de papel seco recorre la banca de madera y del fondo del corredor sube un aroma antiguo de cedro, tinta ferrogálica y lluvia guardada.',
      'Soledad acomoda el último fajo sobre su regazo y levanta la vista hacia el patio soleado. «Cada carta sin fecha guardaba en el borde su seña intacta; bastó leerla despacio para que el sobre recordara el camino de su puerta.»',
    ],
    revisita: [
      '«Desde que sellaste los cuatro fajos, hasta los gorriones del alero bajan a posarse en la banca del correo.»',
      '«Hay palabras que viajan treinta años dentro de un sobre cerrado y llegan justo la tarde en que hacían falta.»',
      '«Cuando cruje el papel sobre la banca al caer el sol, las noticias antiguas se acomodan solas por orden de llegada.»',
    ],
  },
  {
    id: 'cap4_reloj',
    lugar: 'Torre del Reloj Detenido',
    personaje: 'El Platero',
    personajeId: 'coronel',
    titulo: 'El reloj de la plaza',
    arte: 'cap4_reloj_detenido',
    estampa: 'El pulso del péndulo',
    intro:
      '«El muelle principal quedó tenso el día en que el pueblo dejó de contar los martes. Alinea los tres aros de bronce sin forzar la cuerda hasta que el péndulo vuelva a caer.»',
    susurros: [
      '«Cada rueda dentada arrastra a su vecina un octavo de vuelta; busca el compás donde coinciden las tres muescas.»',
      '«Si escuchas un crujido seco en la caja, detente un instante: la paciencia engrana mejor que la fuerza.»',
      '«Dos aros ya muerden en el mismo diente dorado. Ajusta el último para soltar el peso del péndulo.»',
    ],
    resumen:
      'Bajo el sol sepia de la plazoleta, el gran reloj de bronce conserva sus agujas inmóviles y sus engranajes trabados en una hora suspensa.',
    victoria: [
      'Al encajar la tercera muesca de latón, un chasquido grave retumba dentro de la torre de cal y piedra. El péndulo se desprende de su inmovilidad con un vaivén pausado, las agujas vencen la herrumbre de la siesta y el primer compás del mecanismo devuelve al aire la medida real de la tarde.',
      'El Platero escucha el golpe doble del bronce y asiente apenas con la barbilla. «Bastó limpiar el diente gastado de la rueda mayor para que la tarde dejara de repetirse y volviera a correr hacia la noche.»',
    ],
    revisita: [
      '«Ahora se oye el compás de la torre desde todos los patios del barrio, sereno como un paso conocido.»',
      '«La gente de la esquina volvió a abrir las celosías cuando escuchó moverse el péndulo.»',
      '«Con el péndulo en marcha, la sombra de los arcos vuelve a alargarse poco a poco sobre las baldosas del patio.»',
    ],
  },
]

for (const prueba of CAP4_PRUEBAS) {
  Object.defineProperty(CAP4_PRUEBAS, prueba.id, {
    value: prueba,
    enumerable: false,
  })
}

export const CAP4_ENCANTO = {
  id: 'cap4_encanto',
  lugar: 'Patio de la Platería Secreta',
  personaje: 'El Platero',
  personajeId: 'coronel',
  titulo: 'La Platería Secreta del Patio',
  arte: 'cap4_taller_secreto',
  estampa: 'El Aro de los Diecisiete Peces',
  sello: 'Sello de la Filigrana',
  resumen:
    'Un recinto de adobe y carbón alumbrado por velas donde diecisiete peces de oro giran suspendidos sobre un crisol encendido.',
  lore: [
    'Tras el arco en sombra del patio occidental se abre una estancia íntima de muros de adobe rojo, vigas de cedro oscuro y hornacinas cubiertas de cera tibia. Sobre las baldosas de barro cocido y latón incrustado reposan moldes, pinzas de orfebre y un hogar circular de piedra negra.',
    'En el centro arde sin humo el Crisol Mayor, y sobre su boca flotan en ronda silenciosa diecisiete peces diminutos de oro labrado. Tres pedestales de oficio rodean la fragua —el Crisol del Oro, el Fuelle del Viento y el Yunque de la Filigrana— esperando que sus haces se encuentren en el corazón de la llama.',
  ],
  intro:
    '«Has entrado en la platería interior. Camina entre los tres pedestales de oficio y pulsa E para orientar sus haces hacia el crisol hasta despertar el aro de los diecisiete peces.»',
  pedestalNames: ['Crisol del Oro', 'Fuelle del Viento', 'Yunque de la Filigrana'],
  pedestales: [
    {
      id: 'crisol',
      nombre: 'Crisol del Oro',
      descripcion: 'Guarda la lumbre pareja que funde el metal sin quemar su memoria.',
      alineado: 'El Crisol del Oro derrama un hilo de luz miel directamente sobre la fragua central.',
    },
    {
      id: 'fuelle',
      nombre: 'Fuelle del Viento',
      descripcion: 'Sostiene el aliento acompasado que aviva las brasas en los patios callados.',
      alineado: 'El Fuelle del Viento encauza su haz cobrizo hacia el corazón encendido del taller.',
    },
    {
      id: 'yunque',
      nombre: 'Yunque de la Filigrana',
      descripcion: 'Da forma al último golpe que convierte un hilo dócil en pez de oro vivo.',
      alineado: 'El Yunque de la Filigrana cierra el triángulo dorado sobre el crisol.',
    },
  ],
  pistas: [
    'Acércate a un pedestal de oficio y pulsa E para girar su torreta cuarenta y cinco grados.',
    'Observa el haz cálido de cada pedestal hasta que apunte directamente al Crisol Mayor en el centro.',
    'Cuando el Crisol del Oro, el Fuelle del Viento y el Yunque de la Filigrana converjan a la vez, despertará el Aro de los Diecisiete Peces.',
  ],
  hints: [
    'Acércate a un pedestal de oficio y pulsa E para girar su torreta cuarenta y cinco grados.',
    'Orienta los haces del Crisol, el Fuelle y el Yunque hacia la llama central.',
    'Al alinear los tres pedestales al mismo tiempo recibirás el Sello de la Filigrana.',
  ],
  victoria: [
    'Cuando los tres haces se cruzan sobre el hogar de piedra negra, los diecisiete peces de oro ascienden en una doble espiral reluciente y llenan la estancia de reflejos de miel y cobre. Un tañido fino de yunque y campana recorre las vigas de cedro, rompiendo el encierro de la tarde inmóvil.',
    'El Platero recoge una sola escama dorada del borde del crisol y la deposita en tu mano como el Sello de la Filigrana. «Con la fragua en compás, el cuarto del fondo vuelve a conversar con los arcos del patio y el agua de la fuente.»',
  ],
  revisita: [
    'Los diecisiete peces de filigrana siguen nadando en silencio sobre la llama serena del crisol.',
    '«El Sello de la Filigrana ya reposa contigo. Afuera, la Fuente del Patio Quieto aguarda para cerrar esta época.»',
  ],
}

export const CAP4_FINAL = {
  id: 'cap4_final',
  titulo: 'Cuando el patio vuelve a correr',
  epigrafe: '«Cuando el péndulo suelta su primer golpe, el agua del brocal vuelve a mover las hojas caídas en el patio.»',
  arte: 'cap4_final_tiempo',
  antes:
    'La Fuente del Patio Quieto guarda su pila de piedra inmóvil en el corazón del barrio. Reúne los tres oficios de los talleres y el Sello de la Filigrana en la Platería Secreta para devolverle el rumor al agua.',
  listo:
    'El pulso del crisol, las cartas selladas, el reloj en marcha y el Sello de la Filigrana responden en tu morral. Acércate a la Fuente del Patio Quieto para contemplar el despertar de la tarde.',
  parrafos: [
    'Al posar el Sello de la Filigrana sobre el brocal octogonal, la lámina quieta de la fuente se estremece con un círculo de luz dorada. Cuatro surtidores de bronce despiertan a la vez y levantan un murmullo fresco que lava el polvo sepia de las baldosas, mientras la luz del atardecer cruza por fin los arcos de la galería y enciende las trinitarias del muro.',
    'Desde el extremo norte de la plazoleta llega el compás regular del reloj recién liberado. El Platero apaga las brasas de su taller sin tristeza, corre el cerrojo de las ventanas que habían permanecido cerradas durante estaciones enteras y sale al corredor donde Soledad ata los últimos sobres con una cinta clara.',
    'La casa ampliada y sus talleres dejan de repetirse en círculo: vuelven a ser lugares abiertos al paso de la calle y a las noticias del río. Cuando cae el primer frescor del anochecer sobre las losas húmedas, se escucha a lo lejos un silbato metálico anunciando que el tiempo de Macondo ha retomado su marcha hacia nuevas orillas.',
  ],
}

export const CAP4_ESTAMPAS = [
  {
    tipo: 'prueba',
    id: 'cap4_peces',
    arte: 'cap4_plateria_peces',
    titulo: 'Taller de la Platería',
    subtitulo: 'El oficio del crisol',
    descripcion: 'Cuatro peces de filigrana forjados sobre el yunque en el punto exacto de la brasa.',
  },
  {
    tipo: 'prueba',
    id: 'cap4_cartas',
    arte: 'cap4_cartas_sin_fecha',
    titulo: 'Corredor de las Cartas',
    subtitulo: 'Lacre de tarde inmóvil',
    descripcion: 'Sobres sin fecha reconocidos por sus señas y sellados con lacre rojo bajo los arcos.',
  },
  {
    tipo: 'prueba',
    id: 'cap4_reloj',
    arte: 'cap4_reloj_detenido',
    titulo: 'Torre del Reloj Detenido',
    subtitulo: 'El pulso del péndulo',
    descripcion: 'Tres aros de latón alineados devuelven el compás al gran péndulo de la plaza.',
  },
  {
    tipo: 'encanto',
    id: 'cap4_encanto',
    arte: 'cap4_taller_secreto',
    titulo: 'La Platería Secreta del Patio',
    subtitulo: 'El Aro de los Diecisiete Peces',
    descripcion: 'Diecisiete peces diminutos de oro despiertan en espiral sobre el crisol encendido.',
  },
  {
    tipo: 'final',
    id: 'cap4_final',
    arte: 'cap4_final_tiempo',
    titulo: 'Fuente del Patio Quieto',
    subtitulo: 'Cuando el patio vuelve a correr',
    descripcion: 'El agua regresa a los surtidores de bronce y la tarde sepia vuelve a caminar por el barrio.',
  },
]

export const CAP4_REPARTO = [
  {
    id: 'coronel',
    nombre: 'El Platero silencioso',
    nombreCorto: 'El Platero',
    lugar: 'Taller de la Platería y Patio Secreto',
    oficio: 'Orfebre de filigrana y custodio del crisol',
    epigrafe: 'Prefiere el timbre limpio del yunque a las promesas largas y mide la tarde por el temple del oro.',
    semblanza:
      'Hombre austero de bigote plateado, casaca de dril crudo, delantal de cuero gastado por el fuego y pulso firme. Tras regresar de contiendas que ya nadie recuerda con exactitud, se encerró en el taller del patio a fundir peces diminutos hasta encontrar una calma que no dependa del ruido.',
    frases: [
      '«Cuando todo afuera parece repetirse, el yunque enseña a distinguir un golpe bueno de un golpe vano.»',
      '«Detrás del arco occidental guardo mi fragua verdadera; entra despacio y escucha cómo respiran los tres oficios.»',
      '«El oro guarda la memoria exacta de cada llama y se deja volver a fundir con la misma docilidad.»',
    ],
  },
  {
    id: 'soledad',
    nombre: 'Soledad del corredor',
    nombreCorto: 'Soledad',
    lugar: 'Corredor de las Cartas',
    oficio: 'Tejedora del patio ampliado y guardiana del correo',
    epigrafe: 'Custodia en la galería de sombra las cartas sin fecha y los hilos que unen la casa con la plaza.',
    semblanza:
      'Mujer serena de vestido ocre bordado a mano, peineta de carey y mantilla liviana contra el polvo de la tarde. Pasa las horas en el corredor de arcos clasificando sobres antiguos y tejiendo encajes pacientes mientras aguarda que el patio recobre el rumor de su fuente.',
    frases: [
      '«Aquí en el corredor siempre son las tres y media, pero las cartas siguen guardando mañanas enteras.»',
      '«Si prestas atención al lacre, cada sobre te dice a qué esquina del pueblo quiere volver.»',
      '«Una casa crece cuando se le añaden cuartos, pero solo revive cuando vuelve a correr el agua en el patio.»',
    ],
  },
]

for (const persona of CAP4_REPARTO) {
  Object.defineProperty(CAP4_REPARTO, persona.id, {
    value: persona,
    enumerable: false,
  })
}

export const CAP4_VECINOS = {
  saludos: [
    '«Desde el martes pasado el reloj de la plaza marca la misma sombra sobre las baldosas.»',
    '«Dicen que en el taller del fondo el Platero funde los mismos peces de oro cada mañana y cada tarde.»',
    '«En el corredor de Soledad hay cartas tan viejas que el polvo ya les dibujó bordes de pergamino.»',
    '«Ayer intentamos tirar de la palanca de la imprenta, pero hasta la tinta esperaba a que volviera a moverse el péndulo.»',
    '«En la fuente del centro el agua sigue a ras de piedra, tan quieta que parece un espejo de estaño.»',
    '«El olor a carbón dulce y cera caliente sale siempre por el arco oeste cuando cae esta luz de miel.»',
    '«Nadie tiene prisa en el barrio de los talleres; aquí el sol parece clavado encima de los tejados.»',
    '«Cuando suenan tres golpes seguidos en el yunque, las palomas del campanario levantan vuelo al mismo tiempo.»',
    '«Soledad conoce de memoria la letra de medio pueblo, incluso cuando los sobres pierden la fecha.»',
    '«Si te desorientas entre las galerías de arcos, llama el pulso con Espacio: el polvo dorado te mostrará el taller que aguarda.»',
    '«Se oye un crujido suave en la torre del reloj cada vez que alguien completa un oficio en el barrio.»',
    '«Cuando la fuente vuelva a cantar, hasta los patios cerrados abrirán sus postigos de cedro.»',
  ],
  pulso: [
    'Un temblor de polvo dorado recorre los arcos del corredor y señala el taller que aún espera.',
    'El eco de un yunque lejano atraviesa la tarde sepia y despierta el brillo de los oficios pendientes.',
    'Las motas de ámbar giran alrededor de la fuente quieta marcando el rumbo de tu próximo paso.',
    'Un susurro de papel sellado y latón templado cruza la plazoleta guiando tus pasos.',
  ],
  fuente: {
    antes:
      '<p>La Fuente del Patio Quieto conserva inmóvil su espejo de piedra bajo la tarde sepia. Reúne los tres oficios de los talleres y el Sello de la Filigrana en la Platería Secreta para devolver el pulso al agua.</p>',
    listo:
      '<p>Los surtidores de bronce vibran con la memoria del oro, el lacre, el péndulo y el Sello de la Filigrana. Pulsa E para contemplar el cierre de la Época IV.</p>',
  },
}

export function getCap4Prueba(id) {
  return CAP4_PRUEBAS.find((p) => p.id === id) || null
}

export function saludoCap4Vecino(i = 0) {
  const list = CAP4_VECINOS.saludos
  return list[Math.abs(i) % list.length]
}

export function revisitaCap4Prueba(id, n = 0) {
  const entry = getCap4Prueba(id)
  if (!entry) return ''
  const pool = entry.revisita?.length ? entry.revisita : [entry.resumen]
  return pool[Math.abs(n) % pool.length]
}

export function fraseCap4Pulso(n = 0) {
  const list = CAP4_VECINOS.pulso
  return list[Math.abs(n) % list.length]
}
