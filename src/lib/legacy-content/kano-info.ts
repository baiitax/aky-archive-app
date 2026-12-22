import type { KanoPageKey } from '@/lib/models';

/**
 * ALL hardcoded Kano info page content VERBATIM from:
 * about-kano.php, historical-background.php, local-government-areas.php,
 * economy-and-investment.php, culture-and-tourism.php
 */

export const ABOUT_KANO = {
  slug: 'about-kano' as KanoPageKey,
  visitSlug: 'about-us',
  h1: 'About Kano State',
  breadcrumbParentLabel: 'About Us',
  breadcrumbCurrent: 'About Kano State',
  pageTitleClass: 'page-title bg-success text-white',
  heading: 'The Commercial Nerve Center of Northern Nigeria',
  paragraphs: [
    'Kano State, located in the North-Western region of Nigeria, is the most populous state in the country. Created on May 27, 1967, from part of the Northern Region, it has a rich history that dates back to the ancient Kingdom of Kano.',
    'The state is known as the "Centre of Commerce" due to its long-standing position as a major hub for trade and industry. Its economy is driven by agriculture, manufacturing, and a vibrant informal sector. Key agricultural products include groundnuts, cotton, millet, and sorghum.',
  ],
  bullets: [
    { label: 'Capital:', value: 'Kano City' },
    { label: 'Population:', value: 'Over 20 million people' },
    { label: 'Local Government Areas:', value: '44' },
    { label: 'Languages:', value: 'Hausa is the predominant language.' },
  ],
  closingParagraph:
    'The government of Kano State is committed to fostering sustainable development, improving infrastructure, and creating an enabling environment for investment and growth. This digital archive is part of our commitment to transparency, preserving our heritage, and engaging with our citizens.',
  image: 'assets/img/kano-map.webp',
  imageWidth: 700,
  imageHeight: 495,
  imageAlt: 'Map of Kano State',
  imageCaption: 'Map illustrating the 44 Local Government Areas of Kano State.',
};

export const HISTORICAL_BACKGROUND = {
  slug: 'historical-background' as KanoPageKey,
  visitSlug: 'historical-background',
  h1: 'Historical Background',
  breadcrumbParentLabel: 'About Us',
  breadcrumbCurrent: 'Historical Background',
  pageTitleClass: 'page-title bg-success text-white',
  h2: 'The Ancient City-State of Kano',
  introParagraph:
    'The history of Kano is a rich tapestry that dates back over a millennium, making it one of the oldest major cities in West Africa. Its origins are traced to the Dala Hill, a significant landmark where early settlers practiced ironworking. According to the Kano Chronicle, the first King of Kano, Bagauda, a grandson of the mythical hero Bayajidda, established his rule in the year 999 AD, marking the beginning of the Hausa Kingdom of Kano.',
  figureImage: 'assets/img/culture/kano-chronicle.webp',
  figureImageWidth: 555,
  figureImageHeight: 465,
  figureAlt: 'An illustration representing the Kano Chronicle.',
  figureCaption: 'The Kano Chronicle documents centuries of Hausa history.',
  sections: [
    {
      h3: 'The Hausa Kingdom and Trans-Saharan Trade',
      paragraphs: [
        'Under a long line of Hausa kings, Kano grew into a formidable city-state. Its strategic location made it a crucial hub for the trans-Saharan trade route. Merchants from across North Africa and the Sahel converged on Kano to trade in goods such as salt, gold, ivory, leather, and slaves. The city became renowned for its skilled artisans, particularly in leatherwork, textile dyeing (at the famous Kofar Mata Dye Pits), and metalworking. The construction of the great city walls (Ganuwar Kano) in the 11th and 12th centuries further solidified its status as a major commercial and defensive powerhouse.',
      ],
    },
    {
      h3: 'The Fulani Jihad and the Kano Emirate',
      paragraphs: [
        "The 19th century brought a significant transformation with the Fulani Jihad, led by Usman dan Fodio. In 1807, the last Hausa king was overthrown, and Kano was incorporated into the Sokoto Caliphate. The Fulani established the Kano Emirate, with Suleiman as the first Emir. This period saw the consolidation of Islamic law and learning, and the Emir's Palace (Gidan Rumfa) became the center of political and religious authority, a role it maintains to this day.",
      ],
    },
    {
      h3: 'Colonial Era and Modern Nigeria',
      paragraphs: [
        "In 1903, the British Empire conquered the Kano Emirate and incorporated it into the Protectorate of Northern Nigeria. The British established a new administrative system but largely ruled through the existing Emirate structure. The arrival of the railway from Lagos in 1911 further boosted Kano's commercial importance, connecting it to the sea and global markets.",
        'After Nigeria gained independence in 1960, Kano continued to be a vital center for commerce, culture, and politics. It was the capital of the Northern Region and later became the capital of the newly created Kano State in 1967. Today, Kano remains a bustling metropolis, a testament to its enduring legacy as the "Centre of Commerce" and a cradle of Hausa civilization.',
      ],
    },
  ],
  sidebarPeriodsHeading: 'Key Historical Periods',
  sidebarPeriods: [
    'Hausa Kingdom (999 - 1807)',
    'Kano Emirate (1807 - 1903)',
    'British Colonial Rule (1903 - 1960)',
    'Post-Independence (1960 - Present)',
  ],
  sidebarLandmarksHeading: 'Notable Landmarks',
  landmarks: [
    {
      image: 'assets/img/culture/city-walls.webp',
      width: 720,
      height: 491,
      alt: 'Kano City Walls',
      title: 'Ancient City Walls',
      text: 'A UNESCO World Heritage site candidate.',
    },
    {
      image: 'assets/img/culture/dye-pits.webp',
      width: 2200,
      height: 1496,
      alt: 'Kofar Mata Dye Pits',
      title: 'Kofar Mata Dye Pits',
      text: 'In continuous use for over 500 years.',
    },
  ],
};

export const KANO_LGAS = [
  'Ajingi', 'Albasu', 'Bagwai', 'Bebeji', 'Bichi', 'Bunkure', 'Dala', 'Dambatta', 'Dawakin Kudu', 'Dawakin Tofa',
  'Doguwa', 'Fagge', 'Gabasawa', 'Garko', 'Garun Mallam', 'Gaya', 'Gezawa', 'Ghari', 'Gwale', 'Gwarzo', 'Kabo',
  'Kano Municipal', 'Karaye', 'Kibiya', 'Kiru', 'Kumbotso', 'Kura', 'Madobi', 'Makoda', 'Minjibir',
  'Nassarawa', 'Rano', 'Rimin Gado', 'Rogo', 'Shanono', 'Sumaila', 'Takai', 'Tarauni', 'Tofa', 'Tsanyawa',
  'Tudun Wada', 'Ungogo', 'Warawa', 'Wudil',
] as const;

export const LGA_CHUNKS: string[][] = (() => {
  const sorted = [...KANO_LGAS].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return [sorted.slice(0, 15), sorted.slice(15, 30), sorted.slice(30)];
})();

export const LGAS_CONTENT = {
  slug: 'local-government-areas' as KanoPageKey,
  visitSlug: 'lgas',
  h1: 'Local Government Areas',
  breadcrumbParentLabel: 'About Us',
  breadcrumbCurrent: 'Local Government Areas',
  pageTitleClass: 'page-title light-background',
  headerH2: 'The 44 Local Government Areas of Kano State',
  headerP:
    'Kano State is divided into forty-four (44) Local Government Areas (LGAs), each administered by a Local Government Council. Below is a complete list of the LGAs.',
  lgas: KANO_LGAS,
  image: 'assets/img/kano-map.webp',
  imageWidth: 700,
  imageHeight: 495,
  imageAlt: 'Map of Kano State LGAs',
  sidebarHeading: 'Administrative Structure',
  sidebarParagraphs: [
    'Kano State is one of the 36 states of Nigeria, located in the northern part of the country. The state is further divided into these 44 LGAs to bring governance closer to the people and facilitate grassroots development.',
    'Each LGA is headed by a Chairman, who is the chief executive, and a council of elected councilors representing various wards.',
  ],
  inlineCss: '.lga-list li {\n            padding: 5px 0;\n        }',
};

export const ECONOMY_INVESTMENT = {
  slug: 'economy-and-investment' as KanoPageKey,
  visitSlug: 'economy-investment',
  h1: 'Economy & Investment',
  breadcrumbParentLabel: 'About Us',
  breadcrumbCurrent: 'Economy & Investment',
  pageTitleClass: 'page-title light-background',
  heading: 'Kano: The Commercial Nerve Center of Northern Nigeria',
  paragraphs: [
    "For centuries, Kano has been a pivotal hub of commerce and industry in West Africa. Its strategic location, vast market, and industrious population have cemented its status as the economic powerhouse of Northern Nigeria. The state's economy is diverse, with strong foundations in agriculture, trade, and manufacturing.",
    "The current administration is dedicated to creating a more favorable business environment by investing in infrastructure, security, and technology. We invite local and international investors to explore the immense opportunities Kano has to offer.",
  ],
  image: 'assets/img/culture/kurmi-market.webp',
  imageWidth: 864,
  imageHeight: 487,
  imageAlt: 'Kurmi Market, a hub of commerce',
  imageCaption: 'Kurmi Market, one of the oldest markets in West Africa.',
  sectorsHeaderH2: 'Key Economic Sectors',
  sectorsHeaderP: "Kano's economy is built on several key pillars, each offering unique investment potential.",
  sectors: [
    { icon: 'bi-flower1', delay: '200', title: 'Agriculture', text: 'A leading producer of groundnuts, sorghum, millet, and livestock. Opportunities exist in processing, storage, and export.' },
    { icon: 'bi-shop', delay: '300', title: 'Commerce & Trade', text: 'Home to numerous markets, including the historic Kurmi Market. A major distribution center for goods across the Sahel region.' },
    { icon: 'bi-gear-wide-connected', delay: '400', title: 'Manufacturing', text: 'A strong industrial base in textiles, leather tanning, and food processing. The state is reviving its industrial parks.' },
    { icon: 'bi-laptop', delay: '500', title: 'Technology & Innovation', text: 'A growing tech ecosystem with a focus on fintech and agritech, supported by a young, tech-savvy population.' },
  ],
};

export const CULTURE_TOURISM = {
  slug: 'culture-and-tourism' as KanoPageKey,
  visitSlug: 'culture-tourism',
  h1: 'Culture & Tourism',
  breadcrumbCurrent: 'Culture & Tourism',
  pageTitleClass: 'page-title light-background',
  badge: 'Heart of Hausaland',
  heroH1: 'Explore the Rich Culture of Kano State',
  heroLead:
    'Kano, a historic city-state, is a vibrant hub of culture, tradition, and commerce in Northern Nigeria. With a history stretching back over a thousand years, it offers a unique blend of ancient and modern life.',
  highlights: [
    { icon: 'bi-award', number: '1000+', label: 'Years of History' },
    { icon: 'bi-geo-alt', number: '44', label: 'Local Governments' },
    { icon: 'bi-people', number: '20M+', label: 'People' },
  ],
  heroImage: 'assets/img/Council/Kano.webp',
  heroImageWidth: 1280,
  heroImageHeight: 800,
  heroImageAlt: 'Kano City Gate',
  floatingLabel: 'Center of Commerce',
  cards: [
    {
      icon: 'bi-landmark',
      delay: '100',
      title: 'Historical Landmarks',
      image: 'assets/img/culture/gidan-makama.webp',
      imageWidth: 460,
      imageHeight: 250,
      alt: 'Gidan Makama Museum',
      items: ['Ancient Kano City Walls', 'Gidan Makama Museum', "Emir's Palace (Gidan Rumfa)", 'Dala and Goron Dutse Hills'],
      buttonLabel: 'Explore Landmarks',
    },
    {
      icon: 'bi-trophy',
      delay: '200',
      title: 'Vibrant Festivals',
      image: 'assets/img/culture/durbar.webp',
      imageWidth: 640,
      imageHeight: 960,
      alt: 'Durbar Festival',
      items: ['Hawan Sallah (Durbar)', 'Kano Day Celebration', 'Traditional Wrestling (Kokawa)', 'Cultural Music and Dance'],
      buttonLabel: 'Discover Festivals',
    },
    {
      icon: 'bi-palette',
      delay: '300',
      title: 'Traditional Crafts',
      image: 'assets/img/culture/dye-pits.webp',
      imageWidth: 2200,
      imageHeight: 1496,
      alt: 'Kofar Mata Dye Pits',
      items: ['Kofar Mata Dye Pits', 'Kurmi Market', 'Leatherwork and Pottery', 'Traditional Weaving'],
      buttonLabel: 'See Local Crafts',
    },
  ],
  durbarH2: 'Experience the Durbar Festival',
  durbarP:
    "The Hawan Sallah, or Durbar, is a spectacular royal parade of thousands of horsemen in colorful attire, celebrating the end of Ramadan. It's a testament to Kano's rich equestrian and royal traditions.",
  durbarFeatures: [
    { icon: 'bi-binoculars', title: 'Royal Procession', text: 'See the Emir and his entourage.' },
    { icon: 'bi-music-note-beamed', title: 'Traditional Music', text: 'Hear the sounds of trumpets and drums.' },
    { icon: 'bi-info-circle', title: 'Colorful Pageantry', text: 'A feast for the eyes.' },
  ],
  watchBtn: 'Watch Durbar Video',
  planBtn: 'Plan Your Visit',
  missingVideoLegacyPath: 'assets/img/culture/durbar-video.mp4',
  carouselH2: 'Cultural Highlights',
  carouselP: "Discover the iconic sites and experiences that define Kano's cultural landscape.",
  slides: [
    {
      image: 'assets/img/culture/emir-palace.webp',
      width: 1440,
      height: 1080,
      alt: "Emir's Palace",
      tag: 'Royalty',
      title: "The Emir's Palace",
      text: "A stunning example of traditional Hausa architecture and the home of the Emir of Kano.",
      stats: [
        { icon: 'bi-building', text: 'Historic Structure' },
        { icon: 'bi-shield-check', text: 'Seat of Power' },
      ],
    },
    {
      image: 'assets/img/culture/dala-hill.webp',
      width: 4096,
      height: 3088,
      alt: 'Dala Hill',
      tag: 'History',
      title: 'Dala Hill',
      text: "The legendary hill where Kano's history began, offering panoramic views of the city.",
      stats: [
        { icon: 'bi-compass', text: 'Ancient Settlement' },
        { icon: 'bi-camera', text: 'Scenic Views' },
      ],
    },
    {
      image: 'assets/img/culture/kurmi-market.webp',
      width: 864,
      height: 487,
      alt: 'Kurmi Market',
      tag: 'Commerce',
      title: 'Kurmi Market',
      text: "One of West Africa's oldest markets, a bustling center for trade in traditional goods.",
      stats: [
        { icon: 'bi-shop', text: 'Vibrant Stalls' },
        { icon: 'bi-gem', text: 'Local Crafts' },
      ],
    },
    {
      image: 'assets/img/culture/city-walls.webp',
      width: 720,
      height: 491,
      alt: 'Ancient City Walls',
      tag: 'Defense',
      title: 'Ancient City Walls',
      text: 'The impressive earthen fortifications that once protected the ancient city of Kano.',
      stats: [
        { icon: 'bi-bricks', text: '14km Long' },
        { icon: 'bi-shield-shaded', text: 'Historical Monument' },
      ],
    },
  ],
  swiperConfig: {
    loop: true,
    speed: 800,
    autoplay: { delay: 4000 },
    slidesPerView: 1,
    spaceBetween: 30,
    breakpoints: {
      768: { slidesPerView: 2 },
      1024: { slidesPerView: 3 },
    },
  },
  artsH2: 'Traditional Arts and Cuisine',
  artsP: 'Experience the authentic flavors and artistic expressions of Kano.',
  cuisineH3: 'A Taste of Kano',
  cuisineIntro: "Kano's cuisine is rich and flavorful, reflecting its agricultural abundance. Popular dishes include:",
  cuisineItems: [
    { label: 'Tuwo Shinkafa:', text: 'A thick rice pudding often served with various soups (Miyan Kuka, Miyan Taushe).' },
    { label: 'Suya:', text: 'Spicy skewered meat, a popular street food.' },
    { label: 'Fura da Nono:', text: 'A refreshing drink made from millet and fermented milk.' },
  ],
  artH3: 'Artistic Heritage',
  artIntro: 'Kano is renowned for its traditional arts and crafts, passed down through generations. Key art forms include:',
  artItems: [
    { label: 'Textile Dyeing:', text: 'The famous Kofar Mata dye pits have been in use for over 500 years.' },
    { label: 'Leatherwork:', text: 'High-quality leather goods, from bags to footwear, are a specialty.' },
    { label: 'Pottery:', text: 'Intricately designed pots and ceramics for both functional and decorative use.' },
  ],
};

export const KANO_INFO_SEEDS = [
  { slug: 'about-kano', page_key: 'about-kano', title: ABOUT_KANO.h1, content: ABOUT_KANO as unknown as Record<string, unknown> },
  { slug: 'historical-background', page_key: 'historical-background', title: HISTORICAL_BACKGROUND.h1, content: HISTORICAL_BACKGROUND as unknown as Record<string, unknown> },
  { slug: 'local-government-areas', page_key: 'local-government-areas', title: LGAS_CONTENT.h1, content: LGAS_CONTENT as unknown as Record<string, unknown> },
  { slug: 'economy-and-investment', page_key: 'economy-and-investment', title: ECONOMY_INVESTMENT.h1, content: ECONOMY_INVESTMENT as unknown as Record<string, unknown> },
  { slug: 'culture-and-tourism', page_key: 'culture-and-tourism', title: CULTURE_TOURISM.h1, content: CULTURE_TOURISM as unknown as Record<string, unknown> },
];

export const KANO_PAGE_LABELS = {
  title: 'About Us',
  hubH1: 'About Us',
  items: [
    { label: 'About Kano', h1: 'About Kano State', href: '/kano/about-kano', legacyImage: 'assets/img/kano-map.webp' },
    { label: 'Historical Background', h1: 'Historical Background', href: '/kano/historical-background', legacyImage: 'assets/img/culture/kano-chronicle.webp' },
    { label: 'Local Government Areas', h1: 'Local Government Areas', href: '/kano/local-government-areas', legacyImage: 'assets/img/kano-map.webp' },
    { label: 'Economy and Investment', h1: 'Economy & Investment', href: '/kano/economy-and-investment', legacyImage: 'assets/img/culture/kurmi-market.webp' },
    { label: 'Culture and Tourism', h1: 'Culture & Tourism', href: '/kano/culture-and-tourism', legacyImage: 'assets/img/culture/durbar.webp' },
  ],
} as const;
