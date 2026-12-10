# Prototipo · notas para pasarlo al sitio

Prototipo funcional en HTML, CSS y JS sin dependencias: `index.html`, `styles.css` y `main.js`.
Para abrirlo hay que servir la carpeta, por ejemplo con `python -m http.server`.

## Qué cambia

**El recorrido de 7 pasos y la primera pantalla.** En la primera pantalla se sacaron la cabeza dibujada, los anillos punteados, las letras flotando y el párrafo "Para ponerte en el lugar…". El texto va centrado y de fondo corre el teaser (`media/teaser-fondo.mp4`): es `TeaserV2.mp4` recortado abajo para sacar los subtítulos quemados, con audio, centrado (`object-fit: cover`) y comprimido de 114 MB a 10,6 MB. Encima tiene una capa oscura para que el texto se lea.
  - En silencio repite solo los primeros 43,5 s, sin el logo final.
  - El botón **"Activar sonido"** lo reinicia desde el principio con audio y deja verlo completo, hasta el cierre. Si bajás de la primera pantalla, se silencia solo.
 Todo lo demás replica la web actual: nav, voces con post-its, "Una hora que cambia…", espacios, sala, formulario, preguntas frecuentes y cierre.

El recorrido nuevo funciona así:

- **Los 7 pasos (01 a 07) quedan en una pantalla fija** (`position: sticky` dentro de `#fijo`, que mide 9,5 pantallas de alto). Mientras scrolleás:
  - El **fondo de toda la página cambia de color** con un fundido: 01 oscuro, 02 amarillo, 03 verde, 04 violeta, 05 rosa, 06 petróleo y 07 oscuro.
  - **Los textos de la izquierda** (paso, título y explicación) se intercambian. El que sale se va rápido (0,28 s) hacia el lado del scroll y el que entra llega escalonado: paso, título y después texto, con un desfase de unos 0,26 s, para que nunca se superpongan. Scrolleando para arriba, el movimiento se invierte solo.
  - **La frase se desarma y se vuelve a armar en cada paso** (01 a 05):
    - Cada letra es un `inline-block` con dos valores al azar (`--r`, `--g`) que le dan su propio desvío y giro.
    - Al cambiar de paso, las letras se dispersan hacia el lado del scroll, se desenfocan y se apagan en ola (`.fuera`, unos 0,38 s).
    - Después se ubican sin animación del lado contrario (`.reset`) y caen a su lugar ya con el estado de la pérdida nueva.
    - En la clara se lee completa. En conductiva va tenue y pulsando, en neurosensorial sin consonantes agudas, en unilateral se desvanece la mitad derecha y en bilateral se ve tenue, desenfocada y sin consonantes.
    - Si se scrollea rápido, la frase no se arma en cada paso intermedio: termina de desarmarse y se arma directo en el último.
  - **La línea vertical** que separa el título de la frase acompaña: se recoge hacia abajo cuando la frase se desarma y vuelve a crecer desde arriba cuando se arma. El rótulo "La misma frase" hace un fundido junto con ella.
  - **En el 06 las preguntas internas giran como un cilindro atado al scroll.** El 06 ocupa 3 pantallas de scroll (los demás pasos, una).
    - Siempre se ven tres preguntas: la del centro al 100 % y la anterior y la siguiente inclinadas, apagadas y desenfocadas.
    - Cada pregunta es un `li` con `rotateX(…) translateZ(radio)` sobre una rueda con `preserve-3d`.
    - El scroll fija qué pregunta va al frente y el giro lo sigue con un suavizado, para que la ruedita del mouse no lo haga saltar.
    - El cilindro se centra en el espacio libre entre la columna de textos y la guía de pasos. `main.js` lo mide al cargar y al cambiar el tamaño de la ventana, y pasa el centro en `--cx`.
    - Hay un pequeño respiro al entrar y al salir. Después de "Qué cansancio." el scroll sigue al 07.
  - **Dibujo a mano alzada debajo del cilindro**, en el mismo verde de "por dentro" (`--verde-2`): una persona con la cabeza hecha una maraña, cortada por el borde de abajo.
    - El cuerpo (cuello, hombros y mangas) se traza trazo a trazo al entrar al 06 (`.dibujo.dibujado` + `stroke-dashoffset`).
    - La maraña es un garabato generado en `main.js` con azar fijo, así que siempre sale igual. Sus vueltas se cierran hacia un núcleo denso. Cuánto se ve depende del cilindro: con cada pregunta se enreda más y llega al máximo en "Qué cansancio.". Si se vuelve para atrás, se desenreda.
    - Un filtro SVG (`#temblor`, `feTurbulence` + `feDisplacementMap`) cambia de semilla unas 8 veces por segundo para que la línea "hierva", como un dibujo animado a mano. Solo corre en el 06.
    - En celular el dibujo se oculta. Con "reducir movimiento" no tiembla.
  - En el 07 aparecen el reproductor de audio, "Apagar la luz" y "Llevarla a mi espacio".
  - A la derecha hay un **indicador de pasos** (01 a 07) que también sirve para saltar.
- Los títulos de la escena usan `min(clamp(40px, 6vw, 84px), 10.5cqi)`: la columna de textos es un contenedor y el título nunca supera su ancho. "neurosensorial" es la palabra más larga y es la que manda.
- Cada paso ocupa una pantalla de scroll (el 06, tres) y cambia al pasar la mitad. El cálculo usa el alto real de la escena (`100svh`), no `innerHeight`, para que en celular coincida.
- Con "reducir movimiento" activado en el sistema, los textos solo hacen fundido.
- El audio del 07 todavía no existe: cuando esté, va su ruta en `data-src` del bloque `.audio`.

## Voces: los post-its se pegan al scrollear

- Cada post-it arranca **suelto**: levantado (más grande y con sombra larga), girado y corrido hacia afuera de su columna y hacia abajo.
- A medida que scrolleás vuela a su lugar y se apoya en la pared: la sombra se achica, el giro pasa al que tiene en la pared y la cinta aparece recién al final, cuando "se pega".
- El avance es propio de cada post-it, según su posición en la página: empieza cuando asoma por abajo y termina antes de la mitad de la pantalla. Cada columna llega un poco después.
- Se maneja con variables CSS: `--e` (0 suelto a 1 pegado), `--dx`/`--dy` (desde dónde viene) y `--r0` (giro inicial). El avance sigue al scroll con un suavizado.
- Si se scrollea para arriba, los post-its se despegan y vuelven a volar.
- Con "reducir movimiento" activado, los post-its aparecen quietos en su lugar.

## Formato ("Una hora que cambia…"): el hilo y las fichas

- La sección queda **fija** mientras se scrollea: `.formato__pista` mide 3 pantallas y `.formato__escena` es `sticky`.
- **El hilo:** un `path` SVG punteado y amarillo que pasa por las cuatro chinches y cuelga un poco entre una y otra. Se dibuja de izquierda a derecha recortándolo con un `clipPath` cuyo ancho sigue al scroll.
- **Las fichas:** cuando el hilo llega a una chinche, la chinche aparece con un rebote (`--pin`) y la ficha se despliega hacia abajo desde su borde superior (`rotateX` con perspectiva, variable `--e`), con un pequeño balanceo al final. La cinta y el texto aparecen sobre el final (`--t`).
- La chinche ahora está fuera de la ficha, en `.paso-col`, que lleva el desfase vertical (`--y`).
- El avance sigue al scroll con suavizado y llega un poco más allá del final del hilo, para que la ficha 04 termine de colgar antes de que la escena se suelte. Scrolleando para arriba, las fichas se pliegan y el hilo se borra.
- **Encaje:** si la escena no entra en el alto de la pantalla, `main.js` la achica (`--encaje`).
- En pantallas de 960 px o menos, y con "reducir movimiento", la escena no se fija, no hay hilo y las fichas aparecen desplegadas.

## Espacios ("¿A dónde la llevamos?"): rueda de íconos

- La sección queda **fija** mientras se scrollea: `.espacios__pista` mide 3,4 pantallas y `.espacios__escena` es `sticky`.
- En el centro, el ícono del espacio actual va en grande, dentro de un círculo blanco. Los cuatro íconos están en una **rueda que gira de costado**: cada uno es una `.icono-cara` con `rotateY(d × 48°) translateZ(radio)`, donde `d` es su distancia al frente. El anterior y el siguiente se asoman inclinados, más chicos, apagados y desenfocados.
- Debajo, **el título y el texto** de cada espacio están apilados en la misma celda y se deslizan de costado con fundido, sincronizados con el giro.
- Los **puntos** marcan el espacio activo y llevan a cualquiera de los cuatro.
- El giro sigue al scroll con suavizado, con un respiro al entrar y al salir.
- Las fechas (marzo, septiembre, diciembre) y el texto de beneficio quedaron debajo, fuera de la escena fija.
- Con "reducir movimiento" se ve como lista simple, con ícono, título y texto, sin fijar.

## Feedback del 3/12

- **Tipito del 06 en celular:** antes estaba oculto en pantallas de 860 px o menos. Ahora se ve debajo del cilindro, más chico (`.capa-d[data-pasos="5"] > .dibujo`), y el título y el texto del 06 se achican para que entre todo. Sigue cortado por el borde de abajo, igual que en desktop.
- **Voces:** quedan 5 post-its + "¿La viviste?" (antes eran 9). Salieron: "Vivirla fue como volver a atravesar…", "Salí emocionada…", "Me encantaría volver a verla…" y "Me gustaría traer la experiencia a Misiones". Se reacomodaron los colores para que no se repitan seguidos.
- **Quiénes somos** (`#equipo`) reemplaza a "Quién facilita": tres columnas (una en celular) con Lucas, Valentino y Beltrán. La bio de Lucas es la de siempre. Valentino y Beltrán figuran como cocreadores: crearon juntos la experiencia, más allá de que uno se ocupe del sonido y el otro de lo visual. **Sus fotos (iniciales) y bios son provisorias** (`data-provisorio`). Solo va en la web, no en la presentación.

## Tipografía principal: Apfel Grotezk (6/12)

- `--titulo` pasa de Montserrat a **Apfel Grotezk Fett** (Collletttivo, licencia **OFL: libre**, se puede usar y servir en la web sin pagar). Es la fuente de títulos, nav, botones, frases del recorrido, FAQ y fechas. El cuerpo (Inter), la letra a mano (Fuzzy Bubbles) y la mono no cambian.
- Archivo: `fonts/ApfelGrotezk-Fett.otf`, cargado con `@font-face` en `styles.css`. Conviene pasarlo a WOFF2 para Next (`next/font/local`).
- Tiene **un solo peso** (Fett = 700). El `@font-face` declara `font-weight: 100 900` para que todos los títulos (600, 700, 800) usen ese mismo archivo y el navegador no la engorde artificialmente.
- Antes se probó Gotham, pero se descartó porque requiere licencia paga.
- `tipografias.html` es el muestrario de opciones que se usó para elegir (`?filtro=libre` muestra solo las libres).

## Guía del recorrido: una línea a mano alzada (6/12)

- El indicador de pasos (01–07, a la derecha) ya no son rayitas: es **una sola línea vertical a mano alzada** que baja y pega **dos vueltitas** (entre 02–03 y entre 05–06). Mismo estilo que el dibujo del 06: trazo levemente ondulado, una sola línea, y el filtro `#temblor-guia`, que copia al `#temblor` del dibujo.
- **Se va dibujando hacia abajo con el scroll**: la parte recorrida es sólida, lo que falta se ve tenue y la punta es un puntito, como un lápiz. La punta se queda quieta en cada paso y baja al siguiente en el tramo de scroll alrededor del cambio de paso (±0,3 pantallas).
- Como la línea tiene vueltas, el largo no es proporcional a la altura: `main.js` mide una vez en qué largo de la línea cae cada número (`largoPaso`) e interpola entre esos largos (`dibujarGuia`).
- Los números siguen apareciendo al lado del paso activo (y al pasar el mouse); los links siguen llevando a cada paso.
- **Color:** blanco o negro según el fondo (`currentColor`). En el **06** pasa a `--verde-2`, el color del dibujo (`.indicador[data-paso="5"]`), y **tiembla junto con el dibujo**. Al salir del 06 vuelve a blanco o negro.

## Bordes a mano alzada en toda la web (6/12)

- Todos los contornos se dibujan con el estilo del dibujo del 06 y de la guía: **una sola línea** ondulada, con filtro de temblor. El trazo de las cajas se pasa un poco del punto de inicio, como hecho a mano.
- Lo hace `mano-alzada.js` (se carga después de `main.js`). Al principio del archivo está la lista `REGLAS` con los selectores:
  - **Contorno entero** (respeta el `border-radius`): botones con borde (`.btn` sin `--lleno`, `.btn-luz`, `.sonido`), `.aviso`, `.audio` (tarjeta "Hay que oírlo"), `.opcion`, `.espacio`, `.formulario`, el botón de cerrar del diálogo, `.postit--vacio` (punteado) y los círculos de `.icono-cara`.
  - **Campos del formulario** (`input`, `select`, `textarea`): como no admiten un SVG adentro, el trazo va en su contenedor (`.campo`), encima del campo. Al enfocarlos cambia el color igual que antes.
  - **El "+" de la FAQ**: el círculo es un `::after`; su borde se oculta y el círculo se dibuja en el `<summary>`, leyendo tamaño, posición y color del `::after`.
  - **Línea vertical** de "La misma frase" (`.frase-caja .linea`): ver abajo.
  - **Separadores**: borde de abajo del nav, `.fecha`, `.requisitos li`, las líneas de la FAQ (se redibujan al abrir y cerrar), el pie y el subrayado de "Escribir el mío".
- **Cómo funciona:** el borde CSS queda en su lugar (no cambia ningún tamaño) pero invisible, con `border-image: linear-gradient(transparent, transparent) 1` en la clase `.mano`. Encima va un SVG (`.mano-trazo`) del tamaño del elemento. El color y el grosor se leen del borde CSS; si el borde es `currentColor`, el trazo también, así que sigue los cambios de fondo del recorrido. Se redibuja con `ResizeObserver` y al pasar el mouse, enfocar o tildar (para `:hover` y `:checked`).
- Sin JS se ven los bordes de siempre.
- **Quedaron como estaban:** el punto de cada `.opcion` (pseudo-elemento chico), el marco de la foto (`.foto`), la línea punteada entre post-its de Formato y los contornos de foco del teclado (accesibilidad).
- La guía del recorrido también quedó con una sola línea (se sacó la línea fina de atrás). El dibujo del 06 conserva su contorno doble.

## Línea vertical de "La misma frase": se dibuja arriba↔abajo (6/12)

- Antes crecía y se recogía con `scaleY`. Ahora es un trazo a mano (`.mano-barra`, `pathLength="1"`) que **se dibuja y se borra con `stroke-dashoffset`**.
- **Alterna el sentido por paso:** 01, 03 y 05 se dibujan de arriba hacia abajo (`data-linea="baja"`); 02 y 04, de abajo hacia arriba (`"sube"`). Cada una se borra en el mismo sentido en que se dibujó (la cola sigue a la punta), así que la línea parece ir y volver. `main.js` pone `data-linea` en `.frase-caja` al armar cada frase.
- Valores de `stroke-dashoffset` (con `stroke-dasharray: 1 1`): visible = 0; "baja" entra desde 1 y sale hacia −1; "sube" entra desde −1 y sale hacia 1.

## Esquinas más chicas: un solo radio de 8px (6/12)

- Nueva variable `--esquina: 8px` en `:root`. La usan **todos** los rectángulos redondeados: botones y botón de sonido (antes píldora, 999px), campos del formulario (antes píldora; el textarea, 18px), tarjetas (`.aviso`, `.espacio`, `.formulario`, `.opcion`, `.audio`, `.form__ok`, el diálogo: antes 14–28px), fotos (`.foto`, `.persona .foto`: antes 28–36px) y los post-its de Formato (`.paso`: antes 6px).
- **Siguen redondos** (50%): el play, el "+" de la FAQ, el botón de cerrar, los íconos de la rueda de Espacios, los puntitos y los radios del formulario.
- El marcador amarillo del texto (`.resaltado`) queda en 6px.
- Ojo: `--radio` ya existía (es el radio 3D del cilindro y de la rueda), por eso la variable nueva se llama `--esquina`.
- Los trazos a mano alzada leen el radio del CSS, así que se adaptaron solos.

## Estela que sigue al cursor (prueba artística, 6/12)

- `estela.js` (se carga último). Una estela suave con todos los colores de la paleta fundidos (amarillo, rosa, violeta, verde) **sigue al cursor por toda la página**. Dónde se ve depende del fondo:
  - **Hero:** solo **a través de las letras** de "¿Cómo oye quien no oye?". La frase es la máscara que revela el movimiento de atrás (`MASCARAS`).
  - **Secciones de fondo claro** (`.fondo-crema`: Voces, Espacios, Quiénes somos): se ve **entera**, por detrás del contenido (`FONDOS`).
  - **Secciones de otro color:** no se ve. Al llegar al borde de una sección clara se funde (máscara de degradé de 18vh arriba y abajo) y pasa por debajo de la sección siguiente. Si una sección clara cambia de color (Voces "apagada" a negro), la estela se apaga con un fundido de 0,8 s.
- **Cómo:**
  - Hero: el título lleva `.estela-texto` (`background-clip: text` + `-webkit-text-fill-color: transparent`) y su color de siempre en `--estela-base`. Su `background-image` son degradés radiales (uno cada dos puntos de la cola) que se reubican cada cuadro.
  - Secciones claras: el script agrega `<div class="estela-fondo"><canvas></canvas></div>` como primer hijo (absoluto, `inset: 0`, `overflow: hidden`, `z-index: 0`) y sube el resto de los hijos a `z-index: 1`. El canvas mide **lo que la pantalla, no lo que la sección**, se dibuja a media resolución (`RESOLUCION`) y es **`position: sticky; top: 0`** dentro de la capa (que usa `overflow: clip`; con `hidden` el sticky no funciona). Así lo sostiene el navegador al scrollear. Una versión anterior lo corría con `transform` desde JS en cada cuadro: el navegador scrolleaba primero y el script lo corregía después, y la estela rebotaba al scrollear (sobre todo con la rueda de Espacios girando). El script calcula dónde quedó el canvas (`origen`) y dibuja relativo a eso. El fundido hacia los bordes de la sección se hace en el mismo canvas (`destination-in`, `FUNDIDO`).
  - **Rendimiento:** la primera versión ponía los degradés como `background-image` de una capa del alto de toda la sección (hasta 2000 px) con `mask-image`, y se repintaba entera en cada cuadro: eso hacía lagear la web. Con el canvas del tamaño de la pantalla, cada cuadro cuesta ~0,3 ms de JS y el repintado es chico. Además, el color de fondo de la sección (para apagarla en Voces "apagada") se consulta cada 15 cuadros, y las medidas se leen todas juntas antes de dibujar.
- **Movimiento:** la cabeza persigue al cursor despacio (`SEGUIR`). La cola es el camino de los últimos `PUNTOS` × `SEPARACION` cuadros, con un círculo cada `PASO` px sobre ese camino (así siempre se pisan y nunca se ven círculos sueltos). `RADIO_FONDO` es el tamaño sobre fondo claro.
- **Scroll:** la estela vive en coordenadas del **contenido**. En el flujo normal es la página: si el mouse queda quieto y solo se scrollea, la estela lo sigue y la cola queda atrás (bajando se inclina hacia arriba). Pero mientras una **escena fija** (`position: sticky`: la rueda de Espacios, el hilo de "Cómo es", el recorrido) está clavada, el scroll no mueve nada en pantalla, así que tampoco arrastra la estela (antes en Espacios la estela se iba para arriba mientras giraba la rueda). `estela.js` lista los elementos sticky al cargar y, cada cuadro, solo suma el scroll a `contenidoY` si ninguno está clavado. En saltos grandes (un link del menú) la estela viaja con la pantalla en vez de cruzar la página estirada. Scrollear cuenta como movimiento (no la manda a deambular).
- Solo se pinta lo que está en pantalla (`IntersectionObserver`). En Next.js alcanza un `useEffect` con este loop sobre refs del título y de las secciones claras.

## Sección "Un minuto y medio para probarla" eliminada (7/12)

- Se sacó la sección `#muestra` ("Muy pronto · Un minuto y medio para probarla", con el botón deshabilitado "Escuchar la muestra"). Después del recorrido viene directo Voces. También se borraron sus estilos (`.muestra__acciones`).

## Traspaso del negro al crema entre el recorrido y Voces (7/12)

- Entre `#recorrido` (que deja ver el negro `--noche` del body) y `#voces` (crema) había un corte seco. Ahora **todo el fondo cambia de color parejo** con el scroll, sin degradé visible: mientras el borde de arriba de Voces sube desde el pie de la pantalla hasta el 15 % de su altura, el body (detrás del recorrido) y Voces pasan juntos de `--noche` a `--crema`, y el texto de Voces de crema a `--petroleo`.
- **Cómo:** una capa fija `.traspaso-capa` (`position: fixed; inset: 0; z-index: -1`, fondo crema) detrás de todo el contenido. `main.js` (bloque "Traspaso negro → crema") calcula `t` de 0 a 1 según dónde está el borde de arriba de Voces (de `DESDE` = pie de la pantalla a `HASTA` = 15 % de la altura), le aplica una curva suave y lo pone como **opacidad** de la capa. Mientras dura (`body.traspaso`), Voces deja su fondo transparente para que se vea la capa. El texto de Voces pasa de crema a petróleo **una sola vez**, al cruzar la mitad (`body.traspaso--claro`, transición de 0,4 s).
- **Por qué así:** la primera versión cambiaba el `background` del body y de Voces con `color-mix` en cada cuadro de scroll, lo que obligaba a repintar toda la pantalla y hacía que el scroll se sintiera trabado y más rápido en esa zona. Cambiar solo la opacidad de una capa lo resuelve la placa de video sin repintar, así el scroll mantiene el mismo peso que en el resto de la página.
- `estela.js` considera "claro" el fondo transparente de Voces mientras dura el traspaso, si ya pasó la mitad.

## "Vivila, llevala o hacela llegar": tres fichas (7/12)

- Reemplaza la estructura anterior (lista de opciones con radio a la izquierda + un formulario único a la derecha). Ahora son **tres fichas verticales iguales y equidistantes, al corte**: `.fichas` está fuera del `.contenedor` y ocupa todo el ancho de la pantalla, grilla de 3 columnas con **6 px** de separación; cada `.ficha` mide el alto de la pantalla menos la barra de navegación (mínimo 600 px; en el diálogo, 600 px fijos), una por opción, cada una de un color de la paleta: **amarillo** (Llevarla a mi espacio), **verde** (Avisarme cuando haya función), **rosa** (Presentarla en mi trabajo).
- **Frente:** número, título grande y la descripción de la opción. **Dorso:** el formulario de esa opción. Cada ficha es su propio `<form data-form>` con un `<input type="hidden" name="intencion">`, así ya no hace falta elegir con radios.
  - Llevarla: nombre, email, ciudad, tipo de espacio, organización → "Quiero coordinar una función".
  - Avisarme: nombre, email, ciudad, vínculo con la hipoacusia (opcional) → "Avisame".
  - Presentarla: nombre, email, ciudad, organización → "Quiero presentarla".
  - Se sacó "¿Por qué querés llevarla?" (opcional) para que el dorso entre en la ficha.
- **Animación (sin giro):** la ficha queda quieta; al abrirse, los textos del frente se van (suben 18 px, se desvanecen y se desenfocan apenas) uno tras otro, y los del formulario aparecen igual pero desde abajo, también escalonados (`--i` por `nth-child`, 50 ms entre cada uno). Al cerrarse hace lo inverso. Todo con `transition` de CSS sobre `opacity`, `transform` y `filter`. Las dos caras (`.ficha__frente` y `.ficha__dorso`) están superpuestas; el dorso cerrado tiene `visibility: hidden`, así sus campos no reciben foco con Tab. Se abre con `:hover`, y queda abierta mientras haya un campo con foco (`:focus-within`), así no se cierra si el mouse se sale mientras se escribe. (Una primera versión giraba la ficha en 3D; Beltrán la descartó.)
- **Las otras dos:** se probó desenfocar apenas las otras dos fichas mientras una está abierta; Beltrán lo sacó. Las tres quedan siempre nítidas (el desenfoque leve de los textos al entrar y salir sí queda).
  - **Celular:** tocar el frente la abre (`.dada-vuelta`, en `main.js`); tocar afuera la cierra. En pantallas angostas las fichas se apilan en una columna, también al corte y con 6 px entre ellas.
  - **Teclado:** la ficha tiene `tabindex="0"`; Enter o espacio la abre y lleva al primer campo.
  - El botón "Anotarme" (sala sin buen sonido) scrollea a la sección, abre la ficha "Avisarme" y pone el foco en su primer campo.
  - El diálogo "Llevarla a mi espacio" copia todo el contenido de `#sumate` (antes copiaba solo `.contenedor`; las fichas ahora están fuera), así que también muestra las tres fichas.
  - En el dorso, el formulario queda centrado en la ficha (máx. 420 px de ancho) con el botón justo debajo de los campos.
- Los campos llevan el borde a mano alzada (`mano-alzada.js`), en color oscuro sobre el color de la ficha. Se sacaron de `mano-alzada.js` las reglas de `.opcion` y `.formulario`, y del CSS los estilos viejos (`.sumate__grilla`, `.opciones`, `.opcion`, `.formulario`).

## "Lo que necesita la sala" + "Preguntas frecuentes" en una sola sección (7/12)

- Se unieron en `#sala` y **entran en una pantalla** en compu (unos 790 px de alto a 1440 × 900; antes eran dos secciones y después una de 1430 px). La `<section id="preguntas">` ya no existe: `id="preguntas"` está ahora en la columna "Otras preguntas" (`.sala__preguntas`, con `scroll-margin-top`), así el link "Preguntas" de la barra sigue funcionando.
- **Arriba** (`.sala__arriba`, 2 columnas): título "Lo que necesita la sala" + bajada "Oscuridad, pantalla y buen sonido. Todo lo demás lo llevamos nosotros." a la izquierda; las **dos cifras** a la derecha.
- **Abajo** (`.sala__cuerpo`, 3 columnas `.sala__col`, cada una con su línea a mano alzada arriba): **Lo que tiene que tener** (los 4 requisitos) → **Lo que llevamos nosotros** + recuadro **"¿Tu sala no tiene buen sonido?"** → **Otras preguntas** (acordeón).
- Dónde quedó cada dato (nada se perdió, nada se repite):
  - "¿Cuánto dura?" → cifra **1 hora** (17 min a oscuras + 40 de conversación).
  - "¿Para cuántas personas?" → cifra **15 a 300** (todas dentro del alcance del estéreo).
  - "¿Qué necesito?" → la lista de requisitos y "Lo que llevamos nosotros".
  - "¿Y si no tiene buen sonido?" → el recuadro con el botón "Anotarme".
  - En el acordeón quedan solo las 3 que no son de la sala: ¿Es para personas sin pérdida auditiva?, ¿Cuánto cuesta?, ¿La hacen fuera de Buenos Aires?
- Para que entre se achicaron dentro de esta sección: padding vertical, cifras (máx. 56 px), requisitos (12 px entre ítems, texto 16 px), recuadro del aviso (padding 24 px) y el acordeón (pregunta 17 px). Por debajo de 1000 px todo va en una columna; en celular las dos cifras siguen lado a lado.
- `.cifra` y `.sala__col` llevan la línea superior a mano alzada (regla "arriba" de `mano-alzada.js`).
- **Fondo negro:** `#sala` pasó de `fondo-panel` (gris azulado) a `fondo-noche`. El recuadro "¿Tu sala no tiene buen sonido?" ahora usa `--panel` de fondo (antes `--noche`) para separarse del negro.

## Orden del final de la página (7/12)

- Ahora "Vivila, llevala o hacela llegar" (`#sumate`, las fichas) va **antes** que "Quiénes somos" (`#equipo`). Orden: … → La sala → Fichas → Quiénes somos → Cierre. Solo se movieron los bloques en el HTML; no cambia nada del CSS ni del JS.

## "Cómo es" con fondo crema (7/12)

- `#formato` ("Una hora que cambia cómo nos escuchamos") pasó de `fondo-noche` a `fondo-crema`. Queda Voces → Cómo es → Dónde, las tres en crema.
- El hilo punteado ahora es color `--petroleo` (antes amarillo, que no se veía sobre crema) y la sombra de las fichas bajó de .55 a .3. Las fichas de colores y las chinches amarillas no cambian.
- Por ser `fondo-crema`, la estela del cursor ahora también se ve en esta sección (`estela.js` toma todas las `.fondo-crema`).
- **Unión entre secciones claras:** cada sección crema tiene su propio canvas de estela, que se funde arriba y abajo. Con dos secciones crema pegadas, los dos fundidos dejaban una franja visible en la unión. Ahora `estela.js` no funde el borde cuando del otro lado hay otra sección clara pegada (compara los `getBoundingClientRect` de las superficies visibles, tolerancia 2 px): la estela pasa de corrido de una a otra. Hacia secciones oscuras se sigue fundiendo igual.
- **El hilo va de borde a borde de la pantalla:** antes arrancaba 70 px antes de la chinche 01 y terminaba 70 px después de la 04. Ahora entra desde el borde izquierdo de la pantalla (como si ya viniera viajando), cuelga hasta la 01 y, después de la 04, cuelga de nuevo y sale por el borde derecho. En `main.js` (`dibujarHilo`) `xIni`/`xFin` se calculan con `getBoundingClientRect` de la fila, divididos por la escala de `--encaje`; el `rect` del `clipPath` ahora arranca en `xIni` (antes en 0, que cortaba lo que estaba a la izquierda de la fila). El `viewBox` del SVG usa `offsetWidth/offsetHeight` de la fila (sin escala). `.formato { overflow-x: clip }` evita scroll horizontal (con `clip` el `sticky` sigue funcionando). Como el hilo ahora recorre más, la primera chinche aparece un poco más tarde en el scroll.

## Rueda de "Dónde": círculos sin contorno (7/12)

- Se sacó el contorno a mano alzada que rodeaba cada círculo de ícono (`.icono-cara`): ya no está en la regla "caja" de `mano-alzada.js` y se le quitó el `border` CSS. Queda solo el círculo blanco con su sombra.

## Traspasos claro ↔ oscuro en toda la página (7/12)

- El fundido parejo que había antes de Voces (toda la pantalla cambia de negro a crema con el scroll, sin degradé) ahora pasa en **cada** cambio de fondo claro/oscuro: Recorrido → Voces, Dónde → La sala, Fichas → Quiénes somos y Quiénes somos → Cierre.
- Reemplaza al bloque viejo de `main.js` (que era solo para Voces). Los cruces se detectan solos: secciones `.fondo-crema` / `.fondo-noche` / `.fondo-panel` seguidas (pegadas, tolerancia 2 px) con distinta luminosidad. Si la de arriba no está pegada (Voces, que viene después del recorrido), la de arriba es el fondo del body.
- Dos capas fijas detrás del contenido: `.traspaso-base` (z-index -2, color de la sección de arriba, opacidad 1) y `.traspaso-capa` (z-index -1, color de la de abajo, opacidad 0→1 mientras el borde de arriba de la de abajo va del 100 % al 15 % de la pantalla, con *smoothstep*). Solo cambian opacidades: no se repinta y el scroll queda igual de fluido.
- Mientras dura, las dos secciones llevan `.traspaso-transparente` (fondo transparente) y su texto cambia una sola vez, a mitad de camino (`.tinta-crema` / `.tinta-oscura`, transición de 0,4 s). `body.traspaso--claro` lo sigue leyendo `estela.js` para saber si la estela se ve.
- Si la página termina antes de que la sección de abajo llegue al 15 % (el Cierre es corto), el cambio se completa justo al final del scroll.
- Ojo al portarlo: si no hay ningún cruce en pantalla, `traspaso()` tiene que salir antes de leer el cruce (`if (!c) return`). En una primera versión faltaba y, al cargar la página arriba de todo, tiraba un error que cortaba el resto de `main.js` (la rueda de "Dónde" dejaba sus textos encimados).
- Ojo 2: el color de cada capa sale de la **clase** de la sección (`fondo-crema` → `var(--crema)`, etc.), no de `getComputedStyle`. Leerlo en vivo fallaba: si la página cargaba o cambiaba de tamaño en medio del traspaso, Voces estaba en plena transición de su fondo (`.voces { transition: background .8s }`), se leía un color casi transparente y la pantalla quedaba negra con el texto oscuro.
- Ojo 3: al terminar el traspaso (la sección de abajo llega arriba de todo) las secciones recuperan su fondo **sin transición** (`style.transition = "none"`, se saca la clase, reflow, se restaura). Si no, `.voces { transition: background .8s }` la hacía pasar un instante por transparente con la capa ya apagada: se veía un latigazo blanco → negro → blanco.
- Ojo 4: el cruce se **prepara media pantalla antes** de que la sección de abajo asome (fondo ya transparente, capa en 0) y se **suelta media pantalla después** de que llega arriba (capa en 1). Si se activa justo en el borde, con el scroll rápido el navegador dibuja un cuadro con la sección todavía opaca (el scroll va un cuadro adelante del JS) y se ve un destello. Si hay dos cruces en ese rango, gana el que tiene el borde más cerca de la pantalla. Los extremos (0 y 1) siempre se aplican exactos (antes la capa podía quedar en 0,998).
- CSS: se sacaron las reglas `body.traspaso .voces …`; quedan `.traspaso-capa`, `.traspaso-base`, `.traspaso-transparente`, `.tinta-crema`, `.tinta-oscura`.

## Links de la barra: la sección arranca de cero (7/12)

- Antes, al tocar una sección en la barra (o el logo, o "Empezar el recorrido"), el scroll suave del navegador pasaba a toda velocidad por las secciones del medio y, al llegar, las animaciones que siguen al scroll con suavizado (post-its de Voces, cilindro del 06, hilo de "Cómo es", rueda de "Dónde") todavía se estaban acomodando: se veían rebobinar.
- Ahora (`main.js`, al final): el click hace un **salto instantáneo a 0,6 pantallas antes** de la sección, con la bandera `saltando = true` todas esas animaciones se ponen al día en el mismo cuadro (factor de suavizado 1), y a los dos cuadros baja **suave el último tramo**. Así la sección siempre arranca desde su estado inicial y su animación se ve entera. Si ya estás cerca y arriba de la sección, no salta: baja suave directo.
- Respeta `scroll-padding-top` (la barra) y el `scroll-margin-top` del destino; actualiza el `#hash` con `history.pushState`. Con "reducir movimiento" va directo, sin animación. Los links `[data-ir]` del indicador del recorrido y los `href="#"` no se tocan.
- En Next.js: si los links usan `<Link href="#…">`, conviene interceptarlos igual (o un `onClick` propio) para que no use el scroll suave del navegador.

## Granulado, diálogo, mobile y limpieza (7/12)

- **Granulado general** (`styles.css`, `body::after`): una capa fija encima de toda la web (`z-index: 9000`, `pointer-events: none`) con ruido SVG (`feTurbulence`) en data-URI, gris con contraste alto y `opacity: .07`. Va sin `mix-blend-mode` a propósito: en celulares el blend obliga a recomponer toda la pantalla en cada cuadro (con el video, la estela y las escenas fijas se nota). Para hacerlo más o menos fuerte, tocar solo `opacity`. En Next.js puede ir igual en el CSS global.
- **Diálogo "Llevarla a mi espacio"**: las tres fichas ahora entran enteras (frente y formulario) sin scroll en 1440×900. El diálogo es más ancho (1180px). Las fichas tienen un alto que se adapta a la ventana (`clamp(490px, 100svh − 280px, 540px)`). La letra del título se mide por el ancho de la ficha (`container-type: inline-size` + `cqi`), no por el de la pantalla, que era lo que hacía que "Presentarla" se saliera. El formulario del diálogo es más compacto (campos con menos padding).
- **Mobile**:
  - Las fichas de "Vivila, llevala…" miden 620px una abajo de otra; antes ocupaba cada una una pantalla entera.
  - La pista dice "Tocá para completar" en pantallas táctiles, detectado con `(hover: none)`.
  - La rueda de "Dónde" tiene un **tramo de descanso** por ícono: gira solo en el 40 % central entre uno y otro. Con la inercia del scroll en celular quedaba seguido frenada a mitad de giro, con los textos borrosos. Aplica también en compu.
- **Limpieza** de código de versiones anteriores que ya no se usaba:
  - CSS de "Quién facilita", de la grilla vieja de "Dónde" (`.espacio`, `.espacios__grilla`), de `.paso-r`/`.paso-r__grilla`, de las frases por clase (`.frase--conductiva` etc. + `@keyframes vaivien`, reemplazadas por `.frase--morph[data-estado]`), de `.interior`, `.oirlo`, `.hero__texto` y una regla duplicada de `.hero .contenedor`.
  - JS: el observador de `section[data-fondo]`, que no tenía secciones, y el fallback `.formulario` del envío de formularios.

## Ajustes de texto (10/12)

- **Voces**: en cada post-it va en negrita (`<strong>`) la frase clave: "lloré al entender", "la primera vez que siento que tuvo voz", "debería llevarse a los colegios", "entender mucho mejor", "normalicé durante tantos años".
- **Cómo es**: se sacó la nota final "Está pensada para personas oyentes…". El aire que dejaba ahora es `padding-bottom` de `.formato`.
- **Preguntas**: "¿Es para personas oyentes?" pasa a "¿Es para personas sin pérdida auditiva?". La idea es no decir más "personas oyentes".
- **Dónde**: el texto del beneficio ya no nombra "la Recursera".
- **Quiénes somos**: se sacó la bajada "Valentino y Beltrán la crearon juntos…".

## Pendientes

- El link real de Instagram en "Escribir el mío".
- El audio del paso 07.
- Conectar el formulario, que en el prototipo no envía datos.
- Fotos y bios definitivas de Valentino y Beltrán en "Quiénes somos".
