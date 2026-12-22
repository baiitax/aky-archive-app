/**
 * Client/server safe field configuration for the 5 Kano Info pages.
 * ONLY top-level string keys rendered as text in `kano-views.tsx` and top-level `string[]` keys rendered from arrays
 * are editable here. Nested objects/arrays of objects (`bullets`, `sections`, `cards`, `slides`, `landmarks`, `highlights`)
 * and styling/image-path/routing keys are preserved verbatim via merge on save.
 */
export interface KanoFieldSpec {
  pageKey: string;
  label: string;
  publicPath: string;
  strings: { key: string; label: string }[];
  arrays: { key: string; label: string }[];
}

export const KANO_INFO_FIELD_SPECS: KanoFieldSpec[] = [
  {
    pageKey: 'about-kano',
    label: 'About Kano State',
    publicPath: '/about-kano',
    strings: [
      { key: 'h1', label: 'Page Title' },
      { key: 'heading', label: 'Section Heading' },
      { key: 'closingParagraph', label: 'Closing Paragraph' },
      { key: 'imageAlt', label: 'Image Alt Text' },
      { key: 'imageCaption', label: 'Image Caption' },
    ],
    arrays: [{ key: 'paragraphs', label: 'Paragraphs (one paragraph per line)' }],
  },
  {
    pageKey: 'historical-background',
    label: 'Historical Background',
    publicPath: '/historical-background',
    strings: [
      { key: 'h1', label: 'Page Title' },
      { key: 'h2', label: 'Section Heading' },
      { key: 'introParagraph', label: 'Introduction Paragraph' },
      { key: 'figureAlt', label: 'Image Alt Text' },
      { key: 'figureCaption', label: 'Image Caption' },
      { key: 'sidebarPeriodsHeading', label: 'Sidebar Periods Heading' },
      { key: 'sidebarLandmarksHeading', label: 'Sidebar Landmarks Heading' },
    ],
    arrays: [{ key: 'sidebarPeriods', label: 'Sidebar Periods (one item per line)' }],
  },
  {
    pageKey: 'local-government-areas',
    label: 'Local Government Areas',
    publicPath: '/local-government-areas',
    strings: [
      { key: 'h1', label: 'Page Title' },
      { key: 'headerH2', label: 'Header Heading' },
      { key: 'headerP', label: 'Header Text' },
      { key: 'imageAlt', label: 'Map Image Alt Text' },
      { key: 'sidebarHeading', label: 'Sidebar Heading' },
    ],
    arrays: [
      { key: 'lgas', label: 'Local Government Areas (one LGA per line)' },
      { key: 'sidebarParagraphs', label: 'Sidebar Paragraphs (one paragraph per line)' },
    ],
  },
  {
    pageKey: 'economy-and-investment',
    label: 'Economy & Investment',
    publicPath: '/economy-and-investment',
    strings: [
      { key: 'h1', label: 'Page Title' },
      { key: 'heading', label: 'Section Heading' },
      { key: 'imageAlt', label: 'Image Alt Text' },
      { key: 'imageCaption', label: 'Image Caption' },
      { key: 'sectorsHeaderH2', label: 'Economic Sectors Heading' },
      { key: 'sectorsHeaderP', label: 'Economic Sectors Text' },
    ],
    arrays: [{ key: 'paragraphs', label: 'Paragraphs (one paragraph per line)' }],
  },
  {
    pageKey: 'culture-and-tourism',
    label: 'Culture & Tourism',
    publicPath: '/culture-and-tourism',
    strings: [
      { key: 'h1', label: 'Page Title' },
      { key: 'badge', label: 'Badge Text' },
      { key: 'heroH1', label: 'Hero Heading' },
      { key: 'heroLead', label: 'Hero Lead Text' },
      { key: 'heroImageAlt', label: 'Hero Image Alt Text' },
      { key: 'floatingLabel', label: 'Floating Card Label' },
      { key: 'durbarH2', label: 'Durbar Section Heading' },
      { key: 'durbarP', label: 'Durbar Section Text' },
      { key: 'watchBtn', label: 'Watch Button Label' },
      { key: 'planBtn', label: 'Plan Button Label' },
      { key: 'carouselH2', label: 'Highlights Carousel Heading' },
      { key: 'carouselP', label: 'Highlights Carousel Text' },
      { key: 'artsH2', label: 'Traditional Arts Heading' },
      { key: 'artsP', label: 'Traditional Arts Text' },
      { key: 'cuisineH3', label: 'Cuisine Heading' },
      { key: 'cuisineIntro', label: 'Cuisine Intro' },
      { key: 'artH3', label: 'Arts Heading' },
      { key: 'artIntro', label: 'Arts Intro' },
    ],
    arrays: [],
  },
];

export function findKanoSpec(pageKey: string): KanoFieldSpec | undefined {
  return KANO_INFO_FIELD_SPECS.find((s) => s.pageKey === pageKey);
}
