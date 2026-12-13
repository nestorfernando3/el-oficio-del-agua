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

## Escultura 3D y música original

Cuatro escenas editables de Blender 4.2 LTS reúnen [el reparto](modelos/reparto.blend), [la arquitectura y los oficios](modelos/arquitectura.blend), [la botánica orgánica](modelos/botanica.blend) y [los encantos y hitos del mundo](modelos/encantos_y_mundo.blend), con **54 modelos GLB** empaquetados en [modelos/glb/](modelos/glb/). Los 46 modelos arquitectónicos, botánicos y de encantos llevan oclusión ambiental por trazado de rayos BVH (56 rayos hemisféricos por vértice con rebote cálido/frío) horneada en `COLOR_0`; los 8 personajes del reparto conservan intactos sus rostros esculpidos y sus diez piezas articuladas.

La banda sonora original (`assets/audio/`, 4 bucles MP3 de 64 kbps, 603 KB en total) acompaña cada espacio —pueblo, encantos, ciénaga y patio— con fundidos cruzados suaves desde `audio.js`, junto con ambiente espacial en tiempo real (murmullo del río según distancia, brisa en palmas, cantos FM de aves tropicales, crepitar de hornos alfareros, campanario lejano y lluvia) y efectos táctiles de madera, agua, arpa y bronce.

[Portada](Portada.png) · [Puente](Puente.png) · [Pulso de memoria](Plaza_Pulso.png) · [Mercado](Mercado.png) · [Casa del río](Rio.png) · [Casa de las horas](Horas.png) · [Casa de la primavera](Primavera.png) · [La ciénaga](Cienaga.png) · [Los relojes](Relojes.png) · [El cielo sumergido](Cielo_Sumergido.png) · [El patio](Patio.png) · [Rostros](Rostros.png)
