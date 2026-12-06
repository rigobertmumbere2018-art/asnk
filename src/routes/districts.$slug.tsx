import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, MapPin, Mail, Phone, Users, UserRound, Building2, FileText } from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { supabase } from "@/integrations/supabase/client";
import { DISTRICT_ACTIVITIES, formatActivityDate } from "@/data/district-activities";

export const Route = createFileRoute("/districts/$slug")({
  head: () => ({
    meta: [
      { title: "Fiche du district — Scouts du Nord-Kivu" },
      { name: "description", content: "Informations officielles et groupes scouts du district." },
    ],
  }),
  component: Page,
});

type District = {
  id: string;
  slug: string;
  name: string;
  code: string | null;
  description: string | null;
  history: string | null;
  office_address: string | null;
  phone: string | null;
  professional_email: string | null;
  other_contacts: unknown;
  social_links: unknown;
};

type ScoutGroup = {
  id: string;
  name: string;
  locality: string | null;
  description: string | null;
  young_members: number;
  adult_volunteers: number;
};

type DistrictReference = {
  administrative_center: string | null;
  localities: string[];
  reference_group_count: number | null;
  reference_person_count: number | null;
  reference_source: string | null;
  reference_date: string | null;
};

const VERIFIED_REFERENCE_FIELDS: Record<string, { groups?: boolean; people?: boolean }> = {
  butembo: { groups: true, people: true },
  lubero: { groups: true, people: true },
  luholu: { groups: true, people: true },
  mughulungu: { groups: true, people: true },
  nyiragongo: { people: true },
};

const DISTRICTS_AWAITING_RECONCILIATION = new Set([
  "beni-territoire", "beni-ville", "goma", "masisi", "rutshuru", "walikale",
]);

const DISTRICT_FALLBACKS: Record<string, { name: string; code: string }> = {
  "beni-territoire": { name: "District Scout de Beni Territoire", code: "DSBT" },
  "beni-ville": { name: "District Scout de Beni Ville", code: "DSBV" },
  butembo: { name: "District Scout de Butembo", code: "DSB" },
  goma: { name: "District Scout de Goma", code: "DSG" },
  lubero: { name: "District Scout de Lubero", code: "DSL" },
  masisi: { name: "District Scout de Masisi", code: "DSM" },
  mughulungu: { name: "District Scout de Mughulungu", code: "DSMU" },
  nyiragongo: { name: "District Scout de Nyiragongo", code: "DSN" },
  rutshuru: { name: "District Scout de Rutshuru", code: "DSR" },
  walikale: { name: "District Scout de Walikale", code: "DSW" },
  luholu: { name: "District Scout de la Luholu", code: "DSLH" },
};

function parseList(value: unknown): Array<{ label?: string; name?: string; url?: string; value?: string }> {
  if (Array.isArray(value)) return value as Array<{ label?: string; name?: string; url?: string; value?: string }>;
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? parsed as Array<{ label?: string; name?: string; url?: string; value?: string }> : [];
    } catch { return []; }
  }
  return [];
}

function present(value: string | null | undefined) {
  return value?.trim() || null;
}

function referenceDate(value: string | null | undefined) {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(new Date(`${value}T12:00:00`));
}

function Page() {
  const { slug } = Route.useParams();
  const [district, setDistrict] = useState<District | null>(null);
  const [groups, setGroups] = useState<ScoutGroup[]>([]);
  const [reference, setReference] = useState<DistrictReference | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(false);
      setGroups([]);
      setReference(null);
      const { data, error: districtError } = await supabase
        .from("districts")
        .select("id, slug, name, code, description, history, office_address, phone, professional_email, other_contacts, social_links")
        .eq("slug", slug)
        .maybeSingle();
      if (!active) return;
      if (districtError) {
        const fallback = DISTRICT_FALLBACKS[slug];
        if (!fallback) {
          setError(true);
          setDistrict(null);
        } else {
          setDistrict({
            id: slug,
            slug,
            name: fallback.name,
            code: fallback.code,
            description: null,
            history: null,
            office_address: null,
            phone: null,
            professional_email: null,
            other_contacts: null,
            social_links: null,
          });
        }
        setGroups([]);
        setLoading(false);
        return;
      }
      if (!data) {
        const fallback = DISTRICT_FALLBACKS[slug];
        if (!fallback) {
          setError(true);
          setDistrict(null);
        } else {
          setDistrict({
            id: slug,
            slug,
            name: fallback.name,
            code: fallback.code,
            description: null,
            history: null,
            office_address: null,
            phone: null,
            professional_email: null,
            other_contacts: null,
            social_links: null,
          });
        }
        setGroups([]);
        setLoading(false);
        return;
      }
      setDistrict(data as District);
      const [groupsResult, referenceResult] = await Promise.all([
        supabase
          .from("scout_groups")
          .select("id, name, locality, description, young_members, adult_volunteers")
          .eq("district_id", data.id)
          .eq("status", "approved")
          .order("name", { ascending: true }),
        fetch(`/api/district-reference?slug=${encodeURIComponent(slug)}`)
          .then(response => response.ok ? response.json() : null)
          .catch(() => null),
      ]);
      if (!active) return;
      setGroups((groupsResult.data ?? []) as ScoutGroup[]);
      setReference((referenceResult?.data?.[0] ?? null) as DistrictReference | null);
      setLoading(false);
    })();
    return () => { active = false; };
  }, [slug]);

  const verifiedFields = district ? VERIFIED_REFERENCE_FIELDS[district.slug] : undefined;
  const referenceGroupCount = verifiedFields?.groups ? Number(reference?.reference_group_count) || null : null;
  const referencePersonCount = verifiedFields?.people ? Number(reference?.reference_person_count) || null : null;
  const socialLinks = district ? parseList(district.social_links) : [];
  const contacts = district ? parseList(district.other_contacts) : [];
  const displayCode = district?.slug === "luholu" ? "DSLH" : district?.code;

  if (loading) {
    return <section className="mx-auto flex min-h-[50vh] max-w-7xl items-center justify-center px-5"><Loader2 className="size-7 animate-spin text-white/60" /></section>;
  }

  if (error || !district) {
    return (
      <>
        <PageHero eyebrow="Districts ASNK" title="Fiche du district indisponible." lead="Cette fiche n'est pas encore disponible ou n'a pas pu être chargée." />
        <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
          <Link to="/districts" className="inline-flex items-center gap-2 text-sm text-scout-green"><ArrowLeft className="size-4" /> Retour aux districts</Link>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHero eyebrow={displayCode || "District ASNK"} title={district.name} lead={present(district.description) ?? undefined} />
      <section className="mx-auto max-w-7xl px-5 py-14 lg:px-8">
        <Link to="/districts" className="mb-8 inline-flex items-center gap-2 text-sm text-scout-green transition hover:text-white">
          <ArrowLeft className="size-4" /> Retour aux districts
        </Link>

        <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
          <div className="space-y-6">
            {present(district.history) && <article className="rounded-2xl border border-white/10 bg-card p-6 sm:p-8">
              <h2 className="text-xl font-semibold text-white">Historique du district</h2>
              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-white/65">{present(district.history)}</p>
            </article>}
            {groups.length > 0 && <article className="rounded-2xl border border-white/10 bg-card p-6 sm:p-8">
              <h2 className="text-xl font-semibold text-white">Groupes scouts</h2>
              <p className="mt-2 text-xs text-white/45">{groups.length.toLocaleString("fr-FR")} groupes publiés</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {groups.map(group => (
                    <div key={group.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
                      <h3 className="font-semibold text-white">{group.name}</h3>
                      {present(group.locality) && <p className="mt-1 text-sm text-white/55">{present(group.locality)}</p>}
                      {present(group.description) && <p className="mt-3 text-sm text-white/65">{present(group.description)}</p>}
                      {(Number(group.young_members) > 0 || Number(group.adult_volunteers) > 0) && <div className="mt-4 flex flex-wrap gap-4 text-xs text-white/60">
                        {Number(group.young_members) > 0 && <span className="inline-flex items-center gap-1.5"><Users className="size-3.5 text-scout-green" /> {Number(group.young_members).toLocaleString("fr-FR")} jeunes</span>}
                        {Number(group.adult_volunteers) > 0 && <span className="inline-flex items-center gap-1.5"><UserRound className="size-3.5 text-scout-green" /> {Number(group.adult_volunteers).toLocaleString("fr-FR")} adultes</span>}
                      </div>}
                    </div>
                  ))}
              </div>
            </article>}

            {DISTRICT_ACTIVITIES.some(activity => activity.districtSlug === district.slug) && <article className="rounded-2xl border border-white/10 bg-card p-6 sm:p-8">
              <h2 className="text-xl font-semibold text-white">Activités du district</h2>
              {DISTRICT_ACTIVITIES.filter(activity => activity.districtSlug === district.slug).length > 0 && (
                <div className="mt-5 space-y-4">
                  {DISTRICT_ACTIVITIES.filter(activity => activity.districtSlug === district.slug).map(activity => {
                    const activityDate = new Date(activity.date + "T23:59:59");
                    const today = new Date();
                    const status = activityDate < new Date(today.getFullYear(), today.getMonth(), today.getDate())
                      ? "Activité terminée"
                      : activity.date === today.toISOString().slice(0, 10) ? "En cours / aujourd’hui" : "À venir";
                    return (
                      <div key={activity.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-full bg-scout-green/10 px-3 py-1 text-scout-green">{status}</span>
                          <span className="text-white/50">{formatActivityDate(activity.date)}</span>
                        </div>
                        <h3 className="mt-3 font-semibold text-white">{activity.title}</h3>
                        <p className="mt-2 text-sm leading-6 text-white/65">{activity.description}</p>
                        <p className="mt-3 text-xs text-white/50">{activity.location}{activity.time ? " · " + activity.time : ""}</p>
                        {activity.image && <img src={activity.image} alt={activity.title} loading="lazy" className="mt-4 max-h-80 w-full rounded-lg object-contain" />}
                      </div>
                    );
                  })}
                </div>
              )}
            </article>}
          </div>

          <aside className="space-y-6">
            {(present(reference?.administrative_center) || present(district.office_address) || present(district.phone) || present(district.professional_email) || contacts.length > 0 || socialLinks.some(link => link.url && /^https?:\/\//i.test(link.url))) && <article className="rounded-2xl border border-white/10 bg-card p-6">
              <h2 className="text-lg font-semibold text-white">Centre administratif et contacts</h2>
              {present(reference?.administrative_center) && <p className="mt-4 flex items-start gap-2 text-sm text-white/75"><Building2 className="mt-0.5 size-4 shrink-0 text-scout-green" />{present(reference?.administrative_center)}</p>}
              {(present(district.office_address) || present(district.phone) || present(district.professional_email)) && <div className="mt-4 space-y-3 text-sm text-white/60">
                {present(district.office_address) && <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-scout-green" /> {present(district.office_address)}</p>}
                {present(district.phone) && <p className="flex items-center gap-2"><Phone className="size-4 shrink-0 text-scout-green" /> {present(district.phone)}</p>}
                {present(district.professional_email) && <p className="flex items-center gap-2 break-all"><Mail className="size-4 shrink-0 text-scout-green" /> {present(district.professional_email)}</p>}
              </div>}
              {reference?.localities?.length > 0 && <div className="mt-4 border-t border-white/10 pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-white/45">Localités de référence</h3>
                <ul className="mt-2 space-y-1 text-sm text-white/60">{reference.localities.map(locality => <li key={locality}>{locality}</li>)}</ul>
              </div>}
              {contacts.length > 0 && (
                <div className="mt-5 border-t border-white/10 pt-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-white/45">Autres contacts</h3>
                  <ul className="mt-3 space-y-2 text-sm text-white/65">
                    {contacts.map((contact, i) => <li key={i}>{contact.label || contact.name || "Contact"}{contact.value ? ": " + contact.value : ""}</li>)}
                  </ul>
                </div>
              )}
              {socialLinks.some(link => link.url && /^https?:\/\//i.test(link.url)) && (
                <div className="mt-5 border-t border-white/10 pt-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-white/45">Réseaux sociaux</h3>
                  <ul className="mt-3 space-y-2 text-sm">
                    {socialLinks.filter(link => link.url && /^https?:\/\//i.test(link.url)).map((link, i) => (
                      <li key={i}>
                        <a className="text-scout-green hover:text-white" href={link.url} target="_blank" rel="noreferrer">{link.label || link.name || link.url}</a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>}

            {(referenceGroupCount || referencePersonCount || DISTRICTS_AWAITING_RECONCILIATION.has(district.slug)) && <article className="rounded-2xl border border-white/10 bg-card p-6">
              <h2 className="text-lg font-semibold text-white">Repères statistiques documentés</h2>
              {(referenceGroupCount || referencePersonCount) && <div className="mt-4 grid grid-cols-2 gap-3">
                {referenceGroupCount && <div><p className="text-2xl font-semibold text-white">{referenceGroupCount.toLocaleString("fr-FR")}</p><p className="text-xs text-white/45">Groupes dans la source</p></div>}
                {referencePersonCount && <div><p className="text-2xl font-semibold text-white">{referencePersonCount.toLocaleString("fr-FR")}</p><p className="text-xs text-white/45">Personnes dans la source</p></div>}
              </div>}
              {district.slug === "luholu" && <div className="mt-4 space-y-2 border-t border-white/10 pt-4 text-sm text-white/65">
                <p>3 490 jeunes, dont 568 filles.</p>
                <p>580 adultes, dont 138 femmes.</p>
              </div>}
              {DISTRICTS_AWAITING_RECONCILIATION.has(district.slug) && <p className="mt-4 text-sm leading-6 text-white/60">Les chiffres des documents transmis présentent des écarts ou nécessitent une relecture. Ils ne sont pas affichés comme statistiques validées.</p>}
              {present(reference?.reference_source) && <p className="mt-4 flex items-start gap-2 border-t border-white/10 pt-4 text-xs leading-5 text-white/45"><FileText className="mt-0.5 size-3.5 shrink-0" />{present(reference?.reference_source)}{reference?.reference_date ? ` · ${referenceDate(reference.reference_date)}` : ""}</p>}
            </article>}
          </aside>
        </div>
      </section>
    </>
  );
}
