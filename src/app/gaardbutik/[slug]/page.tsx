import { internationalPhone } from "@/lib/phone";
import { closureNotice } from "../../../../shared/assortment";
import { FarmAssortment } from "@/components/FarmAssortment";
import {FarmProducts} from "@/components/FarmProducts";
import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { locations } from '@/data/locations';
import { siteUrl } from '@/data/site';
import { SiteFooter } from '@/components/SiteFooter';
import { LocationGallery } from '@/components/LocationGallery';
import { LocationActions } from '@/components/LocationActions';
import { Header } from '@/components/Header';
import { descriptionFor, productionDetails } from '../../../../shared/production';
import { profileContent } from '../../../../shared/profile-content';
import { readFarmContent } from '@/lib/farm-content';
import { locationMedia } from '../../../../shared/location-media';
import {readPublicProfiles} from '@/lib/read-public-profiles';
import {applyPublicProfile,mergePublicLocations} from '@/lib/public-profiles';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = true;
export function generateStaticParams() { return locations.map(farm => ({ slug: farm.id })); }
async function findWithContent(slug: string) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 200) notFound();
  const [content,profiles]=await Promise.allSettled([readFarmContent(slug),readPublicProfiles(slug)]);
  const snapshot = profiles.status === "fulfilled" ? profiles.value : {};
  const farm = mergePublicLocations(locations,snapshot).find(f => f.id === slug);
  if (!farm) notFound();
  const profile=snapshot[farm.id];
  return {...applyPublicProfile(farm,profile),editorial:content.status==='fulfilled'?content.value[farm.id]:undefined,products:profile?.products || [],productImageBase:profile?.productImageBase || "",photos:profile?.images??locationMedia[farm.id]?.images};
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const farm = await findWithContent((await params).slug);
  const summary = `${farm.name} i ${farm.city}. ${descriptionFor(farm)}`;
  const description = summary.length > 160 ? `${summary.slice(0, 157).replace(/\s+\S*$/, '')}…` : summary;
  const images = farm.photos?.slice(0, 1).map(photo => ({ url: photo.src, alt: photo.alt, width: photo.width, height: photo.height }));
  return { title: `${farm.name} i ${farm.city} | Din Gårdbutik`, description, alternates: { canonical: `/gaardbutik/${farm.id}` }, openGraph: { title: `${farm.name} i ${farm.city}`, description, url: `/gaardbutik/${farm.id}`, ...(images?.length ? { images } : {}) } };
}
export default async function FarmPage({ params }: Props) {
  const farm = await findWithContent((await params).slug);
  const content = profileContent(farm);
  const methods = productionDetails(farm);
  const media = {...locationMedia[farm.id],images:farm.photos};
  const canonical = `${siteUrl}/gaardbutik/${farm.id}`;
  const sameAs = [farm.website, media?.facebook, media?.instagram].filter(Boolean);
  const schema = { '@context': 'https://schema.org', '@type': 'Store', '@id': `${canonical}#store`, name: farm.name, url: canonical, description: descriptionFor(farm), address: { '@type': 'PostalAddress', streetAddress: farm.address, postalCode: farm.postalCode, addressLocality: farm.city, addressCountry: 'DK' }, geo: { '@type': 'GeoCoordinates', ...farm.coordinates }, ...(farm.phone ? { telephone: internationalPhone(farm.phone) } : {}), ...(sameAs.length ? { sameAs } : {}), ...(media?.images ? { image: media.images.map(p => new URL(p.src,siteUrl).href) } : {}) };
  const notice = closureNotice(farm);
  if (notice) return <div className="profile-page">
    <div className="profile-header-shell"><div className="page-frame"><Header homePage={false} /></div></div>
    <main className="profile-content">
      <h1>{farm.name}</h1>
      <p className="profile-lead">{notice}</p>
      {farm.website && <a href={farm.website}>Læs mere hos {farm.name}</a>}
    </main>
    <div className="page-frame"><SiteFooter /></div>
  </div>;
  return <div className="profile-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
    <div className="profile-header-shell"><div className="page-frame"><Header homePage={false} /></div></div>
    <main>
      <div className="profile-content">
        <div className="profile-overview">
          <header className="profile-heading">
            {media.logo && <Image {...media.logo} alt={media.logo.alt} className="profile-logo" />}
            <h1>{farm.name}</h1>
            <p className="profile-address">
              <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="2.75" />
              </svg>
              {farm.address} · {farm.postalCode} {farm.city}
            </p>
            <LocationActions location={farm} />
          </header>
          <section className="profile-photos" aria-label={`Billeder fra ${farm.name}`}>
            <LocationGallery id={farm.id} images={farm.photos} />
          </section>
          <section className="profile-about">
            <p className="profile-lead">{content.intro}</p>
            <div className="profile-story">{content.paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)}</div>
          </section>
        </div>
        <div className="profile-selection">
          <FarmProducts products={farm.products} base={farm.productImageBase} />
          <FarmAssortment farm={farm} profile />
          <section className="profile-hours" aria-labelledby="profile-hours-title">
            <h2 id="profile-hours-title">Åbningstider</h2>
            <div className="profile-hours-body">
              {farm.openingHoursNote?.trim() ? (
                <>
                  <p>{farm.openingHoursNote.trim()}</p>
                  {farm.openingHoursSource && <a href={farm.openingHoursSource} target="_blank" rel="noreferrer">Se kilden ↗</a>}
                </>
              ) : (
                <>
                  <p>Kontakt gårdbutikken for at få de aktuelle åbningstider.</p>
                  {farm.phone ? (
                    <a href={`tel:${internationalPhone(farm.phone)}`}>Ring på {farm.phone.replace(/(\d{2})(?=\d)/g, '$1 ')}</a>
                  ) : farm.website && (
                    <a href={farm.website} target="_blank" rel="noreferrer">Besøg gårdbutikken online ↗</a>
                  )}
                </>
              )}
            </div>
          </section>
        </div>
        {methods.length > 0 && (
          <section className="profile-methods" aria-labelledby="profile-methods-title">
            <h2 id="profile-methods-title">Forhold</h2>
            <div className="profile-method-list">
              {methods.map(method => (
                <article className="profile-method" key={method.id}>
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    {method.id === 'grass-fed' ? (
                      <path d="M3 20h18M7 20C7 16 5 12 2 9c5 1 8 4 9 11M11 16C10 10 12 6 16 3c-1 4-2 7-1 11M14 20c0-5 3-9 8-11-3 4-4 7-4 11" />
                    ) : method.id === 'spray-free' ? (
                      <path d="M5 21h14M12 21v-6M12 15C6 15 3 12 3 7c6 0 9 3 9 8ZM12 12c0-6 3-9 9-9 0 6-3 9-9 9Z" />
                    ) : (
                      <path d="M3 21 14 10M6 18C2 12 5 6 12 5c4-.5 6-1 8-3 1 10-1 19-11 17" />
                    )}
                  </svg>
                  <div>
                    <h3>{method.label}</h3>
                    {method.note && <p>{method.note}</p>}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
        {media?.videoUrl && <section className="profile-visit">
          {media.videoThumbnail && <a className="visit-thumbnail" href={media.videoUrl} target="_blank" rel="noreferrer" aria-label={`Se vores besøg hos ${farm.name} på Facebook`}><Image {...media.videoThumbnail} alt={media.videoThumbnail.alt} sizes="(max-width: 650px) 60vw, 240px" /><span className="visit-play" aria-hidden="true">▶</span></a>}
          <div className="visit-story"><p className="eyebrow">Med på gårdbesøg</p><h2>Vi har besøgt<br />{farm.name}</h2><p>Kom med ud på gården. Se vores video, mød menneskene bag og få et indblik i stedet, før du selv tager forbi.</p><div className="location-actions preview-actions"><a href={media.videoUrl} target="_blank" rel="noreferrer"><Image className="facebook-button-logo" src="/images/facebook-logo.png" alt="" width={20} height={20} />Se besøget på Facebook</a></div></div>
        </section>}
      </div>
    </main><div className="page-frame"><SiteFooter /></div>
  </div>;
}
