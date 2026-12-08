import { rawMilkInfo } from '../../../../shared/raw-milk';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { locations } from '@/data/locations';
import { regions } from '@/data/regions';
import { siteUrl } from '@/data/site';
import { SiteFooter } from '@/components/SiteFooter';
import { LocationGallery } from '@/components/LocationGallery';
import { LocationActions } from '@/components/LocationActions';
import { Header } from '@/components/Header';
import { descriptionFor, productionDetails } from '../../../../shared/production';
import { profileContent } from '../../../../shared/profile-content';
import { readFarmContent } from '@/lib/farm-content';
import { locationMedia } from '../../../../shared/location-media';
import type { FarmContent } from '../../../../shared/content-types';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return locations.map(farm => ({ slug: farm.id })); }
function find(slug: string) { const farm = locations.find(f => f.id === slug); if (!farm) notFound(); return farm; }
async function findWithContent(slug: string) {
  const farm = find(slug);
  const records = await readFarmContent(farm.id).catch(():Record<string,FarmContent>=>({}));
  return {...farm,editorial:records[farm.id]};
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const farm = await findWithContent((await params).slug);
  const summary = `${farm.name} i ${farm.city}. ${descriptionFor(farm)}`;
  const description = summary.length > 160 ? `${summary.slice(0, 157).replace(/\s+\S*$/, '')}…` : summary;
  const images = locationMedia[farm.id]?.images?.slice(0, 1).map(photo => ({ url: photo.src, alt: photo.alt, width: photo.width, height: photo.height }));
  return { title: `${farm.name} i ${farm.city} | Din Gårdbutik`, description, alternates: { canonical: `/gaardbutik/${farm.id}` }, openGraph: { title: `${farm.name} i ${farm.city}`, description, url: `/gaardbutik/${farm.id}`, ...(images?.length ? { images } : {}) } };
}
export default async function FarmPage({ params }: Props) {
  const farm = await findWithContent((await params).slug);
  const content = profileContent(farm);
  const methods = productionDetails(farm);
  const milk = rawMilkInfo(farm);
  const media = locationMedia[farm.id];
  const region = regions.find(r => r.id === farm.region)!;
  const canonical = `${siteUrl}/gaardbutik/${farm.id}`;
  const sameAs = [farm.website, media?.facebook, media?.instagram].filter(Boolean);
  const schema = { '@context': 'https://schema.org', '@type': 'Store', '@id': `${canonical}#store`, name: farm.name, url: canonical, description: descriptionFor(farm), address: { '@type': 'PostalAddress', streetAddress: farm.address, postalCode: farm.postalCode, addressLocality: farm.city, addressCountry: 'DK' }, geo: { '@type': 'GeoCoordinates', ...farm.coordinates }, ...(farm.phone ? { telephone: `+45${farm.phone}` } : {}), ...(sameAs.length ? { sameAs } : {}), ...(media?.images ? { image: media.images.map(p => `${siteUrl}${p.src}`) } : {}) };
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(farm.id === 'den-lille-mark' ? `${farm.coordinates.latitude},${farm.coordinates.longitude}` : `${farm.address}, ${farm.postalCode} ${farm.city}`)}`;
  const hero = media?.images?.[0];
  return <div className="profile-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
    <div className="profile-header-shell"><div className="page-frame"><Header homePage={false} /></div></div>
    <main>
      <div className={`profile-hero${hero ? ' has-photo' : ''}`}>
        {hero && <Image className="profile-cover" src={hero.src} alt="" fill sizes="100vw" loading="eager" />}
        <div className="profile-hero-inner">
          {media?.logo && <div className="profile-hero-label"><Image {...media.logo} alt={media.logo.alt} className="profile-logo" /></div>}
          <h1>{farm.name}</h1>
          <p>{farm.address} · {farm.postalCode} {farm.city}</p>
        </div>
      </div>
      <div className="profile-contact"><LocationActions location={farm} /></div>
      <div className="profile-content">
        <div className={`profile-overview${hero ? '' : ' no-gallery'}`}>
          <section className="profile-about">
            <p className="profile-lead">{content.intro}</p>
            <div className="profile-story">{content.paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)}</div>
            {methods.length > 0 && <section className="profile-methods" aria-label="Produktionsforhold">
              <div className="profile-method-list">{methods.map(note => <article className="profile-method" key={note.id}>
                <h4>{note.label}</h4><p>{note.note}</p>
              </article>)}</div>
            </section>}
            {milk && <section className="profile-methods" aria-label="Rå Mælk">
              <article className="profile-method raw-milk-info">
                <h4>Rå Mælk</h4>
                <p>{milk.note}</p>
                <p className="raw-milk-source">{milk.source_url ? <><a href={milk.source_url} target="_blank" rel="noreferrer">Kilde: {milk.source_name ?? "Producenten"}</a> · </> : milk.source_name ? <>{milk.source_name} · </> : null}Oplysninger fra <time dateTime={milk.checked_at}>{milk.checked_at.split('-').reverse().join('.')}</time>. Bekræft pris og tilgængelighed med gården før besøget.</p>
              </article>
            </section>}
          </section>
          {media?.images && <section className="profile-photos" aria-label={`Billeder fra ${farm.name}`}><LocationGallery id={farm.id} /><p className="profile-photo-note">Billeder fra {farm.name}. Udvalget varierer med sæsonen.</p></section>}
        </div>
        {media?.videoUrl && <section className="profile-visit">
          {media.videoThumbnail && <a className="visit-thumbnail" href={media.videoUrl} target="_blank" rel="noreferrer" aria-label={`Se vores besøg hos ${farm.name} på Facebook`}><Image {...media.videoThumbnail} alt={media.videoThumbnail.alt} sizes="(max-width: 650px) 60vw, 240px" /><span className="visit-play" aria-hidden="true">▶</span></a>}
          <div className="visit-story"><p className="eyebrow">Med på gårdbesøg</p><h2>Vi har besøgt<br />{farm.name}</h2><p>Kom med ud på gården. Se vores video, mød menneskene bag og få et indblik i stedet, før du selv tager forbi.</p><div className="location-actions preview-actions"><a href={media.videoUrl} target="_blank" rel="noreferrer"><Image className="facebook-button-logo" src="/images/facebook-logo.png" alt="" width={20} height={20} />Se besøget på Facebook</a></div></div>
        </section>}
        <section className="profile-practical"><div><p className="eyebrow">Godt at vide</p><h2>Planlæg dit besøg</h2></div><div><h3>Her finder du gårdbutikken</h3><address>{farm.address}<br />{farm.postalCode} {farm.city}</address><a href={maps} target="_blank" rel="noreferrer">Åbn i Google Maps</a></div><div><h3>Åbningstider og udvalg</h3><p>{farm.openingHoursNote ?? 'Kontakt gårdbutikken for aktuelle åbningstider og sæsonens udvalg.'}</p>{farm.source && <a href={farm.source} target="_blank" rel="noreferrer">Kilde til oplysningerne</a>}</div></section>
        <div className="profile-more"><span>Find dit næste lokale stop</span><Link href={`/gaardbutikker/${region.id}`}>Flere gårdbutikker i {region.name}</Link></div>
      </div>
    </main><div className="page-frame"><SiteFooter /></div>
  </div>;
}
