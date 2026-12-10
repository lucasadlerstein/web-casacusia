/* Casacusia · Experiencia inmersiva — lógica de la página */
(() => {
  const FRASE = "¿Pasás a buscarme el sábado a las siete?";
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // true durante el salto de la barra de navegación: las animaciones que siguen
  // al scroll con suavizado se ponen al día de golpe (no se ven "rebobinar").
  let saltando = false;

  /* ---------- Frase degradada ----------
     Marca con .cae las consonantes agudas que se pierden:
     p, t, k, f, s, z, la "ch" y la "c" con sonido de k (antes de a, o, u). */
  function armarFrase(el) {
    const n = FRASE.length - 1;
    const morph = el.classList.contains("frase--morph");
    let html = "", palabra = "";
    const cerrar = () => { if (palabra) { html += morph ? `<span class="w">${palabra}</span>` : palabra; palabra = ""; } };
    for (let i = 0; i < FRASE.length; i++) {
      const c = FRASE[i], l = c.toLowerCase(), sig = (FRASE[i + 1] || "").toLowerCase();
      if (c === " ") { cerrar(); html += " "; continue; }
      let cae = "ptkfsz".includes(l) || (l === "c" && "aouáóúh".includes(sig));
      if (l === "h" && (FRASE[i - 1] || "").toLowerCase() === "c") cae = true;
      // --x: posición en la frase (0 a 1), para la ola y la pérdida unilateral.
      // --r y --g: azar propio de cada letra, para que se dispersen distinto.
      const azar = morph ? `;--r:${Math.random().toFixed(2)};--g:${Math.random().toFixed(2)}` : "";
      palabra += `<span class="l${cae ? " cae" : ""}" style="--x:${(i / n).toFixed(3)}${azar}">${c}</span>`;
    }
    cerrar();
    el.innerHTML = morph ? `<span class="frase__in">${html}</span>` : html;
    el.setAttribute("aria-label", FRASE);
  }
  document.querySelectorAll("[data-frase]").forEach(armarFrase);

  /* ---------- Fondo del body: negro fuera del recorrido ----------
     Dentro del recorrido lo maneja la escena fija (data-fondo de cada capa). */
  document.body.dataset.fondo = "noche";
  const centro = { rootMargin: "-50% 0px -50% 0px" };
  const ioFuera = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) document.body.dataset.fondo = "noche";
  }), centro);
  document.querySelectorAll(".seccion, .hero").forEach(s => ioFuera.observe(s));

  /* ---------- Traspasos claro ↔ oscuro ----------
     Cada vez que el fondo pasa de negro a crema o de crema a negro, TODA
     la pantalla cambia de color de forma pareja con el scroll, sin degradé.
     Se detectan solos: secciones .fondo-crema / .fondo-noche / .fondo-panel
     seguidas, con distinta luminosidad. Para Voces, la de arriba es el
     recorrido (fondo del body), así que la "sección A" es el body.

     Mientras la sección de abajo (B) sube desde el borde de abajo de la
     pantalla hasta casi arriba, una capa fija con el color de B
     (.traspaso-capa) sube su opacidad sobre otra con el color de A
     (.traspaso-base). Solo cambian opacidades: no repinta la página, así
     el scroll no se traba. Mientras dura, A y B dejan su fondo transparente
     y el texto de las dos cambia de color UNA vez, a mitad de camino. */
  {
    const DESDE = 1, HASTA = 0.15;   // posición del borde de arriba de B (fracción de pantalla)
    const capaBase = document.createElement("div");
    const capa = document.createElement("div");
    capaBase.className = "traspaso-capa traspaso-base";
    capa.className = "traspaso-capa";
    [capa, capaBase].forEach(c => { c.setAttribute("aria-hidden", "true"); document.body.prepend(c); });

    const tramos = [...document.querySelectorAll(".fondo-crema, .fondo-noche, .fondo-panel")]
      .filter(el => !el.parentElement.closest(".fondo-crema, .fondo-noche, .fondo-panel, dialog"));
    const esClara = el => el.classList.contains("fondo-crema");
    // El color sale de la clase, no de getComputedStyle: si se leyera mientras
    // la sección está en transición (o transparente por el traspaso), daría
    // un color a medio camino y la capa quedaría invisible.
    const colorDe = el => el.classList.contains("fondo-crema") ? "var(--crema)"
      : el.classList.contains("fondo-panel") ? "var(--panel)" : "var(--noche)";
    let cruces = [];
    const armar = () => {
      cruces = [];
      tramos.forEach((b, k) => {
        if (k === 0) return;
        const prev = tramos[k - 1];
        const pegada = Math.abs(prev.getBoundingClientRect().bottom - b.getBoundingClientRect().top) < 2;
        const a = pegada ? prev : null;                       // null = lo de arriba es el body (recorrido)
        const aClara = a ? esClara(a) : false;
        if (aClara === esClara(b)) return;
        cruces.push({ a, b, aClara, bClara: esClara(b),
          colorA: a ? colorDe(a) : "transparent", colorB: colorDe(b) });
      });
    };

    let actual = null, pedido = false, ultimo = -1, ultimaTinta = null;
    // Al terminar, cada sección recupera su fondo DE GOLPE: sin esto, una
    // transición propia (p. ej. .voces { transition: background .8s }) la
    // hacía pasar un instante por transparente → se veía un latigazo de negro.
    const soltar = c => {
      [c.a, c.b].forEach(el => {
        if (!el) return;
        el.style.transition = "none";
        el.classList.remove("traspaso-transparente", "tinta-crema", "tinta-oscura");
        void el.offsetWidth;   // aplica el cambio ya, sin transición
        el.style.transition = "";
      });
    };
    const traspaso = () => {
      pedido = false;
      const h = innerHeight;
      const maxScroll = document.documentElement.scrollHeight - h;
      // El cruce activo: el que tiene el borde de B más cerca de la pantalla.
      // Se prepara media pantalla ANTES de que B asome y se suelta media
      // pantalla DESPUÉS de que llega arriba: así el navegador nunca dibuja un
      // cuadro con las secciones todavía opacas (con el scroll rápido, el
      // scroll va un cuadro adelante del JS y se veía un destello).
      let c = null, top = 0, mejor = Infinity;
      for (const x of cruces) {
        const t0 = x.b.getBoundingClientRect().top;
        if (t0 < -0.5 * h || t0 > (DESDE + 0.5) * h) continue;
        const dist = t0 < 0 ? -t0 : t0 > DESDE * h ? t0 - DESDE * h : 0;
        if (dist < mejor) { mejor = dist; c = x; top = t0; }
      }
      if (c !== actual) {
        if (actual) soltar(actual);
        actual = c; ultimo = -1; ultimaTinta = null;
        document.body.classList.toggle("traspaso", !!c);
        if (c) {
          capaBase.style.background = c.colorA;
          capa.style.background = c.colorB;
          [c.a, c.b].forEach(el => el && el.classList.add("traspaso-transparente"));
        } else {
          capa.style.opacity = 0; capaBase.style.opacity = 0;
          document.body.classList.remove("traspaso--claro");
          return;
        }
      }
      if (!c) return;   // ningún cruce en pantalla (y ya estaba así)
      // Si la página termina antes (p. ej. el Cierre, que es corto), el
      // cambio se completa justo al llegar al final del scroll.
      const topFinal = top - (maxScroll - scrollY);
      const hasta = Math.min(DESDE * h - 40, Math.max(HASTA * h, topFinal));
      const t = Math.min(1, Math.max(0, (DESDE * h - top) / (DESDE * h - hasta)));
      const suave = t * t * (3 - 2 * t);
      if (Math.abs(suave - ultimo) < 0.002 && suave !== 0 && suave !== 1) return;   // los extremos siempre exactos
      ultimo = suave;
      capaBase.style.opacity = c.a ? 1 : 0;
      capa.style.opacity = suave.toFixed(3);
      const clara = suave > 0.5 ? c.bClara : c.aClara;
      document.body.classList.toggle("traspaso--claro", clara);
      if (clara !== ultimaTinta) {
        ultimaTinta = clara;
        [c.a, c.b].forEach(el => {
          if (!el) return;
          el.classList.toggle("tinta-crema", !clara);
          el.classList.toggle("tinta-oscura", clara);
        });
      }
    };
    const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(traspaso); } };
    armar();
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", () => { if (actual) soltar(actual); actual = null; armar(); traspaso(); });
    addEventListener("load", () => { if (actual) soltar(actual); actual = null; armar(); traspaso(); });
    traspaso();
  }

  /* ---------- 02–07: escena fija ----------
     El paso activo sale de cuánto se scrolleó dentro de #fijo:
     cada paso ocupa una pantalla, y cambia en la mitad. */
  const fijo = document.getElementById("fijo");
  if (fijo) {
    const capas = [...fijo.querySelectorAll(".capa")];
    const derechas = [...fijo.querySelectorAll(".capa-d")].map(el => ({ el, pasos: el.dataset.pasos.split(" ").map(Number) }));
    const frase = fijo.querySelector(".frase--morph");
    const estados = ["clara", "conductiva", "neurosensorial", "unilateral", "bilateral"];
    const caja = fijo.querySelector(".frase-caja");
    // Pantallas de scroll que ocupa cada paso. El 06 tiene más para que gire el cilindro.
    const TAM = [1, 1, 1, 1, 1, 3, 1];
    const INICIO = TAM.map((_, k) => TAM.slice(0, k).reduce((a, b) => a + b, 0));
    const P_CILINDRO = 5;

    /* ---------- 06: cilindro de preguntas ----------
       f = qué pregunta está al frente (0 a n-1, con decimales).
       El scroll fija un objetivo y f lo sigue con un suavizado,
       así la ruedita del mouse no lo hace saltar. */
    const caras = [...fijo.querySelectorAll(".cilindro__rueda li")];
    const ANGULO = 34;          // grados entre una pregunta y la siguiente
    let f = 0, fObjetivo = 0, girando = false;
    const dibujarCilindro = () => {
      caras.forEach((li, k) => {
        const d = k - f, a = Math.abs(d);
        li.style.transform = `translateX(-50%) rotateX(${(-d * ANGULO).toFixed(2)}deg) translateZ(var(--radio))`;
        li.style.opacity = Math.max(0, 1 - a * 0.68).toFixed(3);
        li.style.filter = `blur(${Math.min(a * 1.8, 5).toFixed(2)}px)`;
        li.setAttribute("aria-hidden", a < 0.5 ? "false" : "true");
      });
      enredar();
    };
    const girar = () => {
      const delta = fObjetivo - f;
      f = Math.abs(delta) < 0.001 ? fObjetivo : f + delta * (reducido || saltando ? 1 : 0.14);
      dibujarCilindro();
      girando = f !== fObjetivo;
      if (girando) requestAnimationFrame(girar);
    };
    const moverCilindro = local => {
      // local: 0 a TAM[5] pantallas dentro del 06. Un respiro al principio y al final.
      const margen = 0.45, n = caras.length - 1;
      fObjetivo = Math.max(0, Math.min(n, (local - margen) / (TAM[P_CILINDRO] - 2 * margen) * n));
      if (!girando) { girando = true; requestAnimationFrame(girar); }
    };

    /* ---------- 06: dibujo a mano alzada ----------
       La maraña es un garabato generado con azar fijo (siempre igual):
       vueltas que empiezan en el cuello y se van cerrando hacia el centro,
       así cuanto más se dibuja, más denso queda el núcleo. */
    const dibujo = fijo.querySelector(".dibujo");
    const maraña = fijo.querySelector(".dibujo__maraña");
    const ruido = fijo.querySelector("#temblor feTurbulence");
    const ruidoGuia = fijo.querySelector("#temblor-guia feTurbulence");
    if (maraña) {
      let semilla = 7;
      const rnd = () => { semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; };
      const pts = [[131, 158]];
      let ang = Math.PI / 2, rf = 0.4, cx = 131, cy = 96;
      const TOTAL = 330;
      let aspecto = 1;
      for (let i = 0; i < TOTAL; i++) {
        const u = i / TOTAL;
        ang -= 0.55 + rnd() * 0.6;                                   // gira siempre para el mismo lado
        if (i % 9 === 0) aspecto = 0.7 + rnd() * 0.6;                 // cada tanto cambia la forma de la vuelta
        // El radio se achica con el avance (núcleo cada vez más denso) y varía mucho vuelta a vuelta
        let meta = (1 - 0.86 * u) * (0.2 + rnd() * 1.0);
        if (rnd() < 0.07) meta *= 1.4;                               // alguna vuelta se escapa para afuera
        rf = rf * 0.5 + meta * 0.5;
        cx = 131 + (cx - 131) * 0.8 + (rnd() - 0.5) * 22 * (1 - u * 0.5);
        cy = 90 + (cy - 90) * 0.8 + (rnd() - 0.5) * 16 * (1 - u * 0.5);
        pts.push([cx + Math.cos(ang) * 106 * rf, cy + Math.sin(ang) * 78 * rf * aspecto]);
      }
      // Catmull-Rom → curvas Bézier, para que el trazo sea continuo y suelto
      let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
      }
      maraña.setAttribute("d", d);
    }
    // Cuánto de la maraña se ve: un poco al entrar y el resto con cada pregunta.
    const enredar = () => {
      if (!maraña) return;
      const dibujado = dibujo.classList.contains("dibujado");
      const cuanto = dibujado ? 0.1 + 0.9 * (f / (caras.length - 1)) : 0;
      maraña.style.strokeDashoffset = (1 - cuanto).toFixed(4);
    };
    // Temblor: cambia la semilla del ruido unas 8 veces por segundo (línea que "hierve").
    let hervor = 0;
    const temblar = on => {
      clearInterval(hervor);
      if (on && ruido && !reducido) {
        let k = 1;
        hervor = setInterval(() => { k = (k % 6) + 1; ruido.setAttribute("seed", k); ruidoGuia?.setAttribute("seed", k); }, 125);
      }
    };

    // Centra el cilindro en el espacio libre entre los textos y el indicador.
    const cilindro = fijo.querySelector(".cilindro");
    const textosCol = fijo.querySelector(".escena__textos");
    const guia = fijo.querySelector(".indicador");
    const centrarCilindro = () => {
      const izq = textosCol.getBoundingClientRect().right;
      const der = guia.getBoundingClientRect().left;
      const caja = cilindro.getBoundingClientRect();
      if (der - izq < 200) {       // celular: una sola columna, se centra en su ancho
        cilindro.style.width = "";
        cilindro.style.removeProperty("--cx");
        if (dibujo) dibujo.style.removeProperty("--cx");
        return;
      }
      cilindro.style.width = Math.round(der - 16 - caja.left) + "px";
      cilindro.style.setProperty("--cx", Math.round((izq + der) / 2 - caja.left) + "px");
      if (dibujo) dibujo.style.setProperty("--cx", Math.round((izq + der) / 2 - caja.left) + "px");
    };
    centrarCilindro();
    addEventListener("resize", centrarCilindro);
    document.fonts && document.fonts.ready.then(centrarCilindro);
    dibujarCilindro();
    const links = [...fijo.querySelectorAll("[data-ir]")];

    // Guía: una sola línea a mano alzada que se dibuja hacia abajo con el scroll.
    // Se mide en qué largo de la línea cae cada paso (la línea tiene vueltitas,
    // así que el largo no es proporcional a la altura).
    const lineaBase = guia.querySelector(".guia-linea__base");
    const lineasHechas = [...guia.querySelectorAll(".guia-linea__hecha")];
    const punta = guia.querySelector(".guia-linea__punta");
    const LARGO = lineaBase.getTotalLength();
    const largoPaso = (() => {
      const out = []; let l = 0;
      links.forEach(a => {
        const y = a.offsetTop + a.offsetHeight / 2 + 4; // +4: la línea arranca 4px más arriba
        while (l < LARGO && lineaBase.getPointAtLength(l).y < y) l += 0.5;
        out.push(Math.min(l, LARGO));
      });
      return out;
    })();
    lineasHechas.forEach(p => { p.style.strokeDasharray = LARGO; });
    const dibujarGuia = f => {
      const k = Math.min(Math.floor(f), largoPaso.length - 1);
      const t = f - k;
      const l = k + 1 < largoPaso.length ? largoPaso[k] + (largoPaso[k + 1] - largoPaso[k]) * t : largoPaso[k];
      lineasHechas.forEach(p => { p.style.strokeDashoffset = LARGO - l; });
      const pt = lineaBase.getPointAtLength(l);
      punta.setAttribute("cx", pt.x); punta.setAttribute("cy", pt.y);
    };
    const escena = document.getElementById("escena");
    let activo = -1;

    /* La frase: se desarma (.fuera), cambia de estado y se vuelve a armar
       desde el lado contrario (.reset → sin clases). */
    let fraseActual = null;   // estado que muestra ahora, o null si está desarmada
    let objetivo = null;      // estado al que tiene que llegar
    let desarmando = false;
        const SALIDA = 380;       // ms que tarda en desarmarse antes de rearmar
    const armar = estado => {
      frase.dataset.estado = estado;
      // La línea vertical alterna: un paso se dibuja hacia abajo, el siguiente hacia arriba
      caja.dataset.linea = estados.indexOf(estado) % 2 === 0 ? "baja" : "sube";
      caja.classList.add("reset");
      caja.classList.remove("fuera");
      void caja.offsetWidth;  // aplica la posición de entrada sin animar
      caja.classList.remove("reset");
      fraseActual = estado;
    };
    let ultimaDir = 1;
    const mostrarFrase = (estado, dir) => {
      objetivo = estado;
      ultimaDir = dir;
      if (desarmando) return;              // al terminar de desarmarse toma el último objetivo
      if (estado === fraseActual) return;
      caja.style.setProperty("--dir", dir);
      if (fraseActual === null) { if (estado) armar(estado); return; }
      caja.classList.add("fuera");
      fraseActual = null;
      desarmando = true;
      setTimeout(() => {
        desarmando = false;
        caja.style.setProperty("--dir", ultimaDir);  // entra desde el lado contrario al scroll actual
        if (objetivo) armar(objetivo);
      }, reducido ? 0 : SALIDA);
    };

    const setPaso = i => {
      const dir = activo === -1 || i > activo ? 1 : -1;
      activo = i;
      capas.forEach((c, k) => {
        c.classList.toggle("activa", k === i);
        c.classList.toggle("antes", k < i);
        c.setAttribute("aria-hidden", k === i ? "false" : "true");
      });
      derechas.forEach(({ el, pasos }) => {
        const on = pasos.includes(i);
        el.classList.toggle("activa", on);
        el.classList.toggle("antes", !on && Math.max(...pasos) < i);
        el.setAttribute("aria-hidden", on ? "false" : "true");
      });
      fijo.dataset.dir = dir;
      if (dibujo) {
        const en06 = i === P_CILINDRO;
        if (en06 !== dibujo.classList.contains("dibujado")) {
          dibujo.classList.toggle("dibujado", en06);
          temblar(en06);
          // La maraña arranca después de que se trazó el cuello
          setTimeout(enredar, en06 ? 700 : 0);
          maraña.style.transition = en06 ? "stroke-dashoffset 1.4s cubic-bezier(.45,.05,.25,1)" : "stroke-dashoffset .3s ease-in";
          setTimeout(() => { if (dibujo.classList.contains("dibujado")) maraña.style.transition = "stroke-dashoffset .15s linear"; }, 2200);
        }
      }
      links.forEach((a, k) => (k === i ? a.setAttribute("aria-current", "step") : a.removeAttribute("aria-current")));
      guia.dataset.paso = i; // en el 06 la guía toma el color del dibujo
      // Si te vas del 07 con la luz apagada, se vuelve a prender.
      if (i !== 6 && escena.classList.contains("apagada")) escena.querySelector("[data-luz]").click();
    };

    let pendiente = false;
    const actualizar = () => {
      pendiente = false;
      // La unidad es el alto real de la escena (100svh), que en celular
      // puede ser menor que innerHeight.
      const r = fijo.getBoundingClientRect(), vh = innerHeight, u = escena.offsetHeight;
      const p = -r.top / u + 0.5;
      let i = 0;
      INICIO.forEach((ini, k) => { if (p >= ini) i = k; });
      if (i !== activo) setPaso(i);
      moverCilindro(p - INICIO[P_CILINDRO]);
      {
        // Avance de la guía (0 = 01 … 6 = 07): la punta se queda en cada paso
        // y baja al siguiente en el tramo de scroll alrededor del cambio de paso.
        let f = 0;
        for (let k = 1; k < INICIO.length; k++) f += Math.min(1, Math.max(0, (p - (INICIO[k] - 0.3)) / 0.6));
        dibujarGuia(f);
      }
      const enEscena = r.top <= vh / 2 && r.bottom >= vh / 2;
      if (enEscena) document.body.dataset.fondo = capas[activo].dataset.fondo;
      // La frase se arma cuando la escena llega al centro y solo en 01–05.
      mostrarFrase(enEscena && activo <= 4 ? estados[activo] : null, Number(fijo.dataset.dir || 1));
    };
    addEventListener("scroll", () => { if (!pendiente) { pendiente = true; requestAnimationFrame(actualizar); } }, { passive: true });
    addEventListener("resize", actualizar);
    actualizar();

    // El indicador lleva al centro de cada paso.
    links.forEach(a => a.addEventListener("click", e => {
      e.preventDefault();
      const k = Number(a.dataset.ir);
      scrollTo({ top: fijo.offsetTop + INICIO[k] * escena.offsetHeight + 2, behavior: reducido ? "auto" : "smooth" });
    }));
  }

  /* ---------- Apagar / prender la luz ---------- */
  document.querySelectorAll("[data-luz]").forEach(btn => {
    const sec = document.querySelector(btn.dataset.luz);
    const etiqueta = btn.querySelector("span") || btn;
    btn.addEventListener("click", () => {
      const apagada = sec.classList.toggle("apagada");
      etiqueta.textContent = apagada ? "Prender la luz" : "Apagar la luz";
    });
  });

  /* ---------- Audio del paso 07 (cuando exista, ruta en data-src) ---------- */
  document.querySelectorAll("[data-audio]").forEach(caja => {
    const btn = caja.querySelector(".audio__play");
    const estado = caja.querySelector("[data-audio-estado]");
    const base = estado.textContent;
    const src = caja.dataset.src;
    if (!src) {
      btn.addEventListener("click", () => {
        estado.textContent = "Muy pronto: estamos terminando el audio.";
        setTimeout(() => (estado.textContent = base), 2600);
      });
      return;
    }
    const audio = new Audio(src);
    btn.addEventListener("click", () => (audio.paused ? audio.play() : audio.pause()));
    audio.addEventListener("play", () => { btn.textContent = "❚❚"; btn.setAttribute("aria-label", "Pausar"); });
    audio.addEventListener("pause", () => { btn.textContent = "▶"; btn.setAttribute("aria-label", "Escuchar"); });
    audio.addEventListener("timeupdate", () => {
      const r = Math.max(0, audio.duration - audio.currentTime) || 0;
      estado.textContent = `Quedan ${Math.floor(r / 60)}:${String(Math.floor(r % 60)).padStart(2, "0")}`;
    });
    audio.addEventListener("ended", () => (estado.textContent = base));
  });

  /* ---------- Diálogo: el mismo formulario de "Vivila, llevala…" (como el original) ---------- */
  const dialogo = document.getElementById("dialogo");
  const cuerpo = dialogo.querySelector("[data-dialogo-cuerpo]");
  cuerpo.innerHTML = document.querySelector("#sumate").innerHTML;
  // En pantallas táctiles no hay "pasar por encima": la pista dice "Tocá".
  if (matchMedia("(hover: none)").matches) document.querySelectorAll(".ficha__pista").forEach(p => (p.textContent = "Tocá para completar"));
  document.querySelectorAll("[data-abrir-dialogo]").forEach(b => b.addEventListener("click", () => dialogo.showModal()));
  dialogo.querySelector("[data-cerrar]").addEventListener("click", () => dialogo.close());
  dialogo.addEventListener("click", e => { if (e.target === dialogo) dialogo.close(); });

  /* ---------- Fichas de "Vivila, llevala…": se dan vuelta ----------
     Con mouse giran con :hover (CSS). En pantallas táctiles, tocar el frente
     la da vuelta (.dada-vuelta); tocar afuera la vuelve. Con teclado, Enter
     o espacio sobre la ficha la da vuelta y lleva al primer campo. */
  const darVuelta = (ficha, enfocar) => {
    document.querySelectorAll(".ficha.dada-vuelta").forEach(f => f !== ficha && f.classList.remove("dada-vuelta"));
    ficha.classList.add("dada-vuelta");
    if (enfocar) setTimeout(() => ficha.querySelector('input[name="nombre"]').focus({ preventScroll: true }), 350);
  };
  document.addEventListener("click", e => {
    const ficha = e.target.closest(".ficha");
    if (ficha && e.target.closest(".ficha__frente")) darVuelta(ficha, false);
    else if (!ficha && !e.target.closest("[data-elegir]")) document.querySelectorAll(".ficha.dada-vuelta").forEach(f => f.classList.remove("dada-vuelta"));
  });
  document.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("ficha")) { e.preventDefault(); darVuelta(e.target, true); }
  });

  /* "Anotarme" (sala sin buen sonido) → da vuelta la ficha "Avisarme" y lleva ahí */
  document.querySelectorAll("[data-elegir]").forEach(b => b.addEventListener("click", () => {
    const ficha = document.querySelector(`#sumate .ficha[data-intencion="${b.dataset.elegir}"]`);
    document.querySelector("#sumate").scrollIntoView({ behavior: reducido ? "auto" : "smooth" });
    if (ficha) darVuelta(ficha, true);
  }));

  /* ---------- Formularios ----------
     Mandan los campos como JSON (POST) a la dirección de
     <meta name="casacusia-form-endpoint">. Si está vacía, no envían nada
     y solo muestran el "¡Gracias!" (como en el prototipo). */
  const endpoint = document.querySelector('meta[name="casacusia-form-endpoint"]')?.content.trim();
  document.querySelectorAll("[data-form]").forEach(f => f.addEventListener("submit", async e => {
    e.preventDefault();
    if (!endpoint) { console.warn("Formulario sin endpoint: no se envió."); f.classList.add("enviado"); return; }
    const boton = f.querySelector('button[type="submit"], .btn');
    if (boton) boton.disabled = true;
    try {
      const datos = Object.fromEntries(new FormData(f));
      datos.pagina = location.href;
      datos.elapsed = Math.round(performance.now()); // cuánto lleva abierta la página: señal anti-spam
      const r = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(datos) });
      if (!r.ok) throw new Error(r.status);
      f.classList.add("enviado");
      f.reset();
    } catch (err) {
      console.error("Error al enviar el formulario", err);
      alert("No pudimos enviar el formulario. Probá de nuevo en un rato o escribinos a Casacusia.");
    } finally {
      if (boton) boton.disabled = false;
    }
  }));

  /* Links pendientes */
  document.querySelectorAll("[data-pendiente]").forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    alert("Pendiente: " + a.dataset.pendiente);
  }));

  /* ---------- Hero: teaser de fondo y sonido ----------
     En silencio repite solo la parte sin el logo final (0 a 43,5 s).
     Con sonido arranca de cero y se ve completo, hasta el cierre. */
  const video = document.querySelector(".hero__video");
  const btnSonido = document.querySelector("[data-sonido]");
  if (video && btnSonido) {
    const FIN_SILENCIO = 43.5;
    const textoSonido = btnSonido.querySelector("[data-sonido-texto]");
    video.addEventListener("timeupdate", () => {
      if (video.muted && video.currentTime > FIN_SILENCIO) video.currentTime = 0;
    });
    video.addEventListener("ended", () => { video.currentTime = 0; video.play(); });
    const ponerSonido = on => {
      video.muted = !on;
      btnSonido.setAttribute("aria-pressed", String(on));
      textoSonido.textContent = on ? "Silenciar" : "Activar sonido";
    };
    btnSonido.addEventListener("click", () => {
      const activar = video.muted;
      if (activar) video.currentTime = 0;
      ponerSonido(activar);
      video.play().catch(() => {});
    });
    // Si te vas de la primera pantalla con sonido, se silencia solo.
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting && !video.muted) ponerSonido(false);
    }, { threshold: 0.25 }).observe(document.getElementById("inicio"));
  }


  /* ---------- Voces: los post-its vuelan a su lugar al scrollear ----------
     Cada post-it tiene su propio avance según dónde está en la página:
     empieza a moverse cuando asoma por abajo y queda pegado antes de
     llegar a la mitad de la pantalla. El avance real sigue al objetivo
     con un suavizado, así se siente como papel y no salta con la ruedita. */
  const postits = [...document.querySelectorAll(".voces .postit")];
  if (postits.length && !reducido) {
    const azar = (a, b) => a + Math.random() * (b - a);
    const items = postits.map((el, k) => {
      el.dataset.vuela = "";
      return { el, k, e: 0, objetivo: 0, top: 0, col: 0 };
    });
    // Posición en la página (sin transformaciones) y columna de cada uno.
    const medir = () => {
      const lefts = [...new Set(items.map(it => Math.round(it.el.offsetLeft)))].sort((a, b) => a - b);
      items.forEach(it => {
        let y = 0, n = it.el;
        while (n) { y += n.offsetTop; n = n.offsetParent; }
        it.top = y;
        it.col = lefts.indexOf(Math.round(it.el.offsetLeft));
        const cols = lefts.length, centro = (cols - 1) / 2;
        const lado = cols > 1 ? (it.col - centro) / centro : 0;   // -1 izquierda · 0 centro · 1 derecha
        // Vienen desde afuera de su columna y desde abajo, girados.
        it.el.style.setProperty("--dx", Math.round(lado * azar(140, 260) + azar(-60, 60)));
        it.el.style.setProperty("--dy", Math.round(azar(180, 340)));
        it.el.style.setProperty("--r0", azar(-24, 24).toFixed(1) + "deg");
      });
    };
    const objetivos = () => {
      const vh = innerHeight, y = scrollY;
      items.forEach(it => {
        const desfase = it.col * 0.07;             // cada columna llega un poco después
        const inicio = vh * 1.0, fin = vh * 0.5;   // de asomar por abajo a la mitad de la pantalla
        const t = (inicio - (it.top - y)) / (inicio - fin) - desfase;
        it.objetivo = Math.max(0, Math.min(1, t));
      });
    };
    // Curva: llega rápido y se apoya suave.
    const suave = t => 1 - Math.pow(1 - t, 3);
    let animando = false;
    const paso = () => {
      let falta = false;
      items.forEach(it => {
        const d = it.objetivo - it.e;
        it.e = Math.abs(d) < 0.001 || saltando ? it.objetivo : it.e + d * 0.12;
        if (it.e !== it.objetivo) falta = true;
        it.el.style.setProperty("--e", suave(it.e).toFixed(4));
      });
      animando = falta;
      if (falta) requestAnimationFrame(paso);
    };
    const pedir = () => { objetivos(); if (!animando) { animando = true; requestAnimationFrame(paso); } };
    medir(); pedir();
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", () => { medir(); pedir(); });
    document.fonts && document.fonts.ready.then(() => { medir(); pedir(); });
  }

  /* ---------- Formato: el hilo y las fichas ----------
     Mientras la escena está fija, el avance del scroll (0 a 1) dibuja
     el hilo de izquierda a derecha. Cuando el hilo llega a una chinche,
     la chinche aparece con un rebote y la ficha se despliega colgando,
     con un pequeño balanceo. Todo sigue al scroll con suavizado. */
  const formato = document.getElementById("formato");
  if (formato) {
    const pista = formato.querySelector(".formato__pista");
    const escenaF = formato.querySelector(".formato__escena");
    const fila = formato.querySelector(".formato__fila");
    const svg = formato.querySelector(".hilo");
    const trazo = formato.querySelector(".hilo__trazo");
    const recorte = formato.querySelector("#hilo-recorte rect");
    const cols = [...formato.querySelectorAll(".paso-col")];
    const fijoActivo = () => !reducido && matchMedia("(min-width: 961px)").matches;

    const DESPLIEGUE = 0.16;          // cuánto avance de hilo tarda una ficha en desplegarse
    let xIni = 0, xFin = 1, xs = [];   // dónde empieza y termina el hilo, y dónde está cada chinche
    const dibujarHilo = () => {
      const f = fila.getBoundingClientRect();
      const escala = f.width / fila.offsetWidth || 1;   // --encaje puede achicar la escena
      svg.setAttribute("viewBox", `0 0 ${fila.offsetWidth} ${fila.offsetHeight}`);
      // Centro de cada chinche en coordenadas de la fila (sin las transformaciones de la animación)
      const pins = cols.map(c => ({
        x: c.offsetLeft + c.offsetWidth / 2,
        y: c.offsetTop + parseFloat(getComputedStyle(c).getPropertyValue("--y")) - 17,
      }));
      // El hilo entra desde el borde izquierdo de la PANTALLA y sale por el
      // derecho, como si ya viniera viajando (coordenadas de la fila).
      const p0 = pins[0], u = pins[pins.length - 1];
      xIni = -f.left / escala - 10;
      xFin = (innerWidth - f.left) / escala + 10;
      // El hilo cuelga entre chinche y chinche (y entre los bordes y la primera/última)
      let d = `M ${xIni} ${p0.y - 30} Q ${(xIni + p0.x) / 2} ${p0.y + 40} ${p0.x} ${p0.y}`;
      for (let k = 1; k < pins.length; k++) {
        const a = pins[k - 1], b = pins[k];
        d += ` Q ${(a.x + b.x) / 2} ${Math.max(a.y, b.y) + 34} ${b.x} ${b.y}`;
      }
      d += ` Q ${(u.x + xFin) / 2} ${u.y + 40} ${xFin} ${u.y - 10}`;
      trazo.setAttribute("d", d);
      xs = pins.map(p => (p.x - xIni) / (xFin - xIni));
    };

    const atras = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }; // con rebote
    const pinta = hilo => {
      recorte.setAttribute("x", xIni);   // el recorte arranca en el borde izquierdo de la pantalla
      recorte.setAttribute("width", Math.max(0, Math.min(1, hilo) * (xFin - xIni)));
      cols.forEach((c, k) => {
        const llega = xs[k] ?? 0;
        const pin = Math.max(0, Math.min(1, (hilo - llega + 0.02) / 0.06));
        const t = Math.max(0, Math.min(1, (hilo - llega) / DESPLIEGUE));
        c.style.setProperty("--pin", (pin === 0 ? 0 : atras(pin)).toFixed(3));
        c.style.setProperty("--e", (t === 0 ? 0 : atras(t)).toFixed(4));
        c.style.setProperty("--t", t.toFixed(4));
      });
    };

    let actual = 0, objetivoF = 0, corriendo = false;
    const pasoF = () => {
      const d = objetivoF - actual;
      actual = Math.abs(d) < 0.0005 || saltando ? objetivoF : actual + d * 0.12;
      pinta(actual);
      corriendo = actual !== objetivoF;
      if (corriendo) requestAnimationFrame(pasoF);
    };
    const leerScroll = () => {
      if (!fijoActivo()) return;
      const r = pista.getBoundingClientRect();
      const recorrido = pista.offsetHeight - escenaF.offsetHeight;
      const p = Math.max(0, Math.min(1, -r.top / recorrido));
      // El avance pasa un poco de 1 (DESPLIEGUE) para que la última ficha termine
      // de colgar antes de que la escena se suelte; un respiro al entrar y al salir.
      objetivoF = Math.max(0, Math.min(1 + DESPLIEGUE, (p - 0.06) / 0.8 * (1 + DESPLIEGUE)));
      if (!corriendo) { corriendo = true; requestAnimationFrame(pasoF); }
    };
    const preparar = () => {
      if (!fijoActivo()) {   // celular, tablet o sin movimiento: todo a la vista
        cols.forEach(c => { c.style.setProperty("--pin", 1); c.style.setProperty("--e", 1); c.style.setProperty("--t", 1); });
        return;
      }
      // Que la escena entre entera en la pantalla: si es más alta, se achica.
      const cont = escenaF.querySelector(".contenedor");
      const desfaseMax = Math.max(...cols.map(c => parseFloat(getComputedStyle(c).getPropertyValue("--y")) || 0));
      const alto = cont.offsetHeight + desfaseMax + 24;
      const disponible = escenaF.clientHeight - parseFloat(getComputedStyle(escenaF).paddingTop) - 32;
      cont.style.setProperty("--encaje", Math.min(1, disponible / alto).toFixed(3));
      dibujarHilo();
      pinta(actual);
      leerScroll();
    };
    preparar();
    addEventListener("scroll", leerScroll, { passive: true });
    addEventListener("resize", preparar);
    document.fonts && document.fonts.ready.then(preparar);
  }

  /* ---------- Espacios: rueda de íconos ----------
     f = qué espacio está al frente (0 a n-1, con decimales). El scroll
     fija el objetivo y f lo sigue con suavizado. Cada ícono gira sobre
     la rueda según su distancia d = k - f; los textos se deslizan de
     costado y se cruzan en el mismo momento. */
  const espacios = document.getElementById("espacios");
  if (espacios && !reducido) {
    const pistaE = espacios.querySelector(".espacios__pista");
    const escenaE = espacios.querySelector(".espacios__escena");
    const caras = [...espacios.querySelectorAll(".icono-cara")];
    const textosE = [...espacios.querySelectorAll(".espacio-texto")];
    const puntos = [...espacios.querySelectorAll("[data-ir-espacio]")];
    const n = caras.length - 1;
    const ANG = 48;              // grados entre un ícono y el siguiente
    let fE = 0, objetivoE = 0, girandoE = false;

    const dibujar = () => {
      caras.forEach((c, k) => {
        const d = k - fE, a = Math.abs(d);
        c.style.transform = `rotateY(${(d * ANG).toFixed(2)}deg) translateZ(var(--radio)) scale(${(1 - Math.min(a, 1.5) * 0.12).toFixed(3)})`;
        c.style.opacity = Math.max(0, 1 - a * 0.62).toFixed(3);
        c.style.filter = `blur(${Math.min(a * 2.2, 6).toFixed(2)}px)`;
      });
      textosE.forEach((t, k) => {
        const d = k - fE, a = Math.abs(d);
        t.style.opacity = Math.max(0, 1 - a * 2.4).toFixed(3);
        t.style.transform = `translateX(${(d * 90).toFixed(1)}px)`;
        t.style.filter = `blur(${Math.min(a * 8, 6).toFixed(2)}px)`;
        t.setAttribute("aria-hidden", a < 0.5 ? "false" : "true");
      });
      const actual = Math.round(fE);
      puntos.forEach((b, k) => (k === actual ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
    };
    const girarE = () => {
      const d = objetivoE - fE;
      fE = Math.abs(d) < 0.001 || saltando ? objetivoE : fE + d * 0.12;
      dibujar();
      girandoE = fE !== objetivoE;
      if (girandoE) requestAnimationFrame(girarE);
    };
    // Avance del scroll dentro de la escena fija → objetivo (con un respiro en cada punta).
    const recorridoE = () => pistaE.offsetHeight - escenaE.offsetHeight;
    const leerE = () => {
      const p = Math.max(0, Math.min(1, -pistaE.getBoundingClientRect().top / recorridoE()));
      // Cada espacio queda quieto en un tramo del scroll y el giro ocurre en el
      // 40 % central entre uno y otro: así nunca se queda a mitad de giro (en
      // celular el scroll por inercia frenaba seguido entre dos íconos).
      const r = Math.max(0, Math.min(n, (p - 0.08) / 0.84 * n));
      const k = Math.min(Math.floor(r), n - 1), g = Math.max(0, Math.min(1, (r - k - 0.3) / 0.4));
      objetivoE = k + g * g * (3 - 2 * g);
      if (!girandoE) { girandoE = true; requestAnimationFrame(girarE); }
    };
    puntos.forEach(b => b.addEventListener("click", () => {
      const k = Number(b.dataset.irEspacio);
      let y = 0, el = pistaE; while (el) { y += el.offsetTop; el = el.offsetParent; }
      scrollTo({ top: y + (0.08 + (k / n) * 0.84) * recorridoE() + 1, behavior: "smooth" });
    }));
    dibujar(); leerE();
    addEventListener("scroll", leerE, { passive: true });
    addEventListener("resize", leerE);
  }

  /* ---------- Links internos (barra, logo, "Empezar el recorrido") ----------
     Con el scroll suave del navegador, ir a una sección lejana pasa a toda
     velocidad por las del medio y, al llegar, sus animaciones todavía se
     están acomodando (se ven rebobinar). En cambio: salto instantáneo a
     un poco antes de la sección, las animaciones se ponen al día de golpe
     (saltando), y el último tramo baja suave: la sección arranca de cero. */
  const html = document.documentElement;
  const altoNav = () => parseFloat(getComputedStyle(html).scrollPaddingTop) || 0;
  document.querySelectorAll('a[href^="#"]:not([href="#"]):not([data-ir])').forEach(a => {
    a.addEventListener("click", ev => {
      const destino = document.querySelector(a.getAttribute("href"));
      if (!destino || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
      ev.preventDefault();
      const margen = parseFloat(getComputedStyle(destino).scrollMarginTop) || 0;
      const y = Math.max(0, destino.getBoundingClientRect().top + scrollY - altoNav() - margen);
      history.pushState(null, "", a.getAttribute("href"));
      if (reducido) { scrollTo({ top: y, behavior: "auto" }); return; }
      const previo = Math.max(0, y - innerHeight * 0.6);
      saltando = true;
      html.style.scrollBehavior = "auto";
      if (Math.abs(scrollY - previo) > innerHeight * 0.6 || scrollY > y) scrollTo(0, previo);
      dispatchEvent(new Event("scroll"));
      // Dos cuadros para que todo se acomode quieto y después el último tramo, suave
      requestAnimationFrame(() => requestAnimationFrame(() => {
        saltando = false;
        html.style.scrollBehavior = "";
        scrollTo({ top: y, behavior: "smooth" });
      }));
    });
  });
})();
