import { RegionFilteredList } from "@/components/RegionFilteredList";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { regions, regionArea } from "@/data/regions";
import { SiteFooter } from "@/components/SiteFooter";

type Props = { params: Promise<{ region: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return regions.map((region) => ({ region: region.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { region: id } = await params;
  const region = regions.find((item) => item.id === id);
  if (!region) notFound();
  return {
    alternates: { canonical: `/gaardbutikker/${region.id}` },
    title: `Gårdbutikker ${regionArea(region)} | Din Gårdbutik`,
    description: `${region.introduction} Se adresser, lokale varer og kontaktoplysninger, og planlæg dit besøg.`,
  };
}

export default async function RegionPage({ params }: Props) {
  const { region: id } = await params;
  const region = regions.find((item) => item.id === id);
  if (!region) notFound();


  return (
    <div className="page-frame">
      <header className="site-header">
        <Link className="wordmark" href="/">dingårdbutik</Link>
        <Link href="/#kort">Find på kortet</Link>
      </header>
      <main className="region-page">
        <Link className="back-button" href="/">← Hele Danmark</Link>
        <h1>Gårdbutikker {regionArea(region)}</h1>
        <p className="region-intro">{region.introduction} Her finder du adresser, beskrivelser af udvalget og links til producenterne.</p>
        <p>Kontakt gårdbutikken inden dit besøg for at bekræfte åbningstider og det aktuelle udvalg.</p>
        <RegionFilteredList region={region.id} />
      </main>
      <SiteFooter />
    </div>
  );
}
