import rawMilkFarms from "./raw-milk-farms.json";
import { locationMedia } from '../../../shared/location-media';
import type { Farm, FarmImage } from '../../../shared/types/farm';

// Static asset references also work before the website photos have been deployed.
const bundledImages: Record<string, number[]> = {
  buresoedal: [
    require('../../../public/images/buresoedal/kvaeg.webp'),
    require('../../../public/images/buresoedal/gaardbutik.webp'),
    require('../../../public/images/buresoedal/kaal.webp'),
    require('../../../public/images/buresoedal/loeg.webp'),
    require('../../../public/images/buresoedal/oksekoed.webp'),
  ],
};

/** Supply editorial photos when the database has no gallery. Keep uploaded galleries intact. */
export function withEditorialImages<T extends { id: string; gallery_managed?: boolean; farm_images?: FarmImage[] }>(farm: T): T {
  if (farm.gallery_managed || farm.farm_images?.length) return farm;
  const photos = locationMedia[farm.id]?.images;
  if (!photos?.length) return farm;
  return { ...farm, farm_images: photos.map((photo, index) => ({
    id: farm.id + '-editorial-' + index, farm_id: farm.id,
    url: 'https://www.dingaardbutik.dk' + photo.src,
    ...(bundledImages[farm.id]?.[index] !== undefined ? { local_source: bundledImages[farm.id][index] } : {}),
    alt_text: photo.alt, caption: null, sort_order: index,
  })) };
}

/** Keep this verified listing available until the remote catalogue is updated. */
export function withEditorialFarms<T extends Farm>(farms: T[]): (T | Farm)[] {
  const missingMilkFarms = (rawMilkFarms as Farm[]).filter(entry => !farms.some(farm => farm.id === entry.id));
  const catalogue: (T | Farm)[] = [...farms, ...missingMilkFarms];
  const id = 'langebjerggaard-eskebjerg';
  if (catalogue.some(farm => farm.id === id)) return catalogue;
  return [...catalogue, {
    id, kind: 'farm', name: 'Langebjerggård',
    description: 'Gårdbutik ved Eskebjerg med æg, kylling, kaninkød, lammekød og røgvarer samt uld, strikkevarer, honning, øl og marmelade. Spørg gården om sæsonens udvalg.',
    region_id: 'sjaelland', address: 'Alleshavevej 66', postal_code: '4593', city: 'Eskebjerg',
    latitude: 55.730364258441014, longitude: 11.216133529194355,
    phone: '22969684', website_url: 'https://langebjerggard.dk/',
    facebook_url: 'https://www.facebook.com/langebjerggard',
    source_url: 'https://aabentlandbrug.dk/besoeg-en-gaardbutik/kort/langebjerggaard/',
    legacy_map_position: { x: 447.7, y: 511.6 }, opening_hours_note: null,
    timezone: 'Europe/Copenhagen', published: true,
  }];
}
