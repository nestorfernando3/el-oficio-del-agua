// Macondo · El oficio del agua v2.0.0
// Álbum de Estampas (50 láminas + postal PNG), Modo Postal (P),
// Cortina Poética de Épocas (1.2 s) y Continuidad de la Crónica.
// Módulo ESM sin dependencias externas.

const STYLE_ID = 'macondo-v2-style'

export const EPOCH_SEQUENCE = [
  {
    eraKey: 'cap-01',
    slug: 'cap-01-aldea-del-agua',
    era: 'Época I',
    title: 'La aldea del agua',
    subtitle: 'Las veinte casas y las voces del pozo',
    epigraph: 'Donde el río de piedras blancas guarda el eco de todos los nombres.',
  },
  {
    eraKey: 'cap-02',
    slug: 'cap-02-caravana-del-hielo',
    era: 'Época II',
    title: 'La caravana del hielo y el imán',
    subtitle: 'Feria de viajeros, taller alquímico y astrolabio',
    epigraph: 'Faroles de marzo, metales despiertos y un bloque de frío bajo la lona.',
  },
  {
    eraKey: 'cap-03',
    slug: 'cap-03-vigilia-de-los-nombres',
    era: 'Época III',
    title: 'La vigilia de los nombres',
    subtitle: 'La peste del insomnio y los letreros colgantes',
    epigraph: 'Tinta de nogal y faroles encendidos contra la bruma del olvido.',
  },
  {
    eraKey: 'cap-04',
    slug: 'cap-04-tiempo-detenido',
    era: 'Época IV',
    title: 'El tiempo detenido y los talleres',
    subtitle: 'La casa ampliada, la platería secreta y el reloj parado',
    epigraph: 'Peces de filigrana, cartas sin calendario y un péndulo suspendido en ámbar.',
  },
  {
    eraKey: 'cap-05',
    slug: 'cap-05-tren-amarillo',
    era: 'Época V',
    title: 'El tren amarillo y el salitre',
    subtitle: 'Estación periférica, flores amarillas y cinematógrafo',
    epigraph: 'Un silbato de bronce al mediodía entre pétalos dorados y sombras de cine.',
  },
  {
    eraKey: 'cap-06',
    slug: 'cap-06-diluvio-y-pergaminos',
    era: 'Época VI',
    title: 'El diluvio y los pergaminos',
    subtitle: 'Cuatro años de lluvia, el viento final y el manuscrito',
    epigraph: 'El agua devuelve cada nombre en el cuarto intacto antes de cerrar el círculo.',
  },
]

const ERA_TITLES = Object.fromEntries(EPOCH_SEQUENCE.map((e) => [e.eraKey, e.title]))

export const ALBUM_CATALOG = [
  // ── Época I · La aldea del agua (20 láminas) ─────────────────────────────
  {
    key: 'mapa_macondo',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'Plano de la aldea del agua',
    caption: 'Veinte casas junto al río de piedras blancas, la plaza del pozo y la senda hacia la ciénaga.',
  },
  {
    key: 'sonido_lavanderas',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'Las lavanderas de la orilla',
    caption: 'Elena retuerce el lino sobre las lajas y de los pliegues cae una tormenta de nueve años atrás.',
  },
  {
    key: 'sonido_begonias',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'El patio de las begonias',
    caption: 'Inés riega ayer para que las hojas encendidas recojan una gota del día siguiente.',
  },
  {
    key: 'sonido_plateria',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'La platería de Saúl',
    caption: 'Entre virutas de metal tibio, un pez de filigrana abre las agallas al compás del yunque.',
  },
  {
    key: 'sonido_tendedero',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'El tendedero de Tomasa',
    caption: 'Cuatro veletas de bronce llaman la brisa de salitre mientras la calle vecina permanece inmóvil.',
  },
  {
    key: 'sonido_hielo',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'La feria del hielo',
    caption: 'Jacinta guarda un pedazo de enero en caja de cedro: el hielo solo recuerda el agua que fue.',
  },
  {
    key: 'afuera_campanario',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'El campanario sin cuerda',
    caption: 'La torre blanca suelta doce golpes de bronce al mediodía entre mariposas amarillas.',
  },
  {
    key: 'afuera_alfareros',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'Los hornos de los alfareros',
    caption: 'Al poniente, cada tinaja de barro rojo conserva en el fondo la voz de quien bebió en ella.',
  },
  {
    key: 'afuera_embarcadero',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'El embarcadero oriental',
    caption: 'Antes del alba, las canoas regresan solas contra la corriente con el fondo cubierto de semillas.',
  },
  {
    key: 'afuera_mercado',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'Los toldos del mercado',
    caption: 'Bajo rayas encarnadas y marfil se pesan naranjas por docenas y recuerdos por libras.',
  },
  {
    key: 'fin_lluvia',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'La lluvia de los nombres',
    caption: 'Cada gota tibia conoció la puerta exacta donde debía caer para devolver una palabra perdida.',
  },
  {
    key: 'fin_rio',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'El pueblo sin apellidos',
    caption: 'Lo que se lleva la corriente abre sitio para bajar con faroles y estrenar un nombre nuevo.',
  },
  {
    key: 'fin_memoria',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'El archivo de las semillas',
    caption: 'La memoria no se guarda bajo llave: se siembra con barro y agua en las cuatro esquinas.',
  },
  {
    key: 'recuerdo_cafe',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'El olor del café',
    caption: 'Un pocillo humeante sobre la mesa de cedro tibio antes de que el sol cruce el patio.',
  },
  {
    key: 'recuerdo_madre',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'La voz de tu madre',
    caption: 'Un farol encendido en el marco de la puerta y una llamada serena desde el corredor.',
  },
  {
    key: 'recuerdo_zinc',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'La lluvia en el zinc',
    caption: 'El tamborileo manso del aguacero cuando las tardes del trópico parecían durar un año.',
  },
  {
    key: 'recuerdo_nombre',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'Tu nombre en el agua',
    caption: 'Un trazo dorado abriéndose en círculos sobre la superficie quieta del pozo.',
  },
  {
    key: 'carta_gota',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'Estampa de la gota',
    caption: 'Signo del primer aguacero guardado en las sábanas y en la memoria del pozo.',
  },
  {
    key: 'carta_ola',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'Estampa de la corriente',
    caption: 'El pulso del río que entra a la ciénaga cargando voces y luces flotantes.',
  },
  {
    key: 'carta_luna',
    era: 'cap-01',
    eraLabel: 'Época I',
    title: 'Estampa de la luna alta',
    caption: 'La claridad nocturna que vigila el patio sumergido y despierta las mareas.',
  },

  // ── Época II · La caravana del hielo y el imán (6 láminas) ───────────────
  {
    key: 'cap2_carpa_hielo',
    era: 'cap-02',
    eraLabel: 'Época II',
    title: 'La carpa del hielo',
    caption: 'Bajo la lona de marzo, tres espejos de latón encienden un pedazo de claridad de las cumbres.',
  },
  {
    key: 'cap2_iman_metales',
    era: 'cap-02',
    eraLabel: 'Época II',
    title: 'El carro de los imanes',
    caption: 'Melchor desliza dos lingotes oscuros y las reliquias dormidas despiertan bajo la arena.',
  },
  {
    key: 'cap2_lupa_solar',
    era: 'cap-02',
    eraLabel: 'Época II',
    title: 'La lupa solar y el mapa',
    caption: 'Candelaria gradúa el aro de bronce hasta que un rayo de tarde revela constelaciones ocultas.',
  },
  {
    key: 'cap2_gabinete_alquimista',
    era: 'cap-02',
    eraLabel: 'Época II',
    title: 'El gabinete del astrolabio',
    caption: 'Entre meridianos de latón, redomas y cartas celestes arde el taller secreto de la feria.',
  },
  {
    key: 'cap2_final_caravana',
    era: 'cap-02',
    eraLabel: 'Época II',
    title: 'Despedida de la caravana',
    caption: 'Los faroles del crepúsculo se alejan por la ribera dejando despierto el asombro en la aldea.',
  },
  {
    key: 'cap2_mapa_caravana',
    era: 'cap-02',
    eraLabel: 'Época II',
    title: 'Plano de la explanada norte',
    caption: 'Carta de la feria de viajeros: carpa del hielo, carro de imanes, lupa solar y astrolabio.',
  },

  // ── Época III · La vigilia de los nombres (6 láminas) ────────────────────
  {
    key: 'cap3_letreros_plaza',
    era: 'cap-03',
    eraLabel: 'Época III',
    title: 'Los letreros de la vigilia',
    caption: 'Mateo anuda rótulos de tinta de nogal bajo los faroles para que la bruma no borre las cosas.',
  },
  {
    key: 'cap3_botica_nocturna',
    era: 'cap-03',
    eraLabel: 'Época III',
    title: 'La botica nocturna',
    caption: 'Amparo destila toronjil y rocío lunar en alambiques de vidrio para despejar el sopor del olvido.',
  },
  {
    key: 'cap3_pizarra_memoria',
    era: 'cap-03',
    eraLabel: 'Época III',
    title: 'La pizarra de los nombres',
    caption: 'Un archivo de tiza y papel vivo en medio de la plaza sostiene la memoria durante la vigilia.',
  },
  {
    key: 'cap3_archivo_velas',
    era: 'cap-03',
    eraLabel: 'Época III',
    title: 'La sala de los letreros vivos',
    caption: 'Atriles encendidos entre velas quietas custodian cada palabra antes de que regrese el sueño.',
  },
  {
    key: 'cap3_final_vigilia',
    era: 'cap-03',
    eraLabel: 'Época III',
    title: 'El regreso del primer descanso',
    caption: 'Sobre los tejados plateados cae una cadencia mansa y el caserío vuelve a dormir sin olvidar.',
  },
  {
    key: 'cap3_mapa_vigilia',
    era: 'cap-03',
    eraLabel: 'Época III',
    title: 'Plano del callejón lunar',
    caption: 'Mapa de la vigilia: arco de letreros, botica nocturna, telar de calma y pizarra mayor.',
  },

  // ── Época IV · El tiempo detenido y los talleres (6 láminas) ─────────────
  {
    key: 'cap4_plateria_peces',
    era: 'cap-04',
    eraLabel: 'Época IV',
    title: 'La platería de los peces',
    caption: 'Al calor justo del crisol, el martillo labra aletas de oro fino que tiemblan con la brisa.',
  },
  {
    key: 'cap4_reloj_detenido',
    era: 'cap-04',
    eraLabel: 'Época IV',
    title: 'La torre del reloj detenido',
    caption: 'Tres aros de bronce aguardan el pulso exacto para que el péndulo suelte el martes repetido.',
  },
  {
    key: 'cap4_cartas_sin_fecha',
    era: 'cap-04',
    eraLabel: 'Época IV',
    title: 'El corredor de las cartas',
    caption: 'Soledad sella con lacre carmesí sobres sin calendario hasta devolverles el camino de su puerta.',
  },
  {
    key: 'cap4_taller_secreto',
    era: 'cap-04',
    eraLabel: 'Época IV',
    title: 'La platería secreta del patio',
    caption: 'Entre arcos de sombra y pedestales de cedro resplandece el taller interior del oro y el silencio.',
  },
  {
    key: 'cap4_final_tiempo',
    era: 'cap-04',
    eraLabel: 'Época IV',
    title: 'El pulso recobrado',
    caption: 'La fuente del patio quieto vuelve a correr y la tarde de ámbar reanuda por fin su curso.',
  },
  {
    key: 'cap4_mapa_talleres',
    era: 'cap-04',
    eraLabel: 'Época IV',
    title: 'Plano del barrio de talleres',
    caption: 'Carta del tiempo detenido: platería, torre del reloj, corredor de cartas y patio interior.',
  },

  // ── Época V · El tren amarillo y el salitre (6 láminas) ──────────────────
  {
    key: 'cap5_tren_amarillo',
    era: 'cap-05',
    eraLabel: 'Época V',
    title: 'La llegada del tren amarillo',
    caption: 'A las doce en punto un silbato de bronce rasga la siesta sobre los rieles cubiertos de salitre.',
  },
  {
    key: 'cap5_cinematografo',
    era: 'cap-05',
    eraLabel: 'Época V',
    title: 'La carpa del cinematógrafo',
    caption: 'Al compás parejo de la manivela, una sábana tensada se vuelve ventana de tardes repetidas.',
  },
  {
    key: 'cap5_flores_amarillas',
    era: 'cap-05',
    eraLabel: 'Época V',
    title: 'La lluvia de flores amarillas',
    caption: 'Una nevada tibia de corolas doradas cubre techos, sombreros y durmientes de la estación.',
  },
  {
    key: 'cap5_sala_proyeccion',
    era: 'cap-05',
    eraLabel: 'Época V',
    title: 'La cabina del proyector',
    caption: 'Tres espejos ópticos enlazan haces de luz de feria sobre bobinas tibias de celuloide.',
  },
  {
    key: 'cap5_final_tren',
    era: 'cap-05',
    eraLabel: 'Época V',
    title: 'El andén del mediodía',
    caption: 'Entre vapor de carbón tierno y guirnaldas amarillas, el ferrocarril cambia para siempre el pulso local.',
  },
  {
    key: 'cap5_mapa_estacion',
    era: 'cap-05',
    eraLabel: 'Época V',
    title: 'Plano de la estación oriental',
    caption: 'Carta de la vía férrea: andén de madera, semáforos, quiosco de flores y carpa de cine.',
  },

  // ── Época VI · El diluvio y los pergaminos (6 láminas) ───────────────────
  {
    key: 'cap6_diluvio_aldea',
    era: 'cap-06',
    eraLabel: 'Época VI',
    title: 'La aldea bajo el diluvio',
    caption: 'Cuatro años de lluvia vuelven espejos las calles mientras los diques de cedro devuelven el cauce.',
  },
  {
    key: 'cap6_cuarto_pergaminos',
    era: 'cap-06',
    eraLabel: 'Época VI',
    title: 'El cuarto de los pergaminos',
    caption: 'Un recinto intacto bajo la tormenta guarda en atriles luminosos la crónica entera de las seis épocas.',
  },
  {
    key: 'cap6_viento_final',
    era: 'cap-06',
    eraLabel: 'Época VI',
    title: 'La rosa del viento final',
    caption: 'Al escampar el aguacero, una ráfaga de oro y ceniza levanta los folios sobre la veleta de bronce.',
  },
  {
    key: 'cap6_lectura_manuscrito',
    era: 'cap-06',
    eraLabel: 'Época VI',
    title: 'La cifra del manuscrito',
    caption: 'Tres anillos de latón revelan en una misma página el agua, el hielo, los nombres, el oro y el tren.',
  },
  {
    key: 'cap6_final_circulo',
    era: 'cap-06',
    eraLabel: 'Época VI',
    title: 'El círculo completo del agua',
    caption: 'Un claro dorado se abre sobre la ribera y el primer pozo conversa al fin con el último diluvio.',
  },
  {
    key: 'cap6_mapa_diluvio',
    era: 'cap-06',
    eraLabel: 'Época VI',
    title: 'Plano del diluvio y el refugio',
    caption: 'Carta de la época final: pasarelas, mesa de pergaminos, veleta del viento y monolito del círculo.',
  },
]

export const ALBUM_POSTAL_CSS = `
#panel[data-view='album'] > article {
  width: min(66rem, 95vw);
}
#album {
  min-width: 0;
  max-width: 100%;
}
#album h2 {
  border-bottom: 1px solid var(--rule, #cdb996);
  padding-bottom: 0.85rem;
  margin-bottom: 0.9rem;
}
.album-lead {
  color: var(--clay, #5d4938);
  margin: 0 0 1rem;
  font-size: 1rem;
  max-width: 68ch;
}
.album-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin: 0 0 1.15rem;
  max-width: 100%;
}
#album .album-pill {
  min-width: 44px;
  min-height: 44px;
  padding: 0.5rem 0.85rem;
  font: 600 0.92rem/1.2 var(--ui, 'Source Sans 3', system-ui, sans-serif);
  border-radius: 999px;
  border: 1px solid var(--rule, #cdb996);
  background: #f6e7c6;
  color: var(--ink, #153934);
  white-space: nowrap;
  max-width: 100%;
}
#album .album-pill:is(:hover, :focus-visible) {
  background: #e9d4ab;
  color: var(--ink, #153934);
}
#album .album-pill[aria-pressed='true'] {
  background: var(--ink, #153934);
  color: var(--light, #fff5df);
  border-color: var(--ink, #153934);
}
.album-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(182px, 100%), 1fr));
  gap: 0.8rem;
  width: 100%;
  min-width: 0;
}
#album .album-card {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  text-align: left;
  padding: 0;
  min-width: 44px;
  min-height: 44px;
  width: 100%;
  max-width: 100%;
  overflow: hidden;
  border-radius: 8px;
  border: 1px solid var(--rule, #cdb996);
  background: #fff8e8;
  color: var(--ink, #153934);
  box-shadow: 0 3px 10px rgba(21, 57, 52, 0.08);
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}
#album .album-card:is(:hover, :focus-visible) {
  background: #fffaf0;
  border-color: var(--teal, #115b52);
  box-shadow: 0 8px 20px rgba(21, 57, 52, 0.16);
  transform: translateY(-2px);
}
.album-thumb {
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: #0c2624;
  border-bottom: 1px solid var(--rule, #cdb996);
}
.album-thumb img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.28s ease;
}
#album .album-card:is(:hover, :focus-visible) .album-thumb img {
  transform: scale(1.03);
}
.album-card-meta {
  padding: 0.55rem 0.65rem 0.68rem;
  display: flex;
  flex-direction: column;
  gap: 0.16rem;
  min-width: 0;
}
.album-card-era {
  font: 700 0.7rem/1.25 var(--ui, 'Source Sans 3', system-ui, sans-serif);
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--sienna, #874126);
}
.album-card-title {
  font: 600 0.96rem/1.22 var(--novel, Alegreya, Georgia, serif);
  color: var(--ink, #153934);
  overflow-wrap: anywhere;
  white-space: normal;
}
.album-lightbox {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  max-width: 100%;
  min-width: 0;
}
.album-lb-figure {
  margin: 0;
  width: 100%;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid var(--rule, #cdb996);
  background: #0b2422;
  box-shadow: 0 12px 32px rgba(6, 28, 26, 0.22);
}
.album-lb-img {
  display: block;
  width: 100%;
  max-height: min(45vh, 380px);
  object-fit: contain;
  background: #0b2422;
}
.album-lb-meta {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  min-width: 0;
}
.album-lb-era {
  font: 700 0.78rem/1.3 var(--ui, 'Source Sans 3', system-ui, sans-serif);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--sienna, #874126);
}
.album-lb-title {
  font: 600 clamp(1.35rem, 2.3vw, 1.9rem)/1.12 var(--novel, Alegreya, Georgia, serif);
  color: var(--ink, #153934);
  margin: 0;
}
.album-lb-caption {
  font: italic 400 1.04rem/1.42 var(--novel, Alegreya, Georgia, serif);
  color: var(--clay, #5d4938);
  margin: 0;
  max-width: 66ch;
}
.album-lb-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem;
  margin-top: 0.25rem;
}
.album-lb-actions button {
  min-width: 44px;
  min-height: 44px;
  max-width: 100%;
}
.album-lb-status {
  font: 600 0.92rem/1.3 var(--ui, 'Source Sans 3', system-ui, sans-serif);
  color: var(--teal, #115b52);
}

/* ── Modo Postal (P) ───────────────────────────────────────────────────── */
body.postal-mode #hud {
  display: none !important;
}
body.postal-mode::before {
  opacity: 0.16;
}
#postal-ui {
  position: fixed;
  inset: 0;
  z-index: 7;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  padding: clamp(0.85rem, 2.8vh, 1.85rem) clamp(0.75rem, 3vw, 2rem);
  user-select: none;
}
.postal-frame {
  position: fixed;
  inset: clamp(10px, 2.2vh, 22px);
  pointer-events: none;
  border: 1px solid rgba(255, 211, 116, 0.32);
  border-radius: 4px;
}
.postal-corner {
  position: absolute;
  width: 26px;
  height: 26px;
  border-color: var(--gold, #ffd374);
  border-style: solid;
  border-width: 0;
  opacity: 0.92;
}
.postal-corner.tl { top: -1px; left: -1px; border-top-width: 3px; border-left-width: 3px; border-top-left-radius: 4px; }
.postal-corner.tr { top: -1px; right: -1px; border-top-width: 3px; border-right-width: 3px; border-top-right-radius: 4px; }
.postal-corner.bl { bottom: -1px; left: -1px; border-bottom-width: 3px; border-left-width: 3px; border-bottom-left-radius: 4px; }
.postal-corner.br { bottom: -1px; right: -1px; border-bottom-width: 3px; border-right-width: 3px; border-bottom-right-radius: 4px; }
.postal-badge {
  pointer-events: none;
  padding: 0.4rem 0.95rem;
  border-radius: 999px;
  background: rgba(7, 35, 34, 0.78);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 211, 116, 0.45);
  color: var(--sun, #ffe2a3);
  font: 700 0.78rem/1.3 var(--ui, 'Source Sans 3', system-ui, sans-serif);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  text-align: center;
  max-width: calc(100vw - 2.5rem);
  overflow-wrap: anywhere;
}
.postal-bar {
  pointer-events: auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  padding: 0.55rem 0.8rem;
  border-radius: 10px;
  background: rgba(7, 35, 34, 0.86);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 211, 116, 0.55);
  box-shadow: 0 12px 32px rgba(2, 19, 20, 0.58);
  max-width: calc(100vw - 1.5rem);
}
#postal-ui .postal-bar button {
  min-width: 44px;
  min-height: 44px;
  padding: 0.6rem 1.05rem;
  font-size: 0.96rem;
  max-width: 100%;
}
#postal-ui .postal-bar button:not(.primary) {
  background: rgba(17, 91, 82, 0.55);
  color: var(--light, #fff5df);
  border: 1px solid rgba(255, 211, 116, 0.45);
}
#postal-ui .postal-bar button:not(.primary):is(:hover, :focus-visible) {
  background: var(--teal, #115b52);
}
.postal-status {
  width: 100%;
  text-align: center;
  font: 600 0.86rem/1.3 var(--ui, 'Source Sans 3', system-ui, sans-serif);
  color: var(--gold, #ffd374);
}
.postal-flash {
  position: fixed;
  inset: 0;
  pointer-events: none;
  background: #fff7e2;
  opacity: 0;
  transition: opacity 0.3s ease;
}
.postal-flash.active {
  opacity: 0.62;
  transition: opacity 0.05s ease;
}

/* ── Cortina Poética de Épocas (1.2 s) ─────────────────────────────────── */
#epoch-curtain {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  text-align: center;
  background: radial-gradient(circle at 50% 44%, #0f3f3a 0%, #062120 56%, #031213 100%);
  color: var(--light, #fff5df);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}
#epoch-curtain.visible {
  opacity: 1;
  pointer-events: auto;
}
#epoch-curtain.fading-out {
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
.epoch-curtain-inner {
  max-width: min(36rem, 90vw);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.55rem;
}
.epoch-curtain-rule {
  width: min(14rem, 56vw);
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--gold, #ffd374), transparent);
  opacity: 0.8;
}
.epoch-curtain-era {
  font: 700 0.84rem/1.35 var(--ui, 'Source Sans 3', system-ui, sans-serif);
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--gold, #ffd374);
}
.epoch-curtain-title {
  font: 600 clamp(1.85rem, 4.4vw, 3.1rem)/1.08 var(--novel, Alegreya, Georgia, serif);
  color: var(--light, #fff5df);
  margin: 0;
}
.epoch-curtain-sub {
  font: italic 500 clamp(1rem, 1.8vw, 1.28rem)/1.38 var(--novel, Alegreya, Georgia, serif);
  color: var(--sun, #ffe2a3);
  margin: 0;
}
@media (prefers-reduced-motion: reduce) {
  #album .album-card,
  .album-thumb img,
  .postal-flash,
  #epoch-curtain,
  #epoch-curtain.fading-out {
    transition: none !important;
  }
}
@media (max-width: 520px) {
  #album .album-pill {
    font-size: 0.86rem;
    padding: 0.45rem 0.72rem;
  }
  .album-lb-img {
    max-height: 36vh;
  }
}
`

export function injectAlbumPostalStyles() {
  if (typeof document === 'undefined') return null
  let style = document.getElementById(STYLE_ID)
  if (!style) {
    style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = ALBUM_POSTAL_CSS
    document.head.appendChild(style)
  }
  return style
}

export function getNextEpoch(slug) {
  if (!slug || typeof slug !== 'string') return null
  const idx = EPOCH_SEQUENCE.findIndex((e) => e.slug === slug || e.eraKey === slug)
  if (idx < 0 || idx + 1 >= EPOCH_SEQUENCE.length) return null
  const next = EPOCH_SEQUENCE[idx + 1]
  return {
    slug: next.slug,
    era: next.era,
    title: next.title,
  }
}

function wrapCanvasLines(ctx, text, maxWidth, maxLines = 2) {
  if (!text) return []
  const words = String(text).trim().split(/\s+/)
  const lines = []
  let cur = ''
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w
    if (ctx.measureText(test).width <= maxWidth) {
      cur = test
    } else {
      if (cur) lines.push(cur)
      cur = w
      if (lines.length === maxLines - 1) break
    }
  }
  if (cur && lines.length < maxLines) {
    const restStart = lines.join(' ').split(/\s+/).filter(Boolean).length
    let tail = words.slice(restStart).join(' ')
    if (ctx.measureText(tail).width > maxWidth) {
      while (tail.length > 4 && ctx.measureText(tail + '…').width > maxWidth) {
        tail = tail.slice(0, -1).trimEnd()
      }
      tail += '…'
    }
    lines.push(tail)
  }
  return lines
}

function drawFiligreeCorner(ctx, x, y, sx, sy) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(sx, sy)
  ctx.strokeStyle = '#c5923a'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(0, 24)
  ctx.quadraticCurveTo(0, 0, 24, 0)
  ctx.stroke()
  ctx.strokeStyle = '#115b52'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(6, 18)
  ctx.quadraticCurveTo(6, 6, 18, 6)
  ctx.stroke()
  ctx.fillStyle = '#c5923a'
  ctx.beginPath()
  ctx.moveTo(10, 4)
  ctx.lineTo(14, 8)
  ctx.lineTo(10, 12)
  ctx.lineTo(6, 8)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawMacondoSeal(ctx, cx, cy) {
  ctx.save()
  ctx.translate(cx, cy)

  // Outer dashed/double seal ring
  ctx.strokeStyle = 'rgba(17, 91, 82, 0.62)'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.arc(0, 0, 56, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(197, 146, 58, 0.78)'
  ctx.lineWidth = 1.1
  ctx.setLineDash([4, 3])
  ctx.beginPath()
  ctx.arc(0, 0, 49, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // Minimal stylized butterfly emblem in warm gold
  ctx.save()
  ctx.translate(0, -16)
  ctx.fillStyle = '#c5923a'
  ctx.beginPath()
  ctx.ellipse(-7, -2, 7.5, 5, -0.35, 0, Math.PI * 2)
  ctx.ellipse(7, -2, 7.5, 5, 0.35, 0, Math.PI * 2)
  ctx.ellipse(-5, 5, 5, 3.6, 0.3, 0, Math.PI * 2)
  ctx.ellipse(5, 5, 5, 3.6, -0.3, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#153934'
  ctx.fillRect(-1.1, -6, 2.2, 13)
  ctx.restore()

  ctx.fillStyle = '#153934'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '700 13px Georgia, serif'
  ctx.fillText('MACONDO', 0, 9)

  ctx.fillStyle = '#874126'
  ctx.font = '600 9.5px "Source Sans 3", system-ui, sans-serif'
  ctx.fillText('CRÓNICA POR ÉPOCAS', 0, 24)

  ctx.restore()
}

function sanitizeFilename(name) {
  const base = String(name || 'macondo-postal.png')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  const finalBase = base || 'macondo-postal'
  return finalBase.endsWith('.png') ? finalBase : finalBase + '.png'
}

export function composePostcardPNG({ img, title = 'Macondo', subtitle = '', epigraph = '' } = {}) {
  const W = 1200
  const H = 800
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // 1. Warm Caribbean parchment paper (#fdf3dc base + gentle vignette)
  ctx.fillStyle = '#fdf3dc'
  ctx.fillRect(0, 0, W, H)

  const paperGrad = ctx.createRadialGradient(W * 0.5, H * 0.42, 120, W * 0.5, H * 0.5, W * 0.72)
  paperGrad.addColorStop(0, 'rgba(255, 251, 240, 0.65)')
  paperGrad.addColorStop(0.68, 'rgba(253, 243, 220, 0.0)')
  paperGrad.addColorStop(1, 'rgba(205, 178, 132, 0.34)')
  ctx.fillStyle = paperGrad
  ctx.fillRect(0, 0, W, H)

  // Subtle deterministic paper tooth flecks
  ctx.fillStyle = 'rgba(135, 96, 48, 0.032)'
  for (let i = 0; i < 420; i++) {
    const px = ((i * 7919) % W)
    const py = ((i * 6271) % H)
    const pw = 1 + (i % 3)
    ctx.fillRect(px, py, pw, 1)
  }

  // 2. Subtle double gold/teal filigree border
  ctx.strokeStyle = '#115b52'
  ctx.lineWidth = 2.2
  ctx.strokeRect(20, 20, W - 40, H - 40)

  ctx.strokeStyle = '#c5923a'
  ctx.lineWidth = 1.4
  ctx.strokeRect(29, 29, W - 58, H - 58)

  drawFiligreeCorner(ctx, 29, 29, 1, 1)
  drawFiligreeCorner(ctx, W - 29, 29, -1, 1)
  drawFiligreeCorner(ctx, 29, H - 29, 1, -1)
  drawFiligreeCorner(ctx, W - 29, H - 29, -1, -1)

  // 3. Framed artwork window (cover fit)
  const frameX = 56
  const frameY = 50
  const frameW = W - 112
  const frameH = 556

  ctx.save()
  ctx.fillStyle = '#0a2422'
  ctx.fillRect(frameX, frameY, frameW, frameH)

  ctx.beginPath()
  ctx.rect(frameX, frameY, frameW, frameH)
  ctx.clip()

  const srcW = img ? (img.naturalWidth || img.videoWidth || img.width || 0) : 0
  const srcH = img ? (img.naturalHeight || img.videoHeight || img.height || 0) : 0
  if (img && srcW > 0 && srcH > 0) {
    const scale = Math.max(frameW / srcW, frameH / srcH)
    const drawW = srcW * scale
    const drawH = srcH * scale
    const dx = frameX + (frameW - drawW) / 2
    const dy = frameY + (frameH - drawH) / 2
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, dx, dy, drawW, drawH)
  } else {
    // Graceful Caribbean dusk parchment fallback if image not ready
    const fallbackGrad = ctx.createLinearGradient(frameX, frameY, frameX, frameY + frameH)
    fallbackGrad.addColorStop(0, '#0f3f3a')
    fallbackGrad.addColorStop(0.6, '#1a5a52')
    fallbackGrad.addColorStop(1, '#c89644')
    ctx.fillStyle = fallbackGrad
    ctx.fillRect(frameX, frameY, frameW, frameH)
  }

  // Soft painterly inner vignette on artwork edges
  const vig = ctx.createRadialGradient(
    frameX + frameW * 0.5,
    frameY + frameH * 0.5,
    frameW * 0.34,
    frameX + frameW * 0.5,
    frameY + frameH * 0.5,
    frameW * 0.64,
  )
  vig.addColorStop(0, 'rgba(6, 24, 23, 0)')
  vig.addColorStop(1, 'rgba(6, 24, 23, 0.24)')
  ctx.fillStyle = vig
  ctx.fillRect(frameX, frameY, frameW, frameH)
  ctx.restore()

  // Crisp gold/teal double frame around artwork
  ctx.strokeStyle = '#c5923a'
  ctx.lineWidth = 2.5
  ctx.strokeRect(frameX, frameY, frameW, frameH)
  ctx.strokeStyle = 'rgba(21, 57, 52, 0.6)'
  ctx.lineWidth = 1
  ctx.strokeRect(frameX - 4, frameY - 4, frameW + 8, frameH + 8)

  // 4. Museum caption block (left) & Macondo seal (right)
  const textX = 62
  const textMaxW = 876

  // Eyebrow subtitle
  const subLabel = String(subtitle || 'Macondo · El oficio del agua').toUpperCase()
  ctx.fillStyle = '#874126'
  ctx.font = '700 13px "Source Sans 3", system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(subLabel, textX, 638, textMaxW)

  // Georgia / Alegreya serif title (auto-fitted cleanly)
  const titleStr = String(title || 'Macondo')
  let titleSize = 34
  ctx.font = `600 ${titleSize}px Georgia, Alegreya, serif`
  while (titleSize > 22 && ctx.measureText(titleStr).width > textMaxW) {
    titleSize -= 2
    ctx.font = `600 ${titleSize}px Georgia, Alegreya, serif`
  }
  ctx.fillStyle = '#153934'
  ctx.fillText(titleStr, textX, 678, textMaxW)

  // Subtle gold divider rule under title
  ctx.strokeStyle = 'rgba(197, 146, 58, 0.58)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(textX, 691)
  ctx.lineTo(textX + 260, 691)
  ctx.stroke()

  // Italic poetic epigraph (up to 2 lines)
  const epiStr = String(epigraph || '').trim()
  if (epiStr) {
    ctx.fillStyle = '#5d4938'
    ctx.font = 'italic 20px Georgia, Alegreya, serif'
    const lines = wrapCanvasLines(ctx, epiStr, textMaxW, 2)
    lines.forEach((line, i) => {
      ctx.fillText(line, textX, 720 + i * 26, textMaxW)
    })
  }

  // Right-side seal: Macondo · Crónica por Épocas
  drawMacondoSeal(ctx, W - 122, 692)

  const dataUrl = canvas.toDataURL('image/png')

  function download(filename = 'macondo-postal.png') {
    if (typeof document === 'undefined') return dataUrl
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = sanitizeFilename(filename)
    a.rel = 'noopener'
    a.style.display = 'none'
    document.body.appendChild(a)
    a.click()
    a.remove()
    return dataUrl
  }

  return { dataUrl, download }
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const im = new Image()
    im.decoding = 'async'
    im.onload = () => resolve(im)
    im.onerror = (err) => reject(err)
    im.src = src
  })
}

export function createAlbumController({ art = {}, modal, sfx, button } = {}) {
  injectAlbumPostalStyles()

  let activeEra = 'all'
  let selectedKey = null
  let lastPostcardDataUrl = ''
  let lastGridScroll = 0

  const ERA_FILTERS = [
    { id: 'all', label: `Todas (${ALBUM_CATALOG.length})` },
    { id: 'cap-01', label: 'Época I' },
    { id: 'cap-02', label: 'Época II' },
    { id: 'cap-03', label: 'Época III' },
    { id: 'cap-04', label: 'Época IV' },
    { id: 'cap-05', label: 'Época V' },
    { id: 'cap-06', label: 'Época VI' },
  ]

  function ensureContainer() {
    let box = document.getElementById('album')
    if (!box) {
      const article = document.querySelector('#panel article')
      if (!article) return null
      box = document.createElement('div')
      box.id = 'album'
      box.hidden = true
      article.appendChild(box)
    }
    return box
  }

  function makeBtn(parent, label, onclick, primary = false) {
    if (typeof button === 'function') {
      return button(parent, label, onclick, primary)
    }
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    b.onclick = onclick
    if (primary) b.className = 'primary'
    parent.appendChild(b)
    return b
  }

  function filteredCatalog() {
    return activeEra === 'all'
      ? ALBUM_CATALOG
      : ALBUM_CATALOG.filter((item) => item.era === activeEra)
  }

  function renderLightbox(box, item) {
    const panel = document.getElementById('panel')
    if (panel) panel.scrollTop = 0

    const eraTitle = ERA_TITLES[item.era] || ''
    const src = art[item.key] || ''

    box.innerHTML = ''

    const heading = document.createElement('h2')
    heading.textContent = 'Álbum de Estampas'
    box.appendChild(heading)

    const wrap = document.createElement('div')
    wrap.className = 'album-lightbox'
    wrap.dataset.key = item.key
    wrap.dataset.era = item.era

    const fig = document.createElement('figure')
    fig.className = 'album-lb-figure'
    const img = document.createElement('img')
    img.className = 'album-lb-img'
    img.src = src
    img.alt = item.title
    img.decoding = 'async'
    fig.appendChild(img)
    wrap.appendChild(fig)

    const meta = document.createElement('div')
    meta.className = 'album-lb-meta'

    const badge = document.createElement('span')
    badge.className = 'album-lb-era'
    badge.textContent = eraTitle ? `${item.eraLabel} · ${eraTitle}` : item.eraLabel
    meta.appendChild(badge)

    const titleEl = document.createElement('h3')
    titleEl.className = 'album-lb-title'
    titleEl.textContent = item.title
    meta.appendChild(titleEl)

    const capEl = document.createElement('p')
    capEl.className = 'album-lb-caption'
    capEl.textContent = item.caption
    meta.appendChild(capEl)

    wrap.appendChild(meta)

    const actions = document.createElement('div')
    actions.className = 'album-lb-actions'

    const status = document.createElement('span')
    status.className = 'album-lb-status'
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')

    const dlBtn = makeBtn(
      actions,
      'Descargar postal (PNG)',
      async () => {
        let sourceImg = img
        if (!(sourceImg.complete && sourceImg.naturalWidth > 0) && src) {
          try {
            sourceImg = await loadImageElement(src)
          } catch {}
        }
        const postcard = composePostcardPNG({
          img: sourceImg,
          title: item.title,
          subtitle: eraTitle ? `${item.eraLabel} · ${eraTitle}` : item.eraLabel,
          epigraph: item.caption,
        })
        lastPostcardDataUrl = postcard.dataUrl
        if (typeof window !== 'undefined') {
          window.__MACONDO_LAST_ALBUM_POSTCARD__ = postcard.dataUrl
          window.__MACONDO_LAST_POSTCARD__ = postcard.dataUrl
        }
        wrap.dataset.lastPostcardLength = String(postcard.dataUrl.length)
        postcard.download(`macondo-${item.key}.png`)
        sfx?.pageTurn?.()
        status.textContent = 'Postal descargada en PNG.'
      },
      true,
    )
    dlBtn.dataset.action = 'download-album-postcard'

    const backBtn = makeBtn(
      actions,
      'Volver al álbum',
      () => {
        selectedKey = null
        sfx?.click?.()
        renderGrid(box, item.key)
      },
      false,
    )
    backBtn.dataset.action = 'back-to-album'

    actions.appendChild(status)
    wrap.appendChild(actions)
    box.appendChild(wrap)

    dlBtn.focus({ preventScroll: true })
  }

  function renderGrid(box, focusKey = null) {
    box.innerHTML = ''

    const heading = document.createElement('h2')
    heading.textContent = 'Álbum de Estampas'
    box.appendChild(heading)

    const lead = document.createElement('p')
    lead.className = 'album-lead'
    lead.textContent =
      `${ALBUM_CATALOG.length} láminas originales · Épocas I–VI. Elige una estampa para contemplarla en formato postal y descargarla en PNG.`
    box.appendChild(lead)

    const filters = document.createElement('div')
    filters.className = 'album-filters'
    filters.setAttribute('role', 'toolbar')
    filters.setAttribute('aria-label', 'Filtrar láminas por época')

    for (const f of ERA_FILTERS) {
      const pill = document.createElement('button')
      pill.type = 'button'
      pill.className = 'album-pill'
      pill.dataset.era = f.id
      pill.setAttribute('aria-pressed', String(activeEra === f.id))
      pill.textContent = f.label
      pill.onclick = () => {
        if (activeEra === f.id) return
        activeEra = f.id
        selectedKey = null
        lastGridScroll = 0
        sfx?.click?.()
        renderGrid(box)
      }
      filters.appendChild(pill)
    }
    box.appendChild(filters)

    const grid = document.createElement('div')
    grid.className = 'album-grid'

    const items = filteredCatalog()
    let focusTarget = null

    for (const item of items) {
      const card = document.createElement('button')
      card.type = 'button'
      card.className = 'album-card'
      card.dataset.key = item.key
      card.dataset.era = item.era

      const thumb = document.createElement('span')
      thumb.className = 'album-thumb'
      const img = document.createElement('img')
      img.src = art[item.key] || ''
      img.alt = item.title
      img.decoding = 'async'
      thumb.appendChild(img)

      const meta = document.createElement('span')
      meta.className = 'album-card-meta'

      const era = document.createElement('span')
      era.className = 'album-card-era'
      era.textContent = item.eraLabel

      const title = document.createElement('strong')
      title.className = 'album-card-title'
      title.textContent = item.title

      meta.appendChild(era)
      meta.appendChild(title)
      card.appendChild(thumb)
      card.appendChild(meta)

      card.onclick = () => {
        const panel = document.getElementById('panel')
        lastGridScroll = panel ? panel.scrollTop : 0
        selectedKey = item.key
        sfx?.pageTurn?.()
        renderLightbox(box, item)
      }

      if (focusKey && focusKey === item.key) focusTarget = card
      grid.appendChild(card)
    }

    box.appendChild(grid)

    const panel = document.getElementById('panel')
    if (panel && lastGridScroll > 0) panel.scrollTop = lastGridScroll
    if (focusTarget) {
      queueMicrotask(() => focusTarget.focus({ preventScroll: true }))
    }
  }

  function open(initialEra = 'all') {
    const box = ensureContainer()
    if (!box) return
    activeEra = initialEra || 'all'
    selectedKey = null
    lastGridScroll = 0
    if (typeof modal === 'function') modal('album')
    sfx?.pageTurn?.()
    renderGrid(box)
  }

  function close() {
    selectedKey = null
    if (typeof modal === 'function') modal('')
  }

  return {
    open,
    close,
    get lastPostcardDataUrl() {
      return lastPostcardDataUrl
    },
    getLastPostcardDataUrl: () => lastPostcardDataUrl,
    getSelectedKey: () => selectedKey,
    getActiveEra: () => activeEra,
    getCatalog: () => ALBUM_CATALOG,
  }
}

export function createPostcardMode({ getCanvas, getEpochMeta, onCaptureRequest, say, sfx } = {}) {
  injectAlbumPostalStyles()

  let isActive = false
  let lastPostcardDataUrl = ''
  let uiEl = null
  let badgeEl = null
  let statusEl = null
  let flashEl = null
  let statusTimer = null

  function ensureUI() {
    if (uiEl && document.body.contains(uiEl)) return uiEl
    uiEl = document.getElementById('postal-ui')
    if (uiEl) uiEl.remove()

    uiEl = document.createElement('div')
    uiEl.id = 'postal-ui'
    uiEl.hidden = true
    uiEl.setAttribute('role', 'region')
    uiEl.setAttribute('aria-label', 'Modo Postal')

    const frame = document.createElement('div')
    frame.className = 'postal-frame'
    frame.setAttribute('aria-hidden', 'true')
    for (const pos of ['tl', 'tr', 'bl', 'br']) {
      const c = document.createElement('span')
      c.className = 'postal-corner ' + pos
      frame.appendChild(c)
    }
    uiEl.appendChild(frame)

    flashEl = document.createElement('div')
    flashEl.className = 'postal-flash'
    flashEl.setAttribute('aria-hidden', 'true')
    uiEl.appendChild(flashEl)

    badgeEl = document.createElement('div')
    badgeEl.className = 'postal-badge'
    badgeEl.textContent = 'Modo Postal · Macondo'
    uiEl.appendChild(badgeEl)

    const bar = document.createElement('div')
    bar.className = 'postal-bar'

    const capBtn = document.createElement('button')
    capBtn.type = 'button'
    capBtn.className = 'primary'
    capBtn.dataset.action = 'capture-postal'
    capBtn.textContent = 'Capturar postal (PNG)'
    capBtn.onclick = () => capture()

    const exitBtn = document.createElement('button')
    exitBtn.type = 'button'
    exitBtn.dataset.action = 'exit-postal'
    exitBtn.textContent = 'Salir (P / Esc)'
    exitBtn.onclick = () => leave()

    statusEl = document.createElement('div')
    statusEl.className = 'postal-status'
    statusEl.setAttribute('role', 'status')
    statusEl.setAttribute('aria-live', 'polite')
    statusEl.hidden = true

    bar.appendChild(capBtn)
    bar.appendChild(exitBtn)
    bar.appendChild(statusEl)
    uiEl.appendChild(bar)

    document.body.appendChild(uiEl)
    return uiEl
  }

  function resolveMeta() {
    const raw = (typeof getEpochMeta === 'function' ? getEpochMeta() : null) || {}
    const seq =
      EPOCH_SEQUENCE.find((e) => e.slug === raw.slug || e.eraKey === raw.eraKey || e.era === raw.era) ||
      EPOCH_SEQUENCE[0]
    return {
      slug: raw.slug || seq.slug,
      era: raw.era || seq.era,
      title: raw.title || seq.title,
      subtitle: raw.subtitle || `${raw.era || seq.era} · ${raw.title || seq.title}`,
      epigraph: raw.epigraph || raw.caption || seq.epigraph,
    }
  }

  function updateBadge() {
    if (!badgeEl) return
    const meta = resolveMeta()
    badgeEl.textContent = `Modo Postal · ${meta.era} · ${meta.title}`
  }

  function enter() {
    if (isActive) return
    ensureUI()
    isActive = true
    updateBadge()
    if (statusEl) {
      statusEl.textContent = ''
      statusEl.hidden = true
    }
    document.body.classList.add('postal-mode')
    uiEl.hidden = false
    sfx?.click?.()
    const capBtn = uiEl.querySelector('[data-action="capture-postal"]')
    capBtn?.focus({ preventScroll: true })
  }

  function leave() {
    if (!isActive) return
    isActive = false
    document.body.classList.remove('postal-mode')
    if (uiEl) uiEl.hidden = true
    if (statusTimer) {
      clearTimeout(statusTimer)
      statusTimer = null
    }
    sfx?.click?.()
  }

  function toggle() {
    if (isActive) leave()
    else enter()
    return isActive
  }

  function triggerFlash() {
    if (!flashEl) return
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    if (reduced) return
    flashEl.classList.add('active')
    setTimeout(() => flashEl?.classList.remove('active'), 90)
  }

  function capture() {
    ensureUI()
    const meta = resolveMeta()
    let capturedResult = null

    const handleSource = (sourceCanvas) => {
      const target = sourceCanvas || (typeof getCanvas === 'function' ? getCanvas() : null)
      const postcard = composePostcardPNG({
        img: target,
        title: meta.title,
        subtitle: meta.subtitle,
        epigraph: meta.epigraph,
      })
      lastPostcardDataUrl = postcard.dataUrl
      if (typeof window !== 'undefined') {
        window.__MACONDO_LAST_MODO_POSTCARD__ = postcard.dataUrl
        window.__MACONDO_LAST_POSTCARD__ = postcard.dataUrl
      }
      if (uiEl) uiEl.dataset.lastPostcardLength = String(postcard.dataUrl.length)
      postcard.download(`macondo-postal-${meta.slug}.png`)
      triggerFlash()
      sfx?.pageTurn?.()
      if (statusEl) {
        statusEl.textContent = 'Postal capturada y guardada en PNG.'
        statusEl.hidden = false
        if (statusTimer) clearTimeout(statusTimer)
        statusTimer = setTimeout(() => {
          if (statusEl) statusEl.hidden = true
        }, 2600)
      }
      say?.('Postal capturada en PNG.')
      capturedResult = postcard
      return postcard
    }

    if (typeof onCaptureRequest === 'function') {
      onCaptureRequest(handleSource)
    } else {
      handleSource(typeof getCanvas === 'function' ? getCanvas() : null)
    }

    return capturedResult
  }

  return {
    toggle,
    enter,
    leave,
    capture,
    get active() {
      return isActive
    },
    get lastPostcardDataUrl() {
      return lastPostcardDataUrl
    },
    getLastPostcardDataUrl: () => lastPostcardDataUrl,
  }
}

export function createEpochCurtain() {
  injectAlbumPostalStyles()

  let el = null
  let eraEl = null
  let titleEl = null
  let subEl = null
  let playing = false
  let runSeq = 0

  function ensureOverlay() {
    if (el && document.body.contains(el)) return el
    el = document.getElementById('epoch-curtain')
    if (el) el.remove()

    el = document.createElement('div')
    el.id = 'epoch-curtain'
    el.hidden = true
    el.setAttribute('role', 'status')
    el.setAttribute('aria-live', 'polite')

    const inner = document.createElement('div')
    inner.className = 'epoch-curtain-inner'

    const topRule = document.createElement('div')
    topRule.className = 'epoch-curtain-rule'
    topRule.setAttribute('aria-hidden', 'true')

    eraEl = document.createElement('div')
    eraEl.className = 'epoch-curtain-era'

    titleEl = document.createElement('div')
    titleEl.className = 'epoch-curtain-title'

    subEl = document.createElement('p')
    subEl.className = 'epoch-curtain-sub'

    const botRule = document.createElement('div')
    botRule.className = 'epoch-curtain-rule'
    botRule.setAttribute('aria-hidden', 'true')

    inner.appendChild(topRule)
    inner.appendChild(eraEl)
    inner.appendChild(titleEl)
    inner.appendChild(subEl)
    inner.appendChild(botRule)
    el.appendChild(inner)
    document.body.appendChild(el)
    return el
  }

  function waitMs(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  async function play({ era = '', title = '', subtitle = '', onMidpoint } = {}) {
    const token = ++runSeq
    const overlay = ensureOverlay()
    eraEl.textContent = era || ''
    titleEl.textContent = title || ''
    subEl.textContent = subtitle || ''
    subEl.hidden = !subtitle

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches

    if (reduced) {
      playing = true
      try {
        await onMidpoint?.()
      } finally {
        if (token === runSeq) {
          overlay.classList.remove('visible', 'fading-out')
          overlay.hidden = true
          playing = false
        }
      }
      return
    }

    playing = true
    overlay.classList.remove('visible', 'fading-out')
    overlay.hidden = false
    // Force layout flush so opacity transition starts cleanly from 0 -> 1
    void overlay.offsetWidth
    overlay.classList.add('visible')

    await waitMs(450)
    if (token !== runSeq) return

    try {
      await onMidpoint?.()
    } catch (err) {
      overlay.classList.remove('visible', 'fading-out')
      overlay.hidden = true
      playing = false
      throw err
    }

    if (token !== runSeq) return
    await waitMs(150)
    if (token !== runSeq) return

    overlay.classList.remove('visible')
    overlay.classList.add('fading-out')
    await waitMs(600)

    if (token === runSeq) {
      overlay.classList.remove('fading-out')
      overlay.hidden = true
      playing = false
    }
  }

  return {
    play,
    get active() {
      return playing
    },
    get element() {
      return ensureOverlay()
    },
  }
}
