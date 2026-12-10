"use server";

import { headers } from "next/headers";
import { checkBotId } from "botid/server";
import { z } from "zod";

import { assessSubscriber } from "@/lib/antispam";
import { avisarEquipo, guardar, limitador } from "@/lib/experiencia-interesados";

/**
 * Landing /experiencia-inmersiva.
 *
 * `anotarse` guarda a quien se anota en Supabase (tabla `experiencia_interesados`)
 * y avisa por mail (ver lib/experiencia-interesados.ts).
 */

async function ipDeLaVisita(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

/* ── Formulario ───────────────────────────────────────────────── */

const opcional = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));

const schema = z.object({
  modo: z.enum(["llevar", "avisar", "presentar"]),
  nombre: z.string().trim().min(1).max(120),
  apellido: opcional(120),
  email: z.string().trim().email().max(200),
  ciudad: z.string().trim().min(1).max(120),
  pais: opcional(80),
  tipoEspacio: opcional(80),
  organizacion: opcional(160),
  emailDestino: z.string().trim().email().max(200).optional().or(z.literal("")),
  vinculo: opcional(120),
  motivo: opcional(2000),
  locale: z.string().max(5).optional(),
  /** Milisegundos que tardó en completarse el form. Vacío = desconocido (no cuenta como bot). */
  elapsed: z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), z.number().optional()),
  /** Campo trampa, invisible para personas. */
  website: z.string().optional()
});

type Datos = z.infer<typeof schema>;

export type AnotarseState = {
  ok?: boolean;
  modo?: Datos["modo"];
  /** Para armar el mensaje que la persona envía desde su correo (modo "presentar"). */
  nombre?: string;
  emailDestino?: string;
  error?: "validation_failed" | "undeliverable_email" | "rate_limit" | "storage_error";
};

const envios = limitador(5);

export async function anotarse(_prev: AnotarseState, formData: FormData): Promise<AnotarseState> {
  if (!envios(await ipDeLaVisita())) return { error: "rate_limit" };

  const parsed = schema.safeParse(Object.fromEntries(formData.entries()));
  const exito = (d: Pick<Datos, "modo" | "nombre" | "emailDestino">): AnotarseState => ({
    ok: true,
    modo: d.modo,
    nombre: d.nombre,
    emailDestino: d.emailDestino || undefined
  });

  // A los bots les simulamos éxito para no darles señal.
  const { isBot } = await checkBotId();
  if (isBot) {
    console.warn("[experiencia] descartado por BotID");
    return { ok: true, modo: parsed.success ? parsed.data.modo : "avisar" };
  }

  if (!parsed.success) return { error: "validation_failed" };
  const data = parsed.data;

  const verdict = await assessSubscriber({
    name: data.nombre,
    email: data.email,
    elapsedMs: data.elapsed ?? null,
    honeypots: [data.website ?? ""]
  });
  if (!verdict.ok) {
    console.warn(`[experiencia] rechazado (${verdict.reason}): ${verdict.detail}`);
    return verdict.reason === "bot" ? { ok: true, modo: data.modo } : { error: "undeliverable_email" };
  }

  if (!(await guardar(data))) return { error: "storage_error" };
  await avisarEquipo(data);
  return exito(data);
}
