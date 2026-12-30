import type { Metadata } from "next";
import Image from "next/image";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";

import { Link } from "@/lib/i18n/navigation";
import { AliadosAuditivos } from "@/components/sections/AliadosAuditivos";
import { getProgramas, getTestimonios, type TestimonioProyecto } from "@/lib/content";
import { buildMetadata } from "@/lib/seo";
import type { Locale } from "@/lib/i18n/config";

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "programas" });
  return buildMetadata({
    title: t("title"),
    description: t("description"),
    path: "/programas",
    locale: locale as Locale
  });
}

const programaAssets: Record<string, { foto?: string; youtubeId?: string; tono: "verde" | "violeta" | "rosa" | "amarillo" | "teal" | "alapar" }> = {
  "alapar":               { foto: "/alapar/momento-abrazo.jpg",                 tono: "alapar" },
  // Arte propio de la experiencia, no una foto de una persona.
  "experiencia-inmersiva": { foto: "/experiencia-inmersiva/media/teaser-poster.jpg", tono: "violeta" },
  "encuentros":           { foto: "/fotos/propuestas/Casacusia_GZ-21.jpg",       tono: "verde" },
  "encuentros-virtuales": { foto: "/fotos-nuevas/eventos/captura-de-pantalla-2025-12-26-a-las-123513-p-m.jpg", tono: "violeta" },
  "red-padres-madres":    { youtubeId: "QQSehCQct20",                           tono: "rosa" },
  "comunidad-whatsapp":   { foto: "/fotos/encuentro-patio.jpg",                  tono: "verde" },
  "podcast":              { foto: "/brand/podcast/spnm-alta.jpg",                tono: "amarillo" },
  "cami":                 { foto: "/fotos/propuestas/DSC00009.jpg",              tono: "teal" },
  "recursera":            { foto: "/fotos/taller-adultos.jpg",                   tono: "rosa" }
};

const slugToProyecto: Record<string, TestimonioProyecto | undefined> = {
  "encuentros":           "encuentros-presenciales",
  "encuentros-virtuales": "encuentros-virtuales",
  "red-padres-madres":    "red-familias",
  "podcast":              "podcast"
};

const tonoBg: Record<string, string> = {
  verde:    "bg-verde-soft",
  violeta:  "bg-violeta-soft",
  rosa:     "bg-rosa-soft",
  amarillo: "bg-amarillo-soft",
  teal:     "bg-brand-teal-soft",
  alapar:   "bg-alapar-rosa-soft"
};

const tonoAccent: Record<string, string> = {
  verde:    "text-verde-dark",
  violeta:  "text-violeta-dark",
  rosa:     "text-rosa-dark",
  amarillo: "text-ink-soft",
  teal:     "text-brand-teal-dark",
  alapar:   "text-alapar-cereza"
};

export default async function ProgramasPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "programas" });
  const programas = getProgramas();

  return (
    <main className="bg-surface-bg">
      {/* Hero con fondo de color */}
      <section className="bg-gradient-to-b from-verde-soft/60 via-verde-soft/30 to-surface-bg pt-20 pb-14 md:pt-24 md:pb-16">
        <div className="container max-w-5xl mx-auto px-4 text-center">
          <p className="font-display text-xs md:text-sm font-semibold uppercase tracking-[0.25em] text-verde-dark mb-4">
            {t("heading")}
          </p>
          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-extrabold text-ink leading-[1.1] tracking-tight">
            {t("heroTitle")}
          </h1>
          <p className="mt-4 text-lg md:text-xl text-ink-soft max-w-2xl mx-auto leading-relaxed">
            {t("heroSub")}
          </p>
        </div>
      </section>

      <div className="container max-w-5xl mx-auto px-4 pb-20 space-y-10 md:space-y-14">
        {programas.map((p, i) => {
          const assets = programaAssets[p.slug] ?? { foto: "/fotos/hero-comunidad.jpg", tono: "teal" as const } as { foto?: string; youtubeId?: string; tono: string };
          const proyecto = slugToProyecto[p.slug];
          const testimonios = proyecto ? getTestimonios({ proyecto, destacados: true }).slice(0, 2) : [];
          const isExternal = p.cta.href.startsWith("http");
          const isInverted = i % 2 === 1;
          // Ojo: se mide sobre el texto del JSON, que siempre está en español.
          // Si se midiera sobre el traducido, en inglés no detectaría nada.
          const proximamente = p.cta.label.toLowerCase().includes("próximamente");

          // Los textos salen de messages/*.json cuando existen; si no, del JSON,
          // que está en español. Mismo criterio que el bloque de la home.
          const campo = (clave: string, porDefecto: string) =>
            t.has(`items.${p.slug}.${clave}`) ? t(`items.${p.slug}.${clave}`) : porDefecto;
          const titulo = campo("titulo", p.titulo);
          const subtitulo = campo("subtitulo", p.subtitulo);
          const resumen = campo("resumen", p.resumen);
          const ctaLabel = campo("cta", p.cta.label);

          return (
            <article
              key={p.slug}
              className={`rounded-3xl overflow-hidden border border-surface-line bg-surface-card grid md:grid-cols-2 ${
                isInverted ? "md:[&>*:first-child]:order-2" : ""
              }`}
            >
              {/* Imagen o YouTube embed */}
              <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[320px]">
                {assets.youtubeId ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${assets.youtubeId}`}
                    title={titulo}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="absolute inset-0 w-full h-full"
                  />
                ) : (
                  <Image
                    src={assets.foto!}
                    alt={titulo}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover"
                  />
                )}
                {proximamente && (
                  <div className="absolute top-4 left-4 inline-flex items-center rounded-full bg-ink/85 text-white px-3 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm">
                    {t("proximamente")}
                  </div>
                )}
                {p.nuevo && (
                  <div className="absolute top-4 left-4 inline-flex items-center rounded-full bg-alapar-ambar text-ink px-3 py-1 text-[10px] font-bold uppercase tracking-wider">
                    {t("nuevo")}
                  </div>
                )}
              </div>

              {/* Contenido */}
              <div className="p-8 md:p-10 flex flex-col">
                <p className={`font-display text-xs font-bold uppercase tracking-[0.2em] ${tonoAccent[assets.tono]}`}>
                  {subtitulo}
                </p>
                <h2 className={`mt-2 font-display text-2xl md:text-3xl font-extrabold leading-tight ${tonoAccent[assets.tono]}`}>
                  {titulo}
                </h2>
                <p className="mt-4 text-ink-soft leading-relaxed">{resumen}</p>

                {testimonios.length > 0 && (
                  <ul className="mt-6 space-y-4">
                    {testimonios.map((tt, idx) => (
                      <li key={tt.id} className={`relative p-5 rounded-2xl ${tonoBg[assets.tono]} ${idx > 0 ? "mt-4" : ""}`}>
                        <span aria-hidden className={`absolute -top-1 left-3 font-bubbles text-4xl leading-none ${tonoAccent[assets.tono]} opacity-40 select-none`}>
                          &ldquo;
                        </span>
                        <p className="font-display text-base md:text-lg font-semibold text-ink leading-snug pl-6">
                          {tt.fraseDestacada ?? tt.texto}
                        </p>
                        <p className="mt-2 text-xs text-ink-muted pl-6">
                          — {tt.autor ?? "Mensaje de la comunidad"}
                          {(tt.contexto ?? tt.ubicacion) && ` · ${tt.contexto ?? tt.ubicacion}`}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-6 flex flex-wrap gap-3">
                  {isExternal ? (
                    <a
                      href={p.cta.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-ink text-white px-5 py-2.5 text-sm font-bold hover:bg-ink-soft transition-colors"
                    >
                      {ctaLabel}
                      <ArrowRight size={14} aria-hidden />
                    </a>
                  ) : (
                    <Link
                      href={p.cta.href}
                      className="inline-flex items-center gap-1.5 rounded-full bg-ink text-white px-5 py-2.5 text-sm font-bold hover:bg-ink-soft transition-colors"
                    >
                      {ctaLabel}
                      <ArrowRight size={14} aria-hidden />
                    </Link>
                  )}
                  {!p.landing && (
                    <Link
                      href={`/programas/${p.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink underline underline-offset-4"
                    >
                      {t("verDetalle")}
                    </Link>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <AliadosAuditivos />
    </main>
  );
}
