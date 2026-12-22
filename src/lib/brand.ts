/**
 * Verified brand & repository media constants.
 * Every static path here was checked on disk and SHA-verified in MIGRATION_AUDIT.md §11.
 * Nothing in this file is stock, AI-generated, or invented.
 */

export const BRAND = {
  name: 'the AKY ARCHIVE',
  fullName: 'Kano State Government Archive',
  governor: 'Governor Abba K. Yusuf',
  authority: 'Kano State Government · Nigeria',
  motto: 'Work and Progress',
  wideLogo: '/legacy-assets/img/logo.jpg', // 1080x222 solid #015A2C official lockup
  wideLogoW: 1080,
  wideLogoH: 222,
  crest: '/legacy-assets/img/logo.webp', // 556x560 real transparent coat of arms
  crestW: 556,
  crestH: 560,
  paper: '#FAF9F6',
  emerald: '#0B4D32',
  officialGreen: '#015A2C',
} as const;

export interface StaticPhoto {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption?: string;
  tag?: string;
  focusClass?: string;
}

/** Real photographs from legacy `assets/` (verified clean photography — no phone-mockup posters, no template demo stock). */
export const REPO_PHOTOS = {
  kanoAerial: {
    src: '/legacy-assets/img/Council/Kano.webp',
    width: 1280,
    height: 800,
    alt: 'Aerial view of Kano city interchange and urban skyline',
    caption: 'Kano cityscape — aerial view of the interchange and surrounding districts.',
    tag: 'Kano Cityscape',
    focusClass: 'object-center',
  },
  governorParade: {
    src: '/legacy-assets/img/Governor.webp',
    width: 1277,
    height: 912,
    alt: 'Governor Abba Kabir Yusuf reviewing the guard of honour in Kano',
    caption: 'H.E. Governor Abba K. Yusuf at an official ceremonial parade in Kano.',
    tag: 'Official Ceremony',
    focusClass: 'object-center',
  },
  governorPortrait: {
    src: '/legacy-assets/img/AbbaKYusuf.jpg',
    width: 918,
    height: 898,
    alt: 'His Excellency Abba Kabir Yusuf, Executive Governor of Kano State',
    caption: 'H.E. Abba Kabir Yusuf, Executive Governor of Kano State.',
    tag: 'Executive Office',
    focusClass: 'object-top',
  },
  dalaHill: {
    src: '/legacy-assets/img/culture/dala-hill.webp',
    width: 4096,
    height: 3088,
    alt: 'Dala Hill in Kano',
    caption: 'Dala Hill — the historic rise where Kano’s earliest settlement began.',
    tag: 'Origins',
    focusClass: 'object-center',
  },
  kanoChronicle: {
    src: '/legacy-assets/img/culture/kano-chronicle.webp',
    width: 555,
    height: 465,
    alt: 'An illustration representing the Kano Chronicle',
    caption: 'The Kano Chronicle documents centuries of Hausa history.',
    tag: 'Chronicle',
    focusClass: 'object-contain',
  },
  cityWalls: {
    src: '/legacy-assets/img/culture/city-walls.webp',
    width: 720,
    height: 491,
    alt: 'Ancient City Walls of Kano',
    caption: 'The impressive earthen fortifications that once protected the ancient city of Kano.',
    tag: 'Heritage Walls',
    focusClass: 'object-center',
  },
  emirPalace: {
    src: '/legacy-assets/img/culture/emir-palace.webp',
    width: 1440,
    height: 1080,
    alt: 'The Emir’s Palace (Gidan Rumfa) monumental gate',
    caption: "A stunning example of traditional Hausa architecture and the home of the Emir of Kano.",
    tag: 'Royal Heritage',
    focusClass: 'object-center',
  },
  kurmiMarket: {
    src: '/legacy-assets/img/culture/kurmi-market.webp',
    width: 864,
    height: 487,
    alt: 'Kurmi Market, a hub of commerce in Kano',
    caption: "One of West Africa's oldest markets, a bustling center for trade in traditional goods.",
    tag: 'Commerce',
    focusClass: 'object-center',
  },
  dyePits: {
    src: '/legacy-assets/img/culture/dye-pits.webp',
    width: 2200,
    height: 1496,
    alt: 'Kofar Mata traditional dye pits in Kano',
    caption: 'Kofar Mata Dye Pits — traditional textile dyeing heritage in Kano.',
    tag: 'Craft',
    focusClass: 'object-center',
  },
  durbar: {
    src: '/legacy-assets/img/culture/durbar.webp',
    width: 640,
    height: 960,
    alt: 'Durbar Festival royal procession in Kano',
    caption: 'Hawan Sallah (Durbar) — royal procession celebrating Kano’s equestrian heritage.',
    tag: 'Festival',
    focusClass: 'object-center',
  },
  gidanMakama: {
    src: '/legacy-assets/img/culture/gidan-makama.webp',
    width: 460,
    height: 250,
    alt: 'Gidan Makama Museum',
    caption: 'Gidan Makama Museum — historic Hausa courtyard architecture and museum.',
    tag: 'Museum',
    focusClass: 'object-cover',
  },
  kanoMap: {
    src: '/legacy-assets/img/kano-map.webp',
    width: 700,
    height: 495,
    alt: 'Map illustrating the 44 Local Government Areas of Kano State',
    caption: 'Map illustrating the 44 Local Government Areas of Kano State.',
    tag: '44 LGAs',
    focusClass: 'object-contain',
  },
} satisfies Record<string, StaticPhoto>;

export interface SectorCardDef {
  label: string;
  categoryParam: string;
  src: string;
  width: number;
  height: number;
}

/** Exact 8 sector archive cards from legacy `index.php` (`HOME_CONTENT.archiveCategories`), pre-encoded URLs. */
export const SECTOR_CARDS: readonly SectorCardDef[] = [
  { label: 'Infrastructure', categoryParam: 'Infrastructure', src: '/legacy-assets/img/archive/INFRASTRUCTURE.png', width: 1080, height: 1080 },
  { label: 'Health', categoryParam: 'Health', src: '/legacy-assets/img/archive/HEALTH.png', width: 1080, height: 1080 },
  { label: 'Education', categoryParam: 'Education', src: '/legacy-assets/img/archive/EDUCATION.png', width: 1080, height: 1080 },
  { label: 'Economy', categoryParam: 'Economy', src: '/legacy-assets/img/archive/Economy.jpeg', width: 1080, height: 1080 },
  { label: 'Agriculture', categoryParam: 'Agriculture', src: '/legacy-assets/img/archive/AGRIC.png', width: 1080, height: 1080 },
  { label: 'Environment', categoryParam: 'Environment', src: '/legacy-assets/img/archive/ENVIRONMENT.png', width: 1080, height: 1080 },
  { label: 'Civil Service', categoryParam: 'Civil Service', src: '/legacy-assets/img/archive/CIVIL%20SERVICE.png', width: 1080, height: 1080 },
  { label: 'Human Development', categoryParam: 'Human Development', src: '/legacy-assets/img/archive/HUMAN%20DEV.png', width: 1080, height: 1080 },
] as const;

export const KANO_CHAPTERS: readonly {
  key: string;
  href: string;
  label: string;
  shortLabel: string;
  strapline: string;
  photo: StaticPhoto;
}[] = [
  {
    key: 'about-kano',
    href: '/kano/about-kano',
    label: 'About Kano State',
    shortLabel: 'About Kano',
    strapline: 'The Commercial Nerve Center of Northern Nigeria',
    photo: REPO_PHOTOS.kanoMap,
  },
  {
    key: 'historical-background',
    href: '/kano/historical-background',
    label: 'Historical Background',
    shortLabel: 'History',
    strapline: 'The Ancient City-State of Kano',
    photo: REPO_PHOTOS.dalaHill,
  },
  {
    key: 'local-government-areas',
    href: '/kano/local-government-areas',
    label: 'Local Government Areas',
    shortLabel: '44 LGAs',
    strapline: 'The 44 Local Government Areas of Kano State',
    photo: REPO_PHOTOS.kanoMap,
  },
  {
    key: 'economy-and-investment',
    href: '/kano/economy-and-investment',
    label: 'Economy & Investment',
    shortLabel: 'Economy',
    strapline: 'Kano: The Commercial Nerve Center of Northern Nigeria',
    photo: REPO_PHOTOS.kurmiMarket,
  },
  {
    key: 'culture-and-tourism',
    href: '/kano/culture-and-tourism',
    label: 'Culture & Tourism',
    shortLabel: 'Culture & Tourism',
    strapline: 'Heart of Hausaland',
    photo: REPO_PHOTOS.emirPalace,
  },
] as const;

export function formatFileSize(bytes: number | null | undefined): string | null {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes < 0) return null;
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, i);
  return `${i === 0 ? Math.round(val) : val >= 100 ? Math.round(val) : val.toFixed(1)} ${units[i]}`;
}

export function isPortraitImage(width?: number | null, height?: number | null): boolean {
  if (!width || !height) return false;
  return height > width * 1.05;
}
