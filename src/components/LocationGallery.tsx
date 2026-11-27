'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { locationMedia, type LocationImage } from '../../shared/location-media';

export function LocationGallery({ id, compact = false }: { id: string; compact?: boolean }) {
  const media = locationMedia[id];
  if (!media?.images?.length) return null;
  if (!compact) return <Slideshow key={id} images={media.images} />;
  const photo = media.images[0];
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
        <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} sizes="(max-width: 870px) 90vw, 780px" loading={i === 0 ? 'eager' : 'lazy'} />
      </a>)}
    </div>
    {images.length > 1 && <div className="gallery-controls">
      <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Forrige billede"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg></button>
      <span role="status" aria-live="polite" aria-atomic="true">{index + 1} / {images.length}</span>
      <button type="button" onClick={() => go(index + 1)} disabled={index === images.length - 1} aria-label="Næste billede"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg></button>
    </div>}
  </div>;
}
