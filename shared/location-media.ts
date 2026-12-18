import importedImages from './imported-location-images.json';
export type LocationImage = { src: string; alt: string; caption?: string; width: number; height: number };
export type LocationMedia = { logo?: LocationImage; images?: LocationImage[]; videoUrl?: string; videoThumbnail?: LocationImage; facebook?: string; instagram?: string };
const base = '/images/vestermark-skovlandbrug';
export const locationMedia: Record<string, LocationMedia> = {
  'raevhede': { images: importedImages.raevhede },
  'rixgaarden': { instagram: 'https://www.instagram.com/rixgaarden/' },
  'buresoedal': {
    images: [
      { src: '/images/buresoedal/kvaeg.webp', alt: 'Kvæg på en græsmark hos Buresødal', width: 1600, height: 900 },
      { src: '/images/buresoedal/gaardbutik.webp', alt: 'Buresødals gårdbutik med grøntsager i trækasser og køleskab', width: 1600, height: 900 },
      { src: '/images/buresoedal/kaal.webp', alt: 'Kål på køl i Buresødals gårdbutik', width: 1600, height: 900 },
      { src: '/images/buresoedal/loeg.webp', alt: 'Røde og gule løg i trækasser hos Buresødal', width: 1600, height: 900 },
      { src: '/images/buresoedal/oksekoed.webp', alt: 'Pakker med hakket oksekød i Buresødals gårdbutik', width: 1600, height: 900 },
    ],
  },
  'vestermark-skovlandbrug': {
    logo: { src: `${base}/logo.webp`, alt: 'Vestermark Skovlandbrugs logo', width: 150, height: 84 },
    images: [
      { src: `${base}/skovlandbrug.webp`, alt: 'Rækker af unge træer i skovlandbruget ved Sulsted', width: 1600, height: 1067 },
      { src: `${base}/graeskar.webp`, alt: 'Græskar på marken hos Vestermark Skovlandbrug', width: 1600, height: 1067 },
      { src: `${base}/frugttraeer.webp`, alt: 'Unge træer i efterårslys på gården', width: 1600, height: 1067 },
      { src: `${base}/kastanje.webp`, alt: 'En kastanje på en gren i hænderne på en person', width: 1600, height: 1067 },
      { src: `${base}/pluk-selv-skilt.webp`, alt: 'Gårdens skilt med pluk-selv-blomster', width: 1600, height: 2400 },
      { src: `${base}/livet-paa-gaarden.webp`, alt: 'Arbejdet med træerne hos Vestermark Skovlandbrug', width: 1600, height: 2400 },
    ],
  },
  'copenhagen-goat-milk': {
    videoUrl: 'https://www.facebook.com/reel/2141817236694818',
    videoThumbnail: { src: '/images/visits/copenhagen-goat-milk.webp', alt: 'Thumbnail til vores besøg hos Copenhagen Goat Milk', width: 640, height: 1138 },
    images: [
      {
        "src": "/images/copenhagen-goat-milk/gaardbesoeg-1.webp",
        "alt": "Geder på marken og en ged i en trillebør hos Copenhagen Goat Milk",
        "width": 1200,
        "height": 675
      },
      {
        "src": "/images/copenhagen-goat-milk/gaardbesoeg-2.webp",
        "alt": "En mand blandt geder på marken hos Copenhagen Goat Milk",
        "width": 1200,
        "height": 675
      },
      {
        "src": "/images/copenhagen-goat-milk/gaardbesoeg-3.webp",
        "alt": "Oste, yoghurt og mælk i gårdbutikkens køleskab",
        "width": 1200,
        "height": 675
      },
      {
        "src": "/images/copenhagen-goat-milk/gaardbesoeg-4.webp",
        "alt": "Gårdbutikken hos Copenhagen Goat Milk",
        "width": 1200,
        "height": 675
      }
    ],
  },
  'krastrupsoegaard': { images: importedImages.krastrupsoegaard, videoUrl: 'https://www.facebook.com/reel/1474408214656370', videoThumbnail: { src: '/images/visits/krastrupsoegaard.webp', alt: 'Thumbnail til vores besøg hos Krastrupsøgaard', width: 640, height: 1138 } },
  'rosenbeck': { images: importedImages.rosenbeck },
  'langebjerggaard-eskebjerg': { images: [
  {
    "src": "/images/langebjerggaard-eskebjerg/markedsbod.webp",
    "alt": "Langebjerggårds salgsbod på Grønt Marked med kunder og lammeskind",
    "width": 1600,
    "height": 900
  },
  {
    "src": "/images/langebjerggaard-eskebjerg/lammespegepoelse.webp",
    "alt": "Smagsprøver på lammespegepølse ved Langebjerggårds bod",
    "width": 1600,
    "height": 900
  },
  {
    "src": "/images/langebjerggaard-eskebjerg/kanin.webp",
    "alt": "Vakuumpakket kanin fra Langebjerggård i markedsboden",
    "width": 1600,
    "height": 900
  },
  {
    "src": "/images/langebjerggaard-eskebjerg/koed.webp",
    "alt": "Vakuumpakket kød i Langebjerggårds markedsbod",
    "width": 1600,
    "height": 900
  }
], facebook: 'https://www.facebook.com/langebjerggard', instagram: 'https://www.instagram.com/langebjerggard/' },
};
