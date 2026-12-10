/* =========================================================
   Bordes a mano alzada
   Todos los contornos de la web (botones con borde, tarjetas, la línea
   vertical de "La misma frase", separadores) se dibujan como el dibujo
   del 06: trazo ondulado, una sola línea, con el mismo filtro de temblor. El borde CSS queda en su lugar (no cambia el
   tamaño de nada) pero invisible: lo tapa un border-image transparente.
   El color del trazo se lee del borde CSS, así que :hover, :checked, etc.
   siguen funcionando.
   ========================================================= */
(() => {
  const NS = "http://www.w3.org/2000/svg";

  // [selector, lados]: "caja" = contorno entero (respeta el border-radius),
  // "arriba" / "abajo" = línea de un lado, "barra" = el elemento ES la línea.
  const REGLAS = [
    [".btn:not(.btn--lleno), .btn-luz, .sonido, .aviso, .audio, .espacio, .dialogo .cerrar, .postit--vacio", "caja"],
    [".frase-caja .linea", "barra"],
    [".fecha, .faq details, .pie, .cifra, .sala__col", "arriba"],
    [".nav, .requisitos li, .faq details:last-child, .postit--vacio a", "abajo"],
    // Campos del formulario: no admiten un SVG adentro, el trazo va en su contenedor
    [".campo input, .campo select, .campo textarea", "campo"],
    // El círculo del "+" de la FAQ es un ::after: se dibuja en el <summary>
    [".faq summary", "mas"],
  ];

  // Ruido suave y repetible por elemento
  const azar = semilla => () => ((semilla = (semilla * 16807) % 2147483647) - 1) / 2147483646;
  const onda = r => {
    const a1 = .5 + r() * .7, l1 = 70 + r() * 90, f1 = r() * 6.28;
    const a2 = .2 + r() * .4, l2 = 22 + r() * 30, f2 = r() * 6.28;
    return s => a1 * Math.sin(6.283 * s / l1 + f1) + a2 * Math.sin(6.283 * s / l2 + f2);
  };

  // Punto y normal (hacia afuera) a la distancia s del contorno de un rectángulo redondeado
  const contorno = (x0, y0, w, h, r) => {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    const lw = w - 2 * r, lh = h - 2 * r, arco = Math.PI * r / 2;
    const tramos = [
      [lw, t => [x0 + r + t, y0, 0, -1]],
      [arco, t => { const a = -Math.PI / 2 + t / (r || 1); return [x0 + w - r + r * Math.cos(a), y0 + r + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }],
      [lh, t => [x0 + w, y0 + r + t, 1, 0]],
      [arco, t => { const a = t / (r || 1); return [x0 + w - r + r * Math.cos(a), y0 + h - r + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }],
      [lw, t => [x0 + w - r - t, y0 + h, 0, 1]],
      [arco, t => { const a = Math.PI / 2 + t / (r || 1); return [x0 + r + r * Math.cos(a), y0 + h - r + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }],
      [lh, t => [x0, y0 + h - r - t, -1, 0]],
      [arco, t => { const a = Math.PI + t / (r || 1); return [x0 + r + r * Math.cos(a), y0 + r + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }],
    ];
    const total = tramos.reduce((a, [l]) => a + l, 0);
    const en = s => {
      s = ((s % total) + total) % total;
      for (const [l, f] of tramos) { if (s <= l) return f(s); s -= l; }
      return tramos[0][1](0);
    };
    return { total, en };
  };

  const caja = (w, h, r, sw, rnd) => {
    const c = contorno(sw / 2, sw / 2, w - sw, h - sw, r - sw / 2);
    const n = onda(rnd);
    const inicio = rnd() * c.total, extra = 8 + rnd() * 10; // se pasa un poco del inicio, como a mano
    const pts = [];
    for (let s = 0; s <= c.total + extra; s += 4) {
      const [x, y, nx, ny] = c.en(inicio + s);
      const fuera = n(s) + (s > c.total ? (s - c.total) / extra * 1.6 : 0);
      pts.push([x + nx * fuera, y + ny * fuera]);
    }
    return pts;
  };

  const linea = (x1, y1, x2, y2, rnd) => {
    const largo = Math.hypot(x2 - x1, y2 - y1), n = onda(rnd);
    const dx = (x2 - x1) / largo, dy = (y2 - y1) / largo;
    const a = -1 - rnd() * 2, b = largo + 1 + rnd() * 3; // arranca y termina un poco desparejo
    const pts = [];
    for (let s = a; s <= b; s += 4) pts.push([x1 + dx * s - dy * n(s), y1 + dy * s + dx * n(s)]);
    pts.push([x1 + dx * b - dy * n(b), y1 + dy * b + dx * n(b)]);
    return pts;
  };

  const aPath = pts => "M" + pts.map(([x, y]) => x.toFixed(1) + " " + y.toFixed(1)).join("L");

  let cuenta = 0;
  const items = new Map(); // elemento -> { lados, svg, host }

  const colorDe = (el, lado) => {
    const cs = getComputedStyle(el);
    if (lado === "barra") return "currentColor";
    const prop = lado === "abajo" ? "borderBottomColor" : lado === "arriba" ? "borderTopColor" : "borderTopColor";
    return cs[prop] === cs.color ? "currentColor" : cs[prop];
  };
  const anchoDe = (el, lado) => {
    const cs = getComputedStyle(el);
    const w = lado === "barra" ? el.offsetWidth : parseFloat(lado === "abajo" ? cs.borderBottomWidth : cs.borderTopWidth);
    return Math.max(1.4, w || 1);
  };

  const dibujar = el => {
    const it = items.get(el);
    if (!it) return;
    // En <details> el dibujo va en el <summary> (lo demás se oculta al cerrar)
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w && !h) return;
    const cs = getComputedStyle(el);
    const bl = parseFloat(cs.borderLeftWidth) || 0, bt = parseFloat(cs.borderTopWidth) || 0;
    const rnd = azar(it.semilla);
    let html = "";
    if (it.host !== el && el.tagName !== "DETAILS") {
      it.svg.style.left = el.offsetLeft + "px"; it.svg.style.top = el.offsetTop + "px";
    } else {
      it.svg.style.left = -bl + "px"; it.svg.style.top = -bt + "px";
    }
    it.svg.setAttribute("width", w); it.svg.setAttribute("height", h);
    // inline, para ganarle a reglas tipo ".sonido svg { width: 20px }"
    it.svg.style.width = w + "px"; it.svg.style.height = h + "px";
    it.svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    it.filtro.setAttribute("x", -12); it.filtro.setAttribute("y", -12);
    it.filtro.setAttribute("width", w + 24); it.filtro.setAttribute("height", h + 24);
    let alto = h;
    if (el.tagName === "DETAILS") alto = el.offsetHeight; // la línea de abajo va al final del details abierto
    for (const lado of it.lados) {
      const sw = anchoDe(el, lado), color = colorDe(el, lado);
      let pts, extra = "";
      if (lado === "caja" || lado === "campo") {
        const r = parseFloat(cs.borderTopLeftRadius) || 0;
        pts = caja(w, h, r, sw, rnd);
      } else if (lado === "barra") {
        pts = linea(w / 2, 0, w / 2, h, rnd);
        extra = ' pathLength="1" class="mano-barra"'; // se dibuja con stroke-dashoffset (ver CSS)
      } else if (lado === "mas") {
        const ps = getComputedStyle(el, "::after");
        const cw = parseFloat(ps.width), ch = parseFloat(ps.height);
        const x0 = w - (parseFloat(ps.right) || 0) - cw, y0 = (parseFloat(ps.top) || h / 2) - ch / 2;
        const msw = Math.max(1.4, parseFloat(ps.borderTopWidth) || 1);
        pts = caja(cw, ch, cw / 2, msw, rnd).map(([x, y]) => [x + x0, y + y0]);
        html += `<path d="${aPath(pts)}" stroke="${ps.borderTopColor}" stroke-width="${msw}"/>`;
        continue;
      } else {
        const y = lado === "arriba" ? sw / 2 : alto - sw / 2;
        pts = linea(0, y, w, y, rnd);
      }
      const guion = el.matches(".postit--vacio") ? ' stroke-dasharray="7 7"' : "";
      html += `<path d="${aPath(pts)}" stroke="${color}" stroke-width="${sw}"${guion}${extra}/>`;
    }
    it.g.innerHTML = html;
  };

  const preparar = (el, lado) => {
    if (items.has(el)) { items.get(el).lados.add(lado); return; }
    const id = "mano-f-" + (++cuenta);
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "mano-trazo");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<filter id="${id}" filterUnits="userSpaceOnUse">` +
      `<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="${cuenta % 7 + 1}" result="ruido"/>` +
      `<feDisplacementMap in="SourceGraphic" in2="ruido" scale="2.4" xChannelSelector="R" yChannelSelector="G"/></filter>` +
      `<g filter="url(#${id})" fill="none" stroke-linecap="round" stroke-linejoin="round"></g>`;
    const esCampo = lado === "campo";
    const host = el.tagName === "DETAILS" ? el.querySelector("summary") || el : esCampo ? el.parentElement : el;
    if (!esCampo && getComputedStyle(el).position === "static") el.style.position = "relative";
    if (host !== el && getComputedStyle(host).position === "static") host.style.position = "relative";
    el.classList.add("mano");
    host.prepend(svg);
    items.set(el, { lados: new Set([lado]), host, svg, g: svg.querySelector("g"), filtro: svg.querySelector("filter"), semilla: cuenta * 7919 });
  };

  REGLAS.forEach(([sel, lado]) => document.querySelectorAll(sel).forEach(el => preparar(el, lado)));

  const ro = new ResizeObserver(entradas => entradas.forEach(e => dibujar(e.target)));
  items.forEach((_, el) => ro.observe(el));
  document.fonts?.ready.then(() => items.forEach((_, el) => dibujar(el)));

  // Hover, foco, :checked: repintar el color cuando cambia el estado
  const repintar = e => {
    for (let n = e.target; n && n !== document; n = n.parentNode) {
      if (items.has(n)) { const el = n; dibujar(el); setTimeout(() => dibujar(el), 220); }
    }
  };
  ["pointerover", "pointerout", "focusin", "focusout", "change"].forEach(t => document.addEventListener(t, repintar, true));
  document.querySelectorAll(".faq details").forEach(d => d.addEventListener("toggle", () => dibujar(d)));
})();
