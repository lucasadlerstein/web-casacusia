"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";

import type { AlaParContent } from "@/lib/content";
import { AlaParButton, alaParButtonClasses, type AlaParSize, type AlaParVariant } from "./AlaParButton";

type ModalContent = AlaParContent["modal"];

const Ctx = createContext<{ abrir: () => void } | null>(null);

/** Botón que abre el modal de "Quiero acompañamiento". Mismo look que AlaParButton. */
export function AcompanamientoButton({
  variant = "cereza",
  size = "md",
  className,
  children
}: {
  variant?: AlaParVariant;
  size?: AlaParSize;
  className?: string;
  children: ReactNode;
}) {
  const ctx = useContext(Ctx);
  return (
    <button type="button" onClick={ctx?.abrir} className={alaParButtonClasses(variant, size, className)}>
      {children}
    </button>
  );
}

/**
 * Provee el modal de "Quiero acompañamiento": cuenta que las Duplas empiezan en
 * marzo de 2027, lleva al formulario e invita a los grupos y encuentros.
 * Usa <dialog> nativo: foco atrapado, Esc cierra, fondo bloqueado.
 */
export function AcompanamientoProvider({ modal, children }: { modal: ModalContent; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [abierto, setAbierto] = useState(false);

  const abrir = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    if (!el.open) el.showModal();
    setAbierto(true);
  }, []);

  const cerrar = useCallback(() => {
    ref.current?.close();
  }, []);

  return (
    <Ctx.Provider value={{ abrir }}>
      {children}
      <dialog
        ref={ref}
        onClose={() => setAbierto(false)}
        onClick={(e) => {
          // Clic en el fondo (fuera del panel) cierra.
          if (e.target === e.currentTarget) cerrar();
        }}
        aria-labelledby="alapar-modal-titulo"
        className="m-auto w-[min(92vw,34rem)] rounded-[2rem] bg-alapar-crema p-0 text-ink shadow-[0_40px_90px_-30px_rgba(110,19,53,0.6)] backdrop:bg-alapar-cereza-deep/70 backdrop:backdrop-blur-sm open:animate-[alapar-rise_300ms_var(--ease-out)_both]"
      >
        {abierto && <ModalBody modal={modal} cerrar={cerrar} />}
      </dialog>
    </Ctx.Provider>
  );
}

function ModalBody({ modal, cerrar }: { modal: ModalContent; cerrar: () => void }) {
  return (
    <div className="relative px-6 pb-6 pt-7 sm:px-8 sm:pb-8">
      <button
        type="button"
        onClick={cerrar}
        aria-label={modal.cerrar}
        className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-alapar-cereza/10 hover:text-alapar-cereza"
      >
        <X size={20} aria-hidden="true" />
      </button>

      <span className="flex -space-x-1" aria-hidden="true">
        <span className="h-3 w-3 rounded-full bg-alapar-naranja" />
        <span className="h-3 w-3 rounded-full bg-alapar-rosa" />
      </span>

      <h2 id="alapar-modal-titulo" className="mt-4 pr-10 font-onest text-2xl font-extrabold leading-tight text-alapar-cereza sm:text-[1.9rem]">
        {modal.titulo}
      </h2>
      {modal.parrafos.map((p) => (
        <p key={p} className="mt-3 text-base leading-relaxed text-ink-soft">
          {p}
        </p>
      ))}

      <div className="mt-6 flex flex-col gap-3">
        <AlaParButton href={modal.hrefFormulario} variant="cereza" size="lg">
          {modal.ctaFormulario}
        </AlaParButton>
        <div className="grid gap-3 sm:grid-cols-2">
          <AlaParButton href={modal.hrefGrupos} variant="outline">
            {modal.ctaGrupos}
          </AlaParButton>
          <AlaParButton href={modal.hrefEncuentros} variant="outline">
            {modal.ctaEncuentros}
          </AlaParButton>
        </div>
      </div>
    </div>
  );
}
