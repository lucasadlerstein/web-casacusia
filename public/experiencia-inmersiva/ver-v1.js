/* =========================================================
   Casacusia · Experiencia inmersiva · Ver la versión 1
   Dos formularios:
     1. La clave, que valida el servidor y devuelve el link del video.
     2. El pedido de clave, que va al mismo endpoint que la landing.
   Acá no hay ni clave ni link: los dos viven en variables de entorno.
   ========================================================= */
(() => {
  "use strict";

  const meta = n => document.querySelector(`meta[name="${n}"]`)?.content.trim() || "";
  const abierta = performance.now();
  /** Hace cuánto se abrió la página. Señal anti-bot para el servidor. */
  const desdeQueAbrio = () => Math.round(performance.now() - abierta);

  /* ---------- 1. La clave ---------- */
  const form = document.querySelector("[data-clave-form]");
  const claveEndpoint = meta("casacusia-clave-endpoint");

  if (form && claveEndpoint) {
    const input = form.querySelector('input[name="clave"]');
    const boton = form.querySelector('button[type="submit"]');
    const error = form.querySelector("[data-clave-error]");
    const listo = document.querySelector("[data-clave-ok]");
    const link = document.querySelector("[data-clave-video]");

    const avisar = texto => {
      error.textContent = texto;
      error.hidden = false;
      input.setAttribute("aria-invalid", "true");
      input.focus();
    };
    const limpiar = () => {
      error.hidden = true;
      error.textContent = "";
      input.removeAttribute("aria-invalid");
    };

    input.addEventListener("input", () => { if (!error.hidden) limpiar(); });

    form.addEventListener("submit", async e => {
      e.preventDefault();
      const clave = input.value.trim();
      if (!clave) { avisar("Escribí la clave para entrar."); return; }

      limpiar();
      boton.disabled = true;
      form.setAttribute("aria-busy", "true");

      try {
        const r = await fetch(claveEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            clave,
            elapsed: desdeQueAbrio(),
            website: form.querySelector('input[name="website"]').value
          })
        });
        const data = await r.json().catch(() => ({}));

        if (r.ok && data.ok && data.video) {
          form.hidden = true;
          listo.hidden = false;
          link.href = data.video;
          // Que quien usa teclado o lector de pantalla caiga en el botón del video.
          link.focus();
          return;
        }

        if (r.status === 429) {
          const min = Number(data.esperaMin) || 10;
          avisar(`Demasiados intentos. Probá de nuevo en ${min} minuto${min === 1 ? "" : "s"}.`);
        } else if (r.status === 503) {
          avisar("El acceso todavía no está configurado. Escribinos a lucas@casacusia.org.");
        } else if (typeof data.restantes === "number" && data.restantes <= 3) {
          avisar(`Esa clave no es. Te ${data.restantes === 1 ? "queda 1 intento" : `quedan ${data.restantes} intentos`}.`);
        } else {
          avisar("Esa clave no es. Fijate que esté completa y volvé a probar.");
        }
      } catch (err) {
        console.error("Error al validar la clave", err);
        avisar("No pudimos verificar la clave. Revisá tu conexión y probá de nuevo.");
      } finally {
        boton.disabled = false;
        form.removeAttribute("aria-busy");
      }
    });
  }

  /* ---------- 2. Pedido de clave ----------
     Mismo camino que los formularios de la landing: JSON por POST a
     <meta name="casacusia-form-endpoint">. */
  const endpoint = meta("casacusia-form-endpoint");
  document.querySelectorAll("[data-form]").forEach(f => f.addEventListener("submit", async e => {
    e.preventDefault();
    if (!f.reportValidity()) return;
    if (!endpoint) { console.warn("Formulario sin endpoint: no se envió."); f.classList.add("enviado"); return; }

    const boton = f.querySelector('button[type="submit"]');
    if (boton) boton.disabled = true;
    try {
      const datos = Object.fromEntries(new FormData(f));
      datos.pagina = location.href;
      datos.elapsed = desdeQueAbrio();
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(datos)
      });
      if (!r.ok) throw new Error(r.status);
      f.classList.add("enviado");
      f.reset();
      f.querySelector(".form__ok")?.focus?.();
    } catch (err) {
      console.error("Error al enviar el formulario", err);
      alert("No pudimos enviar el pedido. Probá de nuevo en un rato o escribinos a lucas@casacusia.org.");
    } finally {
      if (boton) boton.disabled = false;
    }
  }));
})();
