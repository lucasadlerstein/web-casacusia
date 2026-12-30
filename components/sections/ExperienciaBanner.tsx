"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, X } from "lucide-react";

import { Link } from "@/lib/i18n/navigation";
import { trackEvent } from "@/lib/tracking";

/**
 * Franja fina que lleva a la landing de la Experiencia Inmersiva.
 *
 * Se puede cerrar y no vuelve a aparecer: la decisión queda en
 * localStorage. No hay modal a propósito: quien llega buscando ayuda no
 * debería encontrarse con una interrupción.
 *
 * No menciona fechas ni salas porque todavía no hay ninguna confirmada, y
 * no enlaza a ver-v1, que es privada y con clave.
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
    <div className="relative bg-ink text-surface-bg">
      <div className="flex items-center justify-center gap-2 px-12 py-2.5 text-center sm:px-14">
        <Link
          href="/experiencia-inmersiva"
          onClick={() => trackEvent("franja_experiencia_click")}
          className="group inline-flex items-center gap-2 text-sm font-bold underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
        >
          <span>{t("texto")}</span>
          <ArrowRight
            size={16}
            className="shrink-0 transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </Link>
      </div>
      <button
        type="button"
        onClick={cerrar}
        aria-label={t("cerrar")}
        className="absolute right-1 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-surface-bg/80 transition-colors hover:bg-white/10 hover:text-surface-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
      >
        <X size={18} aria-hidden />
      </button>
    </div>
  );
}
