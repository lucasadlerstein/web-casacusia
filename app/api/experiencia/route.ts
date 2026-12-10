import { NextResponse } from "next/server";
import { z } from "zod";

import { assessSubscriber } from "@/lib/antispam";
import { avisarEquipo, guardar, limitador, type Modo } from "@/lib/experiencia-interesados";

/**
 * Formularios de la landing estática /experiencia-inmersiva
 * (public/experiencia-inmersiva/index.html, hecha por Valentino y Beltrán).
 *
 * Es una ruta y no un Server Action, a diferencia del resto de los formularios
 * del sitio, porque esa página es HTML suelto: no puede invocar una action.
 * Por lo mismo no pasa por BotID (no carga el cliente de Next): se defiende con
 * campo trampa, tiempo de llenado, validación del mail y límite por IP.
 *
 * Cada ficha manda un JSON con `intencion` y sus campos (ver main.js).
 */

const MODOS: Record<string, Modo> = { llevarla: "llevar", avisarme: "avisar", presentarla: "presentar" };

const opcional = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));

const schema = z.object({
  intencion: z.enum(["llevarla", "avisarme", "presentarla"]),
  nombre: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  ciudad: z.string().trim().min(1).max(120),
  espacio: opcional(80),
  organizacion: opcional(160),
  vinculo: opcional(120),
  /** Milisegundos desde que se abrió la página. */
  elapsed: z.number().optional(),
  /** Campo trampa, invisible para personas. */
  website: z.string().optional()
});

const envios = limitador(5);

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!envios(ip)) return NextResponse.json({ error: "rate_limit" }, { status: 429 });

  let cuerpo: unknown;
  try {
    cuerpo = await req.json();
  } catch {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }
  const parsed = schema.safeParse(cuerpo);
  if (!parsed.success) return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  const d = parsed.data;

  const verdict = await assessSubscriber({
    name: d.nombre,
    email: d.email,
    elapsedMs: d.elapsed ?? null,
    honeypots: [d.website ?? ""]
  });
  if (!verdict.ok) {
    console.warn(`[experiencia] rechazado (${verdict.reason}): ${verdict.detail}`);
    // A los bots les simulamos éxito para no darles señal.
    if (verdict.reason === "bot") return NextResponse.json({ ok: true });
    return NextResponse.json({ error: "undeliverable_email" }, { status: 422 });
  }

  const interesado = {
    modo: MODOS[d.intencion] ?? "avisar",
    nombre: d.nombre,
    email: d.email,
    ciudad: d.ciudad,
    tipoEspacio: d.espacio || undefined,
    organizacion: d.organizacion || undefined,
    vinculo: d.vinculo || undefined,
    locale: "es"
  };
  if (!(await guardar(interesado))) return NextResponse.json({ error: "storage_error" }, { status: 500 });
  await avisarEquipo(interesado);
  return NextResponse.json({ ok: true });
}
