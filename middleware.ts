import { NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./lib/i18n/navigation";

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

  // Antes mandábamos a /en a quien entrara desde un país no hispanohablante,
  // según x-vercel-ip-country. Eso hacía dos cosas no buscadas:
  //   1. Googlebot rastrea casi siempre desde IPs de Estados Unidos, así que
  //      recibía un 307 a /en y terminaba indexando el sitio en inglés. Por eso
  //      "casacusia" aparecía en inglés en Google.
  //   2. Una persona hispanohablante de viaje, o detrás de una VPN, caía en
  //      inglés sin haberlo pedido.
  // Ahora el idioma por defecto es el español para todo el mundo. El inglés se
  // elige: entrando a /en o con el botón de idioma, y esa elección queda
  // guardada en la cookie NEXT_LOCALE. /en sigue accesible e indexable.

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
