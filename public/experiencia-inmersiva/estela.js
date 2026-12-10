/* =========================================================
   Estela de colores que sigue al cursor (prueba artística)
   Una estela suave, con todos los colores de la paleta fundidos entre sí,
   sigue al cursor por toda la página. Dónde se ve:
   - Hero: solo a través de las letras de "¿Cómo oye quien no oye?"
     (la frase es la máscara que revela el movimiento de atrás).
   - Secciones de fondo claro: entera, por detrás del contenido. Al pasar a
     una sección de otro color se funde y queda por debajo (no se ve).
   Cómo:
   - Hero: el fondo del título es la estela (degradés radiales en CSS),
     recortado a las letras con background-clip: text.
   - Secciones claras: un <canvas> del tamaño de la PANTALLA (no de la
     sección), a media resolución, sticky dentro de la sección (lo sostiene el
     navegador al scrollear, sin saltos). Es liviano: se dibuja solo lo que se ve.
   La estela vive en coordenadas de la página: al scrollear con el mouse
   quieto, la cola queda atrás (bajando se inclina hacia arriba).
   En pantallas táctiles (sin cursor) o si el cursor se queda quieto un
   rato, la estela deambula sola. Con "reducir movimiento" queda quieta.
   ========================================================= */
(() => {
  const MASCARAS = ".hero__titulo";   // la estela se ve a través de sus letras
  const FONDOS = ".fondo-crema";      // la estela se ve entera, detrás del contenido
  const PALETA = ["#F5B800", "#F44475", "#B462CC", "#1DB97B", "#61CEA2", "#FFC001"].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const PUNTOS = 14;        // largo de la cola: PUNTOS × SEPARACION cuadros de recorrido
  const SEPARACION = 9;
  const PASO = 12;          // px entre círculo y círculo de la cola: siempre se pisan, nunca se ven separados
  const MAX_CIRCULOS = 48;  // tope de círculos por cuadro
  const SEGUIR = 0.03;      // qué tan rápido la cabeza alcanza al cursor (0–1, menos = más lenta)
  const QUIETO = 4000;      // ms sin mover el cursor para que empiece a deambular sola
  const RADIO_FONDO = 85;   // radio de la cabeza sobre fondo claro (px)
  const RESOLUCION = 0.5;   // el canvas se dibuja a media resolución (igual es todo difuso)
  const FUNDIDO = 0.18;     // alto del fundido en los bordes de la sección (fracción de pantalla)

  const mezcla = u => {
    const n = PALETA.length, x = ((u % n) + n) % n, i = Math.floor(x), t = x - i;
    const a = PALETA[i], b = PALETA[(i + 1) % n], s = t * t * (3 - 2 * t);
    return a.map((v, k) => Math.round(v + (b[k] - v) * s));
  };

  const superficies = [];

  document.querySelectorAll(MASCARAS).forEach(el => {
    el.style.setProperty("--estela-base", getComputedStyle(el).color);
    el.classList.add("estela-texto");
    superficies.push({ el, tipo: "mascara", visible: false });
  });

  document.querySelectorAll(FONDOS).forEach(sec => {
    if (getComputedStyle(sec).position === "static") sec.style.position = "relative";
    // El contenido va por encima de la capa de la estela
    [...sec.children].forEach(h => {
      const cs = getComputedStyle(h);
      if (cs.position === "static") h.style.position = "relative";
      if (cs.zIndex === "auto") h.style.zIndex = "1";
    });
    const capa = document.createElement("div");
    capa.className = "estela-fondo";
    capa.setAttribute("aria-hidden", "true");
    const lienzo = document.createElement("canvas");
    capa.append(lienzo);
    sec.prepend(capa);
    superficies.push({ el: capa, sec, lienzo, ctx: lienzo.getContext("2d"), tipo: "fondo", visible: false, claro: true, sucio: false });
  });
  if (!superficies.length) return;

  const io = new IntersectionObserver(es => es.forEach(e => {
    const s = superficies.find(x => (x.sec || x.el) === e.target);
    if (s) s.visible = e.isIntersecting;
  }));
  superficies.forEach(s => io.observe(s.sec || s.el));

  // ¿El fondo de la sección es claro ahora? (Voces se apaga a negro)
  const esClaro = sec => {
    const m = getComputedStyle(sec).backgroundColor.match(/[\d.]+/g);
    if (!m) return false;
    const [r, g, b, alfa = 1] = m.map(Number);
    // Fondo transparente = está en el traspaso negro → crema (main.js): vale la capa
    if (alfa === 0) return document.body.classList.contains("traspaso--claro");
    return (0.299 * r + 0.587 * g + 0.114 * b) > 170;
  };

  // Tamaño de los canvas = ancho de la sección × alto de la pantalla
  const medir = () => superficies.forEach(s => {
    if (s.tipo !== "fondo") return;
    const w = s.sec.clientWidth, h = innerHeight;
    s.ancho = w; s.alto = h;
    s.lienzo.width = Math.ceil(w * RESOLUCION); s.lienzo.height = Math.ceil(h * RESOLUCION);
    s.lienzo.style.width = w + "px"; s.lienzo.style.height = h + "px";
  });
  medir();
  addEventListener("resize", medir);

  // La estela vive en coordenadas del CONTENIDO: se mueve con lo que se ve.
  // En el flujo normal eso es la página (al scrollear con el mouse quieto la
  // cola queda atrás). Pero en las escenas fijas (position: sticky, p. ej. la
  // rueda de Espacios o los post-its de Voces) el scroll no mueve nada en
  // pantalla, así que tampoco debe arrastrar la estela.
  let contenidoY = scrollY, scrollAnterior = scrollY;
  const fijas = [...document.querySelectorAll("body *")]
    .filter(el => !el.closest(".estela-fondo") && getComputedStyle(el).position === "sticky")   // el canvas propio no cuenta
    .map(el => ({ el, arriba: () => parseFloat(getComputedStyle(el).top) || 0 }));
  fijas.forEach(f => { f.tope = f.arriba(); });
  addEventListener("resize", () => fijas.forEach(f => { f.tope = f.arriba(); }));
  const hayEscenaFija = () => fijas.some(({ el, tope }) => {
    const r = el.getBoundingClientRect();
    if (Math.abs(r.top - tope) > 1 || r.bottom <= 0 || r.top >= innerHeight) return false;
    const pr = el.parentElement.getBoundingClientRect();
    return pr.top < tope - 1 && pr.bottom > r.bottom + 1;   // clavada: el padre sigue de largo
  });
  const seguirScroll = () => {
    const dy = scrollY - scrollAnterior;
    scrollAnterior = scrollY;
    if (!dy || hayEscenaFija()) return;
    contenidoY += dy;
    // Salto grande (un link del menú, volver arriba): la estela viaja con la
    // pantalla en vez de cruzar media página estirada
    if (Math.abs(dy) > innerHeight * 0.5) {
      cabeza = [cabeza[0], cabeza[1] + dy];
      historia.forEach(p => { p[1] += dy; });
    }
  };
  const pagina = ([x, y]) => [x + scrollX, y + contenidoY];

  // Cursor (en coordenadas de la ventana)
  let cursor = null, ultimoMovimiento = -Infinity;
  addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    cursor = [e.clientX, e.clientY];
    ultimoMovimiento = performance.now();
  }, { passive: true });
  // Scrollear con el mouse quieto también cuenta como mover el cursor
  addEventListener("scroll", () => { if (cursor) ultimoMovimiento = performance.now(); }, { passive: true });

  // Sin cursor: la estela deambula sola, por el título del hero si está a la vista
  const deambular = seg => {
    const t = superficies.find(x => x.visible && x.tipo === "mascara");
    const r = t ? t.el.getBoundingClientRect() : { left: innerWidth * .2, top: innerHeight * .25, width: innerWidth * .6, height: innerHeight * .5 };
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    return [cx + r.width * 0.6 * Math.sin(seg * 0.45), cy + r.height * 0.7 * Math.sin(seg * 0.8 + 1)];
  };

  let cabeza = pagina([innerWidth / 2, innerHeight / 2]);
  const historia = [];

  // La cola: se recorre el camino de la cabeza hacia atrás y se pone un
  // círculo cada PASO px, así quedan pegados aunque el cursor vaya rápido.
  const armarCola = () => {
    const cola = [historia[historia.length - 1]];
    let falta = PASO;
    for (let i = historia.length - 1; i > 0 && cola.length < MAX_CIRCULOS; i--) {
      let [ax, ay] = historia[i];
      const [bx, by] = historia[i - 1];
      let d = Math.hypot(bx - ax, by - ay);
      while (d >= falta && cola.length < MAX_CIRCULOS) {
        const t = falta / d;
        ax += (bx - ax) * t; ay += (by - ay) * t;
        cola.push([ax, ay]);
        d -= falta; falta = PASO;
      }
      falta -= d;
    }
    return cola;
  };

  let cuadros = 0;
  const pintar = seg => {
    const cola = armarCola();
    const N = Math.max(cola.length, 8);
    const sx = scrollX, sy = contenidoY;
    const revisarColor = cuadros++ % 15 === 0;   // getComputedStyle cada tanto, no en cada cuadro

    // 1) leer todas las medidas juntas (evita forzar el layout varias veces)
    const activas = superficies.filter(s => s.visible);
    const rects = activas.map(s => (s.sec || s.el).getBoundingClientRect());

    // 2) dibujar
    activas.forEach((s, j) => {
      const r = rects[j];
      if (s.tipo === "mascara") {
        // Título del hero: degradés CSS recortados a las letras (una de cada dos posiciones alcanza)
        const R = Math.max(35, Math.min(80, r.height * 0.32));
        const capas = [];
        for (let k = 0; k < cola.length; k += 2) {
          const p = cola[k], v = 1 - k / N;
          const [cr, cg, cb] = mezcla(k / N * 4 + seg * 0.3);
          const rad = Math.round(R * (0.45 + 0.55 * v));
          const a = (0.28 + 0.55 * v).toFixed(2);
          capas.push(`radial-gradient(circle ${rad}px at ${Math.round(p[0] - sx - r.left)}px ${Math.round(p[1] - sy - r.top)}px, rgba(${cr},${cg},${cb},${a}), rgba(${cr},${cg},${cb},0))`);
        }
        capas.push("linear-gradient(var(--estela-base), var(--estela-base))");
        s.el.style.backgroundImage = capas.join(",");
        return;
      }

      // Sección clara: canvas del alto de la pantalla, corrido hasta donde se ve
      if (revisarColor) {
        s.claro = esClaro(s.sec);
        s.el.classList.toggle("prendida", s.claro);
      }
      const ctx = s.ctx, E = RESOLUCION;
      // El canvas es sticky (lo ubica el navegador, sin retraso): queda pegado
      // arriba de la pantalla mientras la sección la cubre, y en los bordes se
      // apoya en el borde de la sección. "origen" = dónde está su borde de arriba.
      const origen = r.top >= 0 ? r.top : Math.min(0, r.bottom - s.alto);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, s.lienzo.width, s.lienzo.height);
      if (!s.claro) return;
      ctx.setTransform(E, 0, 0, E, 0, 0);
      for (let k = cola.length - 1; k >= 0; k--) {   // de la punta a la cabeza: la cabeza queda arriba
        const p = cola[k], v = 1 - k / N;
        const x = p[0] - sx - r.left, y = p[1] - sy - origen;   // coordenadas del canvas
        const rad = RADIO_FONDO * (0.45 + 0.55 * v);
        if (y < -rad || y > s.alto + rad) continue;
        const [cr, cg, cb] = mezcla(k / N * 4 + seg * 0.3);
        const a = 0.18 + 0.55 * v;
        const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
        g.addColorStop(0, `rgba(${cr},${cg},${cb},${a})`);
        g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      // Fundido hacia los bordes de la sección (arriba y abajo). Si del otro
      // lado del borde hay otra sección clara, ese borde NO se funde: la
      // estela sigue de corrido por las dos y no se nota la unión.
      const pegada = borde => activas.some((o, i) => o !== s && o.tipo === "fondo" && o.claro &&
        Math.abs((borde === "arriba" ? rects[i].bottom - r.top : rects[i].top - r.bottom)) < 2);
      const fArriba = !pegada("arriba"), fAbajo = !pegada("abajo");
      const F = innerHeight * FUNDIDO, arriba = r.top - origen, abajo = r.bottom - origen;
      if ((fArriba && arriba + F > 0) || (fAbajo && abajo - F < s.alto)) {
        ctx.globalCompositeOperation = "destination-in";
        const g = ctx.createLinearGradient(0, arriba, 0, abajo);
        const alto = Math.max(1, abajo - arriba), f = Math.min(0.5, F / alto);
        g.addColorStop(0, fArriba ? "rgba(0,0,0,0)" : "#000"); g.addColorStop(f, "#000");
        g.addColorStop(1 - f, "#000"); g.addColorStop(1, fAbajo ? "rgba(0,0,0,0)" : "#000");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s.ancho, s.alto);
      }
    });
  };

  if (reducido) {
    // Quieta: una cola fija cruzando el centro de la pantalla
    const quieta = () => {
      seguirScroll();
      historia.length = 0;
      for (let k = 0; k <= PUNTOS * SEPARACION; k++) historia.push(pagina([innerWidth * (0.8 - k / (PUNTOS * SEPARACION) * 0.6), innerHeight / 2]));
      superficies.forEach(s => { const v = s.visible; s.visible = true; pintar(0); s.visible = v; });
    };
    document.fonts?.ready.then(quieta);
    addEventListener("scroll", quieta, { passive: true });
    return;
  }

  const t0 = performance.now();
  const cuadro = ahora => {
    requestAnimationFrame(cuadro);
    const seg = (ahora - t0) / 1000;
    seguirScroll();
    const objetivo = pagina(cursor && ahora - ultimoMovimiento < QUIETO ? cursor : deambular(seg));
    cabeza = [cabeza[0] + (objetivo[0] - cabeza[0]) * SEGUIR, cabeza[1] + (objetivo[1] - cabeza[1]) * SEGUIR];
    historia.push(cabeza);
    if (historia.length > PUNTOS * SEPARACION + 1) historia.shift();
    if (superficies.some(s => s.visible)) pintar(seg);
  };
  requestAnimationFrame(cuadro);
})();
