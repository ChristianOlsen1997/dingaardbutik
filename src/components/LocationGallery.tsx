'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { useDirectoryContent } from './DirectoryContent';
import { locationMedia, type LocationImage } from '../../shared/location-media';

export function LocationGallery({ id, compact = false, images: initialImages }: { id: string; compact?: boolean; images?: LocationImage[] }) {
  const {profiles}=useDirectoryContent();
  const images=profiles[id]?.images ?? initialImages ?? locationMedia[id]?.images;
  if (!images?.length) return compact ? null : (
    <div className="profile-photo-placeholder">
      <svg aria-hidden="true" width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <rect x="4" y="7" width="40" height="34" rx="6" />
        <circle cx="16" cy="18" r="4" />
        <path d="m4 34 10-8 7 6 11-13 12 13" />
      </svg>
      Ingen billeder endnu
    </div>
  );
  if (!compact) return <Slideshow key={id+images.map(p=>p.src).join('|')} images={images} />;
  const photo = images[0];
  return <div className="location-gallery compact"><Link href={`/gaardbutik/${id}`} aria-label="Om Gårdbutikken">
    <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} sizes="(max-width: 700px) 90vw, 500px" />
  </Link></div>;
}

function Slideshow({ images }: { images: LocationImage[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  function go(next: number) {
    const element = track.current;
    if (!element) return;
    const target = Math.max(0, Math.min(images.length - 1, next));
    element.scrollTo({ left: target * element.clientWidth, behavior: 'instant' });
    setIndex(target);
  }
  return <div className="location-slideshow" role="region" aria-roledescription="billedkarrusel" aria-label="Billeder fra gårdbutikken">
    <div className="gallery-track" ref={track} tabIndex={0} aria-label="Swipe for flere billeder, eller brug piletasterne" onScroll={event => {
      const element = event.currentTarget;
      if (element.clientWidth) setIndex(Math.max(0, Math.min(images.length - 1, Math.round(element.scrollLeft / element.clientWidth))));
    }} onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        go(index + (event.key === 'ArrowRight' ? 1 : -1));
      }
    }}>
      {images.map((photo, i) => <a className="gallery-slide" href={photo.src} target="_blank" rel="noreferrer" key={photo.src} tabIndex={i === index ? 0 : -1} aria-label={`Åbn billede ${i + 1}: ${photo.alt}`}>
        <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} sizes="(max-width: 800px) 95vw, (max-width: 1184px) 48vw, 550px" loading={i === 0 ? 'eager' : 'lazy'} />
      </a>)}
    </div>
    {images.length > 1 && <div className="gallery-controls">
      <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Forrige billede"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg></button>
      <span role="status" aria-live="polite" aria-atomic="true">{index + 1} / {images.length}</span>
      <button type="button" onClick={() => go(index + 1)} disabled={index === images.length - 1} aria-label="Næste billede"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg></button>
    </div>}
    {images.length > 1 && (
      <div className="gallery-thumbs" role="group" aria-label="Vælg billede">
        {images.map((photo, i) => (
          <button
            key={photo.src}
            type="button"
            aria-label={`Vis billede ${i + 1}: ${photo.alt}`}
            aria-current={index === i ? 'true' : undefined}
            onClick={() => go(i)}
          >
            <Image src={photo.src} alt="" width={photo.width} height={photo.height} sizes="130px" />
          </button>
        ))}
      </div>
    )}
  </div>;
}
