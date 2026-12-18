import Image from 'next/image';
import { internationalPhone } from "@/lib/phone";
import Link from 'next/link';
import type { DirectoryEntry } from '@/types/locations';
import { locationMedia } from '../../shared/location-media';

export function LocationActions({ location, showProfile = false }: { location: DirectoryEntry; showProfile?: boolean }) {
  const online = location.kind === 'webshop';
  const media = locationMedia[location.id];
  const facebookWebsite = location.website && new URL(location.website).hostname.endsWith('facebook.com');
  const facebook = facebookWebsite ? location.website : media?.facebook;
  const address = online ? '' : location.id === 'den-lille-mark' ? `${location.coordinates.latitude},${location.coordinates.longitude}` : `${location.address}, ${location.postalCode} ${location.city}`;
  return <div className="location-actions preview-actions">
    {showProfile && !online && <Link className="preview-primary" href={`/gaardbutik/${location.id}`}>Om Gårdbutikken</Link>}
    {location.phone && <a href={`tel:${internationalPhone(location.phone)}`} aria-label={`Ring til ${location.name} på ${location.phone}`}><Image className="phone-button-icon" src="/images/phone-icon.png" alt="" width={18} height={18} />{location.phone.replace(/(\d{2})(?=\d)/g, '$1 ')}</a>}
    {facebook && <a href={facebook} target="_blank" rel="noreferrer"><Image className="facebook-button-logo" src="/images/facebook-logo.png" alt="" width={20} height={20} />Facebook</a>}
    {location.website && !facebookWebsite && <a href={location.website} target="_blank" rel="noreferrer">{online ? 'Besøg webshoppen' : 'Hjemmeside'}</a>}
    {media?.instagram && <a href={media.instagram} target="_blank" rel="noreferrer">Instagram</a>}
    {!online && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer"><Image className="maps-button-icon" src="/images/google-maps-icon.png" alt="" width={14} height={20} />Find vej</a>}
  </div>;
}
