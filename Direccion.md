# Macondo · El oficio del agua
## Cuaderno de dirección artística

**Un pueblo visto desde la altura de una garza.** Al cruzar el puente se ve primero el reflejo de las piedras claras, el viento en las palmas y la copa abierta del flamboyán sobre la plaza. Bajo la sombra alguien ha dejado un balde junto al brocal. Hace tres días que el pozo devuelve voces en lugar de agua.

### Lecturas que fijan el lugar

El [pasaje inicial publicado por Penguin](https://www.penguinlibros.com/es/literatura-contemporanea/35974-libro-cien-anos-de-soledad-9788497592208) ofrece una medida precisa para el caserío y una imagen mineral del agua. La primera aldea de veinte casas inspira las calles, los cantos claros y la proximidad del agua. La llegada por un puente de tablones deja que el visitante descubra esa escala a pie.

En la [reseña del Boletín Cultural y Bibliográfico](https://publicaciones.banrepcultural.org/index.php/boletin_cultural/article/view/4419) el calor y la anchura de las calles tienen tanto peso como los edificios. Dar al sol espacio suficiente para que se note la diferencia entre cruzar la calle y llegar al alero. El camino más claro debe poder leerse desde lejos.

La [descripción de la Casa Museo en Aracataca](https://colombia.travel/es/santa-marta/aracataca-y-garcia-marquez) distingue oficios y espacios domésticos. Llevar la platería al poniente y las begonias al oriente. Hacer reconocible cada sitio por las cosas que allí se cuidan. Esta distribución pertenece al juego.

El [estudio histórico del Banco de la República](https://publicaciones.banrepcultural.org/index.php/banrep/article/download/8164/8558/16668) vincula el auge bananero del Magdalena con movimientos de población. Elegir una aldea anterior a esa transformación. Dejar fuera la estación y la infraestructura industrial. Los plátanos aquí dan sombra en los solares.

### Color, luz y materia

Una estampa caribeña tallada en madera y lavada en acuarela cálida. El canto blanco del río y la cal de las casas comparten el marfil `#FFEBC2`. Pasar de la arena `#E6AC64` al barro cocido `#B85232` por los zócalos. Reservar el azul verdoso `#14605D` para el agua profunda y la carpintería. Las sombras conservan frescura azulada frente a la luz oblicua de tarde. El rojo del flamboyán `#E6471E` señala el centro, y el amarillo dorado `#FFBB14` identifica aquello que aún guarda una voz.

El motor WebGL 2 integra mapas PBR de normales y rugosidad (`assets/pbr/`), un entorno hemisférico dorado calculado con `PMREMGenerator`, mapeo tonal fílmico ACES con resplandor selectivo (`postfx.js`, conmutación **Alta / Estándar** desde la pausa), sombreado de viento en GPU para copas, palmas, pastos y banderines, espuma ribereña y cáusticas refractivas sobre las piedras del río, y una cordillera costera escalonada de la Sierra Nevada al fondo del horizonte. Al pulsar **Espacio** o **V** en el pueblo, **Llamar la memoria** extiende una onda acústica dorada sobre la plaza que convoca a las mariposas hacia el siguiente destino.

### Una regla para lo imposible

La persona que recorre el pueblo lleva un pañuelo rojo y un morral. Puede visitar en cualquier orden cinco lugares donde el agua dejó un sonido. Las mariposas se juntan allí. Al reunir las voces y resolver al menos un encanto, la canoa puede cruzar la ciénaga. El viaje termina en el patio bajo el pozo, donde se decide qué ocurre con los nombres del pueblo. El pueblo sigue abierto después del desenlace. La historia, sus habitantes, las ilustraciones y la música son originales.

## El pueblo vivo y sus afueras

El caserío se prolonga hacia cuatro parajes: el campanario al norte, tres hornos y una hilera de tinajas en el barrio alfarero al oeste, el embarcadero oriental y la calle del mercado al sur bajo toldos de dos colores. Tres puentes comunican ambas riberas.

El módulo `habitantes.js` puebla las calles de vida continua: cinco artesanos animados en sus oficios con transformaciones permanentes en cada estación al resolverse su prueba, catorce vecinos que pasean por plaza, mercado y ribera saludando al viajero, mecedoras caribeñas (`mecedora_caribena`) en los portales, veletas de bronce (`veleta_bronce_mar`) girando en los tejados, garzas blancas planeando sobre el río (`garza_blanca_vuelo`) o posadas en las piedras (`garza_blanca_posada`), y peces dorados que saltan dibujando anillos sobre el agua.

### Materiales fotográficos, PBR e ilustraciones

- **Base fotográfica (Poly Haven, licencia CC0):** [madera](https://polyhaven.com/a/wood_table_worn), [estuco](https://polyhaven.com/a/rough_plaster_03), [tejas](https://polyhaven.com/a/clay_roof_tiles_02), [corteza de palma](https://polyhaven.com/a/palm_bark), [tierra](https://polyhaven.com/a/stony_dirt_path), [hierba](https://polyhaven.com/a/grass_path_2) y [cielo](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky).
- **Mapas PBR calculados (`assets/pbr/`):** 16 mapas WebP `512 × 512` sin costuras (normales en espacio tangente y rugosidad calibrada por material) generados para las 6 superficies exteriores más las baldosas hidráulicas y el tapete tejido.
- **Suite ilustrada (`assets/art/` y `assets/textures/`, 22 WebP, 1,89 MB):** plano cartográfico de Macondo sobre pergamino (`mapa_macondo`), cinco estampas de los sonidos, cuatro postales de las afueras, tres cuadros panorámicos de desenlace (`fin_lluvia`, `fin_rio`, `fin_memoria`), cuatro visiones de recuerdos del Acto III, tres emblemas bordados para las sábanas de Elena (`carta_gota`, `carta_ola`, `carta_luna`) y las texturas sin costuras de baldosas coloniales (`baldosas_hidraulicas`) y tapete caribeño (`tapete_caribeno`).

## Casas que guardan el clima

Doce viviendas rodean la plaza y veinticuatro se distribuyen por las afueras. Las puertas luminosas conducen a tres salas encantadas (`encantos.js`), ahora revestidas con zócalos de baldosas hidráulicas, tapete tejido central, astrolabio mural de bronce (`astrolabio_mural`) y haces diagonales de luz solar a través de las celosías:

- **Turquesa · La casa del río.** Un pez dorado de filigrana (`pez_dorado_filigrana`) nada con ondulación orgánica siguiendo a quien lo llama hasta la corriente abierta.
- **Ámbar · La casa de las horas.** Tres campanas de bronce fundido (`campana_horas_bronce`) gobiernan un reloj que marcha hacia atrás; su acorde devuelve la hora azul y enciende estrellas sobre la plaza.
- **Rosa · La casa de la primavera.** Dos urnas botánicas de barro y bronce (`urna_begonias_florida`) permanecen talladas sobre sus pedestales y, al recibir la lluvia recogida a mano, despliegan hojas y flores de begonia hacia las ventanas.

## La ciénaga y el patio

Las cinco pruebas (`pruebas.js`) recogen el oficio de cada habitante: parejas bordadas en lino con Elena, acequias de barro con Inés, yunque de platería con Saúl, rosas de los vientos en bronce con Tomasa y cristales resonantes de hielo con Jacinta.

En **La ciénaga** (`rio.js`), el recorrido de tres tramos combina manglares esculpidos de raíces aéreas (`manglar_arco_cienaga`), garzas en vuelo, estela translúcida en V, arcos dorados con onda luminosa y astros con halo atmosférico: atardecer dorado en *El paso de los lirios*, relojes de filigrana (`reloj_filigrana_cienaga`) bajo luna violeta en *La vuelta del olvido* y casas caribeñas suspendidas en el alba de *El cielo sumergido*.

Bajo el pozo, **El patio de las mareas** (`patio.js`) sustituye los elementos geométricos por un arco tallado en piedra coralina (`arco_patio_coral`) con portal líquido dorado, faroles colgantes de hierro forjado (`farol_patio_colgante`), losas de baldosas hidráulicas, ondas concéntricas al alternar las mareas y las cuatro visiones ilustradas de recuerdos en pantalla.

## Época II · La caravana del hielo y el imán

Al norte de la plaza se despliega la **Explanada Norte** bajo un crepúsculo índigo y cobrizo de marzo (`chapters/cap-02-caravana-del-hielo/`), con un arco de faroles encendidos, lonas rayadas, luciérnagas y dos nuevos personajes esculpidos y articulados: **Melchor el caminante** y **Candelaria la vidriera**. El capítulo incorpora **9 nuevos modelos GLB** (`carpa_caravana_feria`, `cofre_hielo_cristal`, `imanes_lingotes_carro`, `lupa_solar_pedestal`, `taller_alquimista_mesa`, `astrolabio_esfera_armilar`, `farol_caravana_arco`, `melchor` y `candelaria`, para un total de **63 GLB**), música original propia (`musica_caravana`), 6 ilustraciones crepusculares y su propio fragmento modular (`dist/chapters/cap-02-caravana-del-hielo.json`) cargado bajo demanda al abrir la época desde la **Crónica de épocas**.

- **Tres pruebas táctiles originales:** arrastre magnético con dos lingotes de hierro en el *Carro de los Imanes* (`cap2_iman`), calibración focal de una lente solar sobre constelaciones ocultas en el *Pedestal de la Lupa Solar* (`cap2_lupa`) y alineación de espejos de latón sobre un monolito cristalino en la *Carpa del Hielo* (`cap2_hielo`), cada una con transformación 3D persistente en la explanada.
- **Encanto 3D · El Gabinete del Astrolabio:** cámara octagonal de piedra azulada con rosa de los vientos en el suelo, bancos de alquimia, esfera armilar central y tres pedestales meridianos con haces volumétricos que despliegan una bóveda celeste al alinearse.
- **Cierre y aislamiento de progreso:** reunir los tres prodigios y el *Sello del Astrolabio* activa el epílogo en el *Astrolabio de la Explanada*; todo el avance de la Época II se guarda de forma aislada en `macondo-cronica-v1` sin alterar la campaña de la Época I (`macondo-campana-2`).

## Época III · La vigilia de los nombres

Una bruma lunar azulada envuelve la plaza y los callejones del caserío (`chapters/cap-03-vigilia-de-los-nombres/`), con letreros colgantes, faroles de vigilia, polillas plateadas y dos nuevos personajes esculpidos y articulados: **Amparo la boticaria** y **Mateo el escribano**. El capítulo suma **9 modelos GLB** (`letrero_vigilia_arco`, `botica_nocturna_puesto`, `pizarra_nombres_plaza`, `farol_luna_insomnio`, `mesa_tintas_etiquetas`, `telar_memoria_bastidor`, `altar_olvido_reloj`, `amparo` y `mateo`, para un total de **72 GLB**), banda sonora nocturna original (`musica_vigilia`), 6 ilustraciones y fragmento modular independiente (`dist/chapters/cap-03-vigilia-de-los-nombres.json`).

- **Tres pruebas táctiles originales:** rotulado de oficios en la *Mesa de Tintas y Etiquetas* (`cap3_etiquetas`), preparación de infusiones de toronjil y rocío lunar en la *Botica Nocturna* (`cap3_botica`) y cadencia de arrullos en el *Telar de los Sonidos Dormidos* (`cap3_sonidos_dormidos`), con transformaciones 3D persistentes en la plaza.
- **Encanto 3D · La Sala de los Letreros Vivos:** cámara de madera y velas en el *Archivo de las Velas* con tres atriles iluminados que ordenan cientos de etiquetas flotantes para otorgar el *Sello de los Nombres*.
- **Cierre y aislamiento:** la *Pizarra Mayor* cierra la vigilia al amanecer y guarda el progreso de la Época III de manera independiente en `macondo-cronica-v1`.

## Época IV · El tiempo detenido y los talleres

Una tarde ámbar y sepia se detiene sobre el barrio occidental y los patios ampliados (`chapters/cap-04-tiempo-detenido/`), con polvo dorado en suspensión, corredores de arcos, reloj parado y dos nuevos personajes esculpidos y articulados: **El Platero silencioso** (`coronel`) y **Soledad del corredor**. El capítulo suma **9 modelos GLB** (`reloj_plaza_detenido`, `taller_plateria_yunque`, `peces_oro_vitrina`, `corredor_arcos_solar`, `banca_cartas_correo`, `prensa_imprenta_volantes`, `fuente_patio_quieto`, `coronel` y `soledad`, para un total de **81 GLB**), música original de taller y escape de reloj (`musica_talleres`), 6 ilustraciones y fragmento modular propio (`dist/chapters/cap-04-tiempo-detenido.json`).

- **Tres pruebas táctiles originales:** forja de peces de filigrana en el *Taller de Platería* (`cap4_peces`), clasificación y lacrado de cartas sin fecha en el *Corredor de las Cartas* (`cap4_cartas`) y puesta en marcha de engranajes y péndulo en el *Reloj Detenido* (`cap4_reloj`), con transformaciones 3D vivas en el barrio.
- **Encanto 3D · La Platería Secreta del Patio:** santuario de adobe y crisol iluminado por velas con un carrusel de diecisiete peces de oro y tres pedestales artesanales (*Crisol del Oro*, *Fuelle del Viento* y *Yunque de la Filigrana*) que otorgan el *Sello de la Filigrana*.
- **Cierre y aislamiento:** la *Fuente del Patio Quieto* devuelve el movimiento al agua y cierra la Época IV guardando su progreso de forma aislada en `macondo-cronica-v1`.

## Época V · El tren amarillo y el salitre

Al oriente del caserío se abre la planicie del ferrocarril bajo un mediodía tropical encendido y una lluvia flotante de flores amarillas (`chapters/cap-05-tren-amarillo/`), con vía de hierro, andén de madera, carpa de cinematógrafo y dos nuevos personajes esculpidos y articulados: **El Maquinista** y **La Proyeccionista**. El capítulo suma **9 modelos GLB** (`locomotora_tren_amarillo`, `estacion_anden_madera`, `carpa_cinematografo`, `proyector_manivela_cine`, `torre_agua_ferrocarril`, `semaforo_via_ferrea`, `quiosco_flores_amarillas`, `maquinista` y `proyeccionista`, para un total de **90 GLB**), música ferroviaria y caribeña original (`musica_tren`), 6 ilustraciones y fragmento modular independiente (`dist/chapters/cap-05-tren-amarillo.json`).

- **Tres pruebas táctiles originales:** señales de vía y presión de vapor en el *Semáforo de la Vía* (`cap5_senales`), manivela y enfoque de cine mudo en la *Carpa del Cinematógrafo* (`cap5_cine`) y cosecha rítmica de flores en el *Quiosco de Flores Amarillas* (`cap5_flores`), con transformaciones 3D persistentes en la estación.
- **Encanto 3D · La Cabina del Cinematógrafo:** sala de proyección revestida de madera y terciopelo carmesí con tres pedestales ópticos (*Lente del Río*, *Carrete de las Flores* y *Obturador del Tren*) que funden un montaje dorado en la pantalla para entregar el *Sello del Cinematógrafo*.
- **Cierre y aislamiento:** el *Andén del Tren Amarillo* cierra la Época V y conserva su progreso de manera aislada en `macondo-cronica-v1`.

## Época VI · El diluvio y los pergaminos (Gran Final)

Las lluvias interminables envuelven de nuevo la aldea del agua con una cortina plateada de aguacero, charcos reflectantes, pasarelas elevadas de cedro, barcas de refugio y dos nuevos personajes esculpidos y articulados: **La Archivista** y **El Pregonero** (`chapters/cap-06-diluvio-y-pergaminos/`). El cierre de la saga suma **9 modelos GLB** (`pasarela_lluvia_tablas`, `mesa_pergaminos_luz`, `estanteria_manuscritos`, `veleta_viento_final`, `barca_refugio_diluvio`, `farol_tormenta_bronce`, `monolito_circulo_agua`, `archivista` y `pregonero`, completando **99 GLB** en toda la crónica), música original del diluvio y la escampada (`musica_diluvio`), 6 ilustraciones y fragmento modular independiente (`dist/chapters/cap-06-diluvio-y-pergaminos.json`).

- **Tres pruebas táctiles originales:** apertura de compuertas en la *Pasarela de los Diques* (`cap6_diques`), descifrado de anillos concéntricos de las cinco épocas anteriores en la *Mesa de los Pergaminos* (`cap6_pergaminos`) y captura serena de pliegos al vuelo en la *Veleta del Viento Final* (`cap6_viento`), que transforman el aguacero en un claro dorado al atardecer.
- **Encanto 3D · El Cuarto de los Pergaminos:** santuario circular de piedra y cedro bajo una cúpula iluminada con un mandala de las seis épocas en el suelo, reloj de arena suspendido y tres atriles de bronce (*Atril del Origen*, *Atril de los Prodigios* y *Atril del Retorno*) que entregan el *Sello de los Pergaminos*.
- **Gran Epílogo de la Saga:** el *Monolito del Círculo del Agua* reúne los ecos de las seis épocas (Agua, Hielo, Nombres, Oro, Tren y Círculo) y cierra la crónica conservando el progreso de cada capítulo por separado en `macondo-cronica-v1`.

## Escultura 3D y música original

Cuatro escenas editables de Blender 4.2 LTS más los módulos de las Épocas II–VI reúnen [el reparto](modelos/reparto.blend), [la arquitectura y los oficios](modelos/arquitectura.blend), [la botánica orgánica](modelos/botanica.blend) y [los encantos y hitos del mundo](modelos/encantos_y_mundo.blend), con **99 modelos GLB** empaquetados en [modelos/glb/](modelos/glb/) (54 de la Época I y 9 por cada época de la II a la VI). Los modelos arquitectónicos, botánicos, de oficios y encantos llevan oclusión ambiental por trazado de rayos BVH horneada en `COLOR_0`; los **18 personajes** del reparto conservan intactos sus rostros esculpidos y sus diez piezas articuladas.

La banda sonora original (`assets/audio/`, 9 bucles MP3 de 64 kbps: pueblo, encantos, ciénaga, patio, caravana, vigilia, talleres, tren y diluvio) acompaña cada espacio con fundidos cruzados suaves desde `audio.js`, junto con ambiente espacial en tiempo real (murmullo del río según distancia, brisa en palmas, cantos FM de aves tropicales, crepitar de hornos alfareros, campanario lejano y lluvia) y efectos táctiles de madera, agua, arpa y bronce.

[Portada](Portada.png) · [Puente](Puente.png) · [Pulso de memoria](Plaza_Pulso.png) · [Mercado](Mercado.png) · [Casa del río](Rio.png) · [Casa de las horas](Horas.png) · [Casa de la primavera](Primavera.png) · [La ciénaga](Cienaga.png) · [Los relojes](Relojes.png) · [El cielo sumergido](Cielo_Sumergido.png) · [El patio](Patio.png) · [Rostros](Rostros.png) · [Feria de la Caravana](Cap2_Feria.png) · [Gabinete del Astrolabio](Cap2_Gabinete.png) · [Epílogo Época II](Cap2_Final.png) · [Vigilia de los Nombres](Cap3_Vigilia.png) · [Archivo de las Velas](Cap3_Archivo.png) · [Epílogo Época III](Cap3_Final.png) · [Talleres de la Tarde](Cap4_Talleres.png) · [Platería Secreta](Cap4_Plateria.png) · [Epílogo Época IV](Cap4_Final.png) · [Estación del Tren Amarillo](Cap5_Estacion.png) · [Cabina del Cinematógrafo](Cap5_Cabina.png) · [Epílogo Época V](Cap5_Final.png) · [Diluvio en la Aldea](Cap6_Diluvio.png) · [Cuarto de los Pergaminos](Cap6_Cuarto.png) · [Gran Epílogo](Cap6_Final.png)
