"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, X } from "lucide-react";

import { Link } from "@/lib/i18n/navigation";
import { trackEvent } from "@/lib/tracking";

/**
 * Franja fina que lleva a la landing de la Experiencia Inmersiva.
 *
 * Lo visual busca sala de cine: fondo casi negro, un haz de proyector que
 * entra en diagonal y una tira de perforaciones de película abajo. Todo con
 * gradientes CSS, sin imágenes, sin JS y sin movimiento: nada que distraiga
 * ni que moleste a quien prefiere menos animación.
 *
 * Se puede cerrar y no vuelve: la decisión queda en localStorage. No hay
 * modal a propósito: quien llega buscando ayuda no debería encontrarse con
 * una interrupción.
 *
 * Lleva a #sumate, que es donde están las dos puertas que nombra el texto:
 * llevarla a un espacio y anotarse para ir a una función.
 */
const CERRADA = "casacusia:franja-experiencia-cerrada";

export function ExperienciaBanner() {
  // Arranca oculta y se muestra recién en el cliente: así el HTML del
  // servidor no contradice lo que la persona ya decidió.
  const [mostrar, setMostrar] = useState(false);
  const t = useTranslations("experienciaBanner");

  useEffect(() => {
    try {
      setMostrar(window.localStorage.getItem(CERRADA) !== "1");
    } catch {
      // Si el navegador no deja leer localStorage (modo privado, cookies
      // bloqueadas), mostramos la franja igual.
      setMostrar(true);
    }
  }, []);

  function cerrar() {
    setMostrar(false);
    try {
      window.localStorage.setItem(CERRADA, "1");
    } catch {
      // Que no se pueda recordar no es motivo para dejarla abierta ahora.
    }
  }

  if (!mostrar) return null;

  return (
    <div className="relative isolate overflow-hidden bg-[#0B1316] text-white">
      {/* Haz de proyector: entra desde arriba a la izquierda y se abre. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "linear-gradient(101deg, rgba(255,192,1,.42) 0%, rgba(255,192,1,.26) 9%, rgba(180,98,204,.30) 30%, rgba(86,58,179,.24) 52%, rgba(11,19,22,0) 78%)"
        }}
      />
      {/* Perforaciones de película, abajo. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[5px]"
        style={{
          background:
            "repeating-linear-gradient(90deg, rgba(255,249,242,.34) 0 7px, transparent 7px 17px)"
        }}
      />

      <div className="flex items-center justify-center gap-x-3 gap-y-0.5 px-12 py-2.5 text-center sm:px-14">
        <Link
          href="/experiencia-inmersiva#sumate"
          onClick={() => trackEvent("franja_experiencia_click")}
          className="group inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
        >
          <span className="text-sm font-bold">{t("pregunta")}</span>
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-amarillo">
            <ArrowRight
              size={15}
              className="hidden shrink-0 transition-transform group-hover:translate-x-0.5 sm:inline"
              aria-hidden
            />
            {t("accion")}
          </span>
        </Link>
      </div>

      <button
        type="button"
        onClick={cerrar}
        aria-label={t("cerrar")}
        className="absolute right-1 top-0 inline-flex h-11 w-11 items-center justify-center rounded-full sm:top-1/2 sm:-translate-y-1/2 text-white/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
      >
        <X size={18} aria-hidden />
      </button>
    </div>
  );
}
