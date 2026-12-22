export interface SectorMediaConfig {
  slug: string;
  label: string;
  tagline: string;
  bannerImage: string | null;
  accentClass: string;
}

/**
 * Optional custom banner artwork paths for sector cards and /projects headers.
 * A banner is rendered ONLY when its file actually exists in public/ (checked on
 * the server via `existingPublicImage`). Until custom artwork is supplied, cards
 * and headers render the cohesive emerald (#0B4D32 -> #062417) and brass (#C49B47)
 * geometric surface with zero broken image requests.
 */
export const SECTOR_BANNER_PATHS: Record<string, string> = {
  infrastructure: '/images/categories/infrastructure.jpg',
  health: '/images/categories/health.jpg',
};

export const SECTOR_MEDIA_LIST: SectorMediaConfig[] = [
  {
    slug: 'infrastructure',
    label: 'Infrastructure',
    tagline: 'Roads, bridges, housing, water supply, and public works connecting communities across Kano.',
    bannerImage: SECTOR_BANNER_PATHS.infrastructure,
    accentClass: 'from-[#0B4D32] via-[#0A432B] to-[#062417]',
  },
  {
    slug: 'health',
    label: 'Health',
    tagline: 'Hospitals, primary healthcare centres, medical equipment, and public health interventions.',
    bannerImage: SECTOR_BANNER_PATHS.health,
    accentClass: 'from-[#0C5A43] via-[#094531] to-[#062417]',
  },
  {
    slug: 'education',
    label: 'Education',
    tagline: 'Schools, classrooms, learning materials, and tertiary institution development.',
    bannerImage: null,
    accentClass: 'from-[#113F35] via-[#0B332B] to-[#062417]',
  },
  {
    slug: 'economy',
    label: 'Economy',
    tagline: 'Markets, trade corridors, industrial estates, and economic empowerment programmes.',
    bannerImage: null,
    accentClass: 'from-[#17482B] via-[#0E3622] to-[#062417]',
  },
  {
    slug: 'agriculture',
    label: 'Agriculture',
    tagline: 'Food security, irrigation schemes, farm inputs, and agro-processing value chains.',
    bannerImage: null,
    accentClass: 'from-[#1B542F] via-[#113D23] to-[#062417]',
  },
  {
    slug: 'environment',
    label: 'Environment',
    tagline: 'Tree planting, urban sanitation, drainage, erosion control, and cleaner cities.',
    bannerImage: null,
    accentClass: 'from-[#0E6147] via-[#094532] to-[#062417]',
  },
];

export const SECTOR_MEDIA: Record<string, SectorMediaConfig> = Object.fromEntries(
  SECTOR_MEDIA_LIST.map((item) => [item.slug, item]),
);

export function getSectorHref(config: SectorMediaConfig): string {
  return `/projects?category=${encodeURIComponent(config.label)}`;
}

export function resolveSectorByCategory(name?: string | null): SectorMediaConfig | null {
  if (!name) return null;
  const needle = name.trim().toLowerCase();
  if (!needle) return null;
  return (
    SECTOR_MEDIA_LIST.find(
      (s) => s.label.toLowerCase() === needle || s.slug.toLowerCase() === needle,
    ) ?? null
  );
}
