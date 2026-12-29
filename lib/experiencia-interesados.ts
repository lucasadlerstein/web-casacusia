/**
 * Experiencia inmersiva: lo que comparten el server action del formulario
 * (página para empresas) y la ruta /api/experiencia (landing estática).
 * Guarda a quien se anota en Supabase (tabla `experiencia_interesados`) y
 * avisa por mail.
 */

export type Modo = "llevar" | "avisar" | "presentar";

export type Interesado = {
  modo: Modo;
  /** Título del aviso por mail. Si no viene se usa el del modo. */
  etiqueta?: string;
  /** Qué página originó la anotación. Si no viene, la columna usa su default. */
  source?: string;
  nombre: string;
  apellido?: string;
  email: string;
  /** Algunos pedidos (p. ej. la clave de la versión 1) no la piden. */
  ciudad?: string;
  pais?: string;
  tipoEspacio?: string;
  organizacion?: string;
  emailDestino?: string;
  vinculo?: string;
  motivo?: string;
  locale?: string;
};

export function limitador(limite: number, ventanaMs = 60_000) {
  const cubos = new Map<string, { count: number; ts: number }>();
  return (ip: string): boolean => {
    const ahora = Date.now();
    const previo = cubos.get(ip);
    if (!previo || ahora - previo.ts > ventanaMs) {
      cubos.set(ip, { count: 1, ts: ahora });
      return true;
    }
    if (previo.count >= limite) return false;
    previo.count += 1;
    return true;
  };
}

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const FROM_EMAIL = process.env.CONTACT_FROM_EMAIL ?? "Casacusia Web <somos@casacusia.org>";
/** A quién le llega cada respuesta. Lucas pidió recibirlas él (2026-12-10). */
const NOTIFY_TO = process.env.EXPERIENCIA_NOTIFY_TO ?? "lucas@casacusia.org";

const MODO_LABEL: Record<Modo, string> = {
  llevar: "Quiere llevarla a su espacio",
  avisar: "Pide aviso de función en su ciudad",
  presentar: "Quiere presentarla en su trabajo"
};

export async function guardar(data: Interesado): Promise<boolean> {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    console.info("[experiencia] anotación (sin DB configurada)", {
      modo: data.modo,
      email: data.email.replace(/(.{2}).+(@.+)/, "$1***$2"),
      ciudad: data.ciudad ?? "(no la pidió)"
    });
    return true;
  }
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/experiencia_interesados`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        Prefer: "return=minimal"
      },
      body: JSON.stringify({
        modo: data.modo,
        nombre: data.nombre,
        apellido: data.apellido || null,
        email: data.email.toLowerCase(),
        // La columna es NOT NULL y hay formularios que no piden la ciudad.
        ciudad: data.ciudad?.trim() || "(no la pidió)",
        pais: data.pais || null,
        tipo_espacio: data.tipoEspacio || null,
        organizacion: data.organizacion || null,
        email_destino: data.emailDestino ? data.emailDestino.toLowerCase() : null,
        vinculo: data.vinculo || null,
        motivo: data.motivo || null,
        locale: data.locale ?? null,
        ...(data.source ? { source: data.source } : {})
      })
    });
    if (!res.ok) {
      console.error("[experiencia] supabase error", res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("[experiencia] supabase fetch failed", err);
    return false;
  }
}

/** Aviso al equipo. Si falla no bloquea: el dato ya quedó guardado. */
export async function avisarEquipo(data: Interesado): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("[experiencia] RESEND_API_KEY no configurada — aviso NO enviado");
    return;
  }
  const dato = (valor: string | undefined) => valor || "(no lo dejó)";
  const titulo = data.etiqueta ?? MODO_LABEL[data.modo];
  const text = [
    `${titulo} — Experiencia inmersiva «¿Cómo oye quien no oye?»`,
    "",
    `Nombre: ${data.nombre} ${data.apellido ?? ""}`.trim(),
    `Email: ${data.email}`,
    ...(data.ciudad ? [`Ciudad: ${data.ciudad}${data.pais ? `, ${data.pais}` : ""}`] : []),
    ...(data.tipoEspacio ? [`Tipo de espacio: ${data.tipoEspacio}`] : []),
    `Organización: ${dato(data.organizacion)}`,
    ...(data.vinculo ? [`Vínculo con la hipoacusia: ${data.vinculo}`] : []),
    ...(data.motivo ? ["", "Por qué le interesa:", data.motivo] : []),
    "",
    SUPABASE_URL && SUPABASE_SERVICE_KEY
      ? "Todas las anotaciones están en Supabase, tabla experiencia_interesados."
      : "ATENCIÓN: esta respuesta NO quedó guardada en la base de datos (faltan SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en Vercel). Guardá este mail."
  ].join("\n");
  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [NOTIFY_TO],
        reply_to: data.email,
        subject: `[Experiencia inmersiva] ${titulo}: ${data.nombre} ${data.apellido ?? ""}${data.ciudad ? ` (${data.ciudad})` : ""}`,
        text
      })
    });
    if (!res.ok) console.error("[experiencia] Resend", res.status, await res.text());
  } catch (err) {
    console.error("[experiencia] error de red al avisar", err);
  }
}

