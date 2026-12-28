import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";

/**
 * Puerta de la versión 1 de la experiencia inmersiva
 * (public/experiencia-inmersiva/ver-v1.html).
 *
 * La clave y el link del video NUNCA están en el HTML ni en el JS de la página:
 * este repositorio es público. Viven solo en variables de entorno de Vercel
 * (EXPERIENCIA_V1_CLAVE y EXPERIENCIA_V1_VIDEO_URL) y el link se devuelve
 * únicamente en la respuesta a una clave correcta. Sin esas variables la
 * puerta queda cerrada: no hay clave por defecto en el código.
 */

export const runtime = "nodejs";
/** La respuesta depende de un secreto del servidor: nunca se cachea. */
export const dynamic = "force-dynamic";

const schema = z.object({
  clave: z.string().max(200),
  /** Milisegundos desde que se abrió la página. Señal anti-bot, igual que en los formularios. */
  elapsed: z.number().optional(),
  /** Campo trampa, invisible para personas. */
  website: z.string().optional()
});

/** Mayúsculas, minúsculas y espacios de más dan igual: "Empieza Por  Sentir" entra. */
function normalizar(valor: string): string {
  return valor.normalize("NFKC").replace(/\s+/gu, "").toLocaleLowerCase("es");
}

function iguales(a: string, b: string): boolean {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  // timingSafeEqual exige largos iguales; comparamos igual para no filtrar el largo.
  if (ba.length !== bb.length) {
    timingSafeEqual(ba, ba);
    return false;
  }
  return timingSafeEqual(ba, bb);
}

/**
 * Límite de intentos por IP. En memoria, como el resto de los formularios del
 * sitio: cada instancia de la función tiene su propio contador, así que frena
 * el martilleo desde una IP pero no es una barrera criptográfica. La clave no
 * es adivinable por fuerza bruta en ese margen; si alguna vez hace falta algo
 * más firme, hay que llevar el contador a la base.
 */
const INTENTOS_MAX = 8;
const VENTANA_MS = 10 * 60_000;
const intentos = new Map<string, { fallos: number; ts: number }>();

function registro(ip: string) {
  const ahora = Date.now();
  const previo = intentos.get(ip);
  if (!previo || ahora - previo.ts > VENTANA_MS) {
    const fresco = { fallos: 0, ts: ahora };
    intentos.set(ip, fresco);
    // Limpieza barata para que el Map no crezca sin techo.
    if (intentos.size > 5000) {
      for (const [k, v] of intentos) if (ahora - v.ts > VENTANA_MS) intentos.delete(k);
    }
    return fresco;
  }
  return previo;
}

/** Freno parejo en todas las respuestas, para no dar pistas por el tiempo. */
const esperar = (ms: number) => new Promise(r => setTimeout(r, ms));

export async function POST(req: Request) {
  const clave = process.env.EXPERIENCIA_V1_CLAVE;
  const video = process.env.EXPERIENCIA_V1_VIDEO_URL;
  if (!clave || !video) {
    console.error("[ver-v1] faltan EXPERIENCIA_V1_CLAVE y/o EXPERIENCIA_V1_VIDEO_URL");
    return NextResponse.json({ error: "no_configurado" }, { status: 503 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const cuenta = registro(ip);
  if (cuenta.fallos >= INTENTOS_MAX) {
    return NextResponse.json(
      { error: "demasiados_intentos", esperaMin: Math.ceil((VENTANA_MS - (Date.now() - cuenta.ts)) / 60_000) },
      { status: 429 }
    );
  }

  let cuerpo: unknown;
  try {
    cuerpo = await req.json();
  } catch {
    return NextResponse.json({ error: "clave_invalida" }, { status: 400 });
  }
  const parsed = schema.safeParse(cuerpo);
  if (!parsed.success) return NextResponse.json({ error: "clave_invalida" }, { status: 400 });
  const d = parsed.data;

  await esperar(500);

  // Bot: cayó en el campo trampa o contestó demasiado rápido para ser una persona.
  if ((d.website ?? "") !== "" || (d.elapsed !== undefined && d.elapsed < 1200)) {
    cuenta.fallos += 1;
    return NextResponse.json({ error: "clave_incorrecta", restantes: Math.max(0, INTENTOS_MAX - cuenta.fallos) }, { status: 401 });
  }

  if (!iguales(normalizar(d.clave), normalizar(clave))) {
    cuenta.fallos += 1;
    return NextResponse.json(
      { error: "clave_incorrecta", restantes: Math.max(0, INTENTOS_MAX - cuenta.fallos) },
      { status: 401 }
    );
  }

  intentos.delete(ip);
  return NextResponse.json({ ok: true, video }, { headers: { "Cache-Control": "no-store" } });
}
