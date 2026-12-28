import { NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./lib/i18n/navigation";

/**
 * Países donde el idioma local es español (oficial o de facto).
 * Visitantes desde estos países ven español por defecto.
 * Visitantes desde cualquier otro país son redirigidos a /en.
 */
const HISPANIC_COUNTRIES: ReadonlySet<string> = new Set([
  "AR", // Argentina
  "BO", // Bolivia
  "CL", // Chile
  "CO", // Colombia
  "CR", // Costa Rica
  "CU", // Cuba
  "DO", // República Dominicana
  "EC", // Ecuador
  "ES", // España
  "GQ", // Guinea Ecuatorial
  "GT", // Guatemala
  "HN", // Honduras
  "MX", // México
  "NI", // Nicaragua
  "PA", // Panamá
  "PE", // Perú
  "PR", // Puerto Rico
  "PY", // Paraguay
  "SV", // El Salvador
  "UY", // Uruguay
  "VE"  // Venezuela
]);

const intlMiddleware = createMiddleware(routing);

/**
 * Contenido demo del WordPress anterior que Google todavía rastrea.
 * Respondemos 410 Gone para que lo saque del índice más rápido que un 404.
 */
const LEGACY_GONE = /^\/(campaigns|campaign_category|cmsms_profiles)(\/|$)/;

/**
 * La landing de la experiencia inmersiva es un sitio estático
 * (public/experiencia-inmersiva/), solo en español. Se sirve en
 * /experiencia-inmersiva sin pasar por next-intl ni por la redirección por
 * país; con prefijo de idioma, vuelve a la dirección sin prefijo.
 * Las subpáginas (/empresas, /pruebas) siguen siendo de Next.
 */
const EXPERIENCIA = /^\/(?:(es|en)\/)?experiencia-inmersiva\/?$/;

/**
 * /experiencia-inmersiva/ver-v1: la versión 1 del video, detrás de clave.
 * También es HTML suelto (public/experiencia-inmersiva/ver-v1.html) y también
 * solo en español. Es privada: se sirve con noindex y queda fuera del sitemap.
 * La clave la valida el servidor en /api/experiencia/ver-v1; acá no hay nada
 * secreto.
 */
const VER_V1 = /^\/(?:(es|en)\/)?experiencia-inmersiva\/ver-v1\/?$/;
const SIN_BUSCADORES = "noindex, nofollow, noarchive, nosnippet";

export default function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

  const verV1 = VER_V1.exec(path);
  if (verV1) {
    const url = req.nextUrl.clone();
    if (verV1[1]) {
      url.pathname = "/experiencia-inmersiva/ver-v1";
      return NextResponse.redirect(url);
    }
    url.pathname = "/experiencia-inmersiva/ver-v1.html";
    return NextResponse.rewrite(url, { headers: { "X-Robots-Tag": SIN_BUSCADORES } });
  }

  const experiencia = EXPERIENCIA.exec(path);
  if (experiencia) {
    const url = req.nextUrl.clone();
    if (experiencia[1]) {
      url.pathname = "/experiencia-inmersiva";
      return NextResponse.redirect(url);
    }
    url.pathname = "/experiencia-inmersiva/index.html";
    return NextResponse.rewrite(url);
  }

  if (LEGACY_GONE.test(path)) {
    return new NextResponse("Gone", { status: 410 });
  }
  const hasLocalePrefix = /^\/(es|en)(\/|$)/.test(path);
  const userChoseLocale = req.cookies.has("NEXT_LOCALE");

  // Solo redirigimos cuando:
  //   - No hay prefijo de locale en la URL (ej. el visitante llegó a "/" o "/programas")
  //   - El usuario no eligió manualmente un idioma (sin cookie NEXT_LOCALE)
  //   - Vercel detectó el país y NO es hispanohablante
  if (!hasLocalePrefix && !userChoseLocale) {
    const country = req.headers.get("x-vercel-ip-country");
    if (country && !HISPANIC_COUNTRIES.has(country)) {
      const url = req.nextUrl.clone();
      url.pathname = `/en${path === "/" ? "" : path}`;
      return NextResponse.redirect(url);
    }
  }

  // Forzar español por default: next-intl puede redirigir a /en si el
  // navegador tiene Accept-Language: en. Sobreescribimos el header para
  // que siempre caiga en español salvo que el middleware ya haya decidido /en.
  if (!hasLocalePrefix && !userChoseLocale) {
    const headers = new Headers(req.headers);
    headers.set("Accept-Language", "es");
    const rewritten = new NextRequest(req.url, { headers });
    return intlMiddleware(rewritten);
  }

  return intlMiddleware(req);
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"]
};
