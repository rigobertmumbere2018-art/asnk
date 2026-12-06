import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHero } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/districts")({
  head: () => ({
    meta: [
      { title: "Les Districts — Scouts du Nord-Kivu" },
      { name: "description", content: "Découvrez les onze districts de l'Association des Scouts du Nord-Kivu." },
      { property: "og:title", content: "Les Districts scouts du Nord-Kivu" },
      { property: "og:description", content: "Les onze districts de l'ASNK." },
    ],
  }),
  component: Page,
});

type District = {
  id: string;
  slug: string;
  name: string;
  code: string;
  displayName: string;
};

type DistrictReferenceSummary = { slug: string; administrative_center: string | null };

const DISTRICT_LIST: District[] = [
  { id: "beni-territoire", slug: "beni-territoire", name: "District Scout de Beni Territoire", displayName: "Beni Territoire", code: "DSBT" },
  { id: "beni-ville", slug: "beni-ville", name: "District Scout de Beni Ville", displayName: "Beni Ville", code: "DSBV" },
  { id: "butembo", slug: "butembo", name: "District Scout de Butembo", displayName: "Butembo", code: "DSB" },
  { id: "goma", slug: "goma", name: "District Scout de Goma", displayName: "Goma", code: "DSG" },
  { id: "lubero", slug: "lubero", name: "District Scout de Lubero", displayName: "Lubero", code: "DSL" },
  { id: "masisi", slug: "masisi", name: "District Scout de Masisi", displayName: "Masisi", code: "DSM" },
  { id: "mughulungu", slug: "mughulungu", name: "District Scout de Mughulungu", displayName: "Mughulungu", code: "DSMU" },
  { id: "nyiragongo", slug: "nyiragongo", name: "District Scout de Nyiragongo", displayName: "Nyiragongo", code: "DSN" },
  { id: "rutshuru", slug: "rutshuru", name: "District Scout de Rutshuru", displayName: "Rutshuru", code: "DSR" },
  { id: "walikale", slug: "walikale", name: "District Scout de Walikale", displayName: "Walikale", code: "DSW" },
  { id: "luholu", slug: "luholu", name: "District Scout de la Luholu", displayName: "Luholu", code: "DSLH" },
];

function Page() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [districts, setDistricts] = useState<District[]>(DISTRICT_LIST);
  const [centers, setCenters] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;

    void (async () => {
      const [districtResult, referenceResult] = await Promise.all([
        supabase.from("districts").select("id, slug, name").order("name", { ascending: true }),
        fetch("/api/district-reference").then(response => response.ok ? response.json() : null).catch(() => null),
      ]);

      const data = districtResult.data;
      if (!active || !Array.isArray(data) || data.length === 0) return;

      const savedBySlug = new Map(
        (data as Array<{ id: string; slug: string; name: string }>).map((district) => [district.slug, district]),
      );

      setDistricts(
        DISTRICT_LIST.map((fallback) => ({
          ...fallback,
          ...(savedBySlug.get(fallback.slug) ?? {}),
          code: fallback.code,
          displayName: fallback.displayName,
        })),
      );
      const references = (referenceResult?.data ?? []) as DistrictReferenceSummary[];
      setCenters(Object.fromEntries(references.flatMap(reference => {
        const center = reference.administrative_center?.trim();
        return center ? [[reference.slug, center]] : [];
      })));
    })();

    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      {pathname === "/districts" && (
        <>
      <PageHero
        eyebrow="Les Districts"
        title="Onze districts au cœur du Nord-Kivu."
        lead="Explorez les onze districts qui structurent le mouvement scout à travers la province."
      />
      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {districts.map((district, i) => (
            <Reveal key={district.id} delay={i * 45}>
              <Link
                to="/districts/$slug"
                params={{ slug: district.slug }}
                aria-label={`Ouvrir la fiche du district ${district.displayName} — ${district.code}`}
                className="group relative flex min-h-36 h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition duration-300 hover:-translate-y-1 hover:border-scout-green/50 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-scout-green"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-[0.22em] text-scout-green">
                    {district.code}
                  </span>
                  <span aria-hidden="true" className="text-lg text-white/35 transition group-hover:translate-x-1 group-hover:text-scout-green">
                    ↗
                  </span>
                </div>
                <h2 className="mt-8 max-w-[17rem] text-xl font-semibold leading-snug text-white">
                  {district.displayName}
                </h2>
                {centers[district.slug] && <p className="mt-2 text-sm text-white/55">Centre administratif · {centers[district.slug]}</p>}
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
        </>
      )}
      <Outlet />
    </>
  );
}
