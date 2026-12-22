import type { GovernorProfileData } from '@/lib/models';

/**
 * Exact static `$profile` array from `meet-the-governor.php` (lines 8–25) — copied verbatim.
 * Public image `assets/img/AbbaKYusuf.jpg` exists on disk -> mapped to `/legacy-assets/img/AbbaKYusuf.jpg`.
 */

export const GOVERNOR_BIOGRAPHY_PARAGRAPHS = [
  'His Excellency, Engr. Abba Kabir Yusuf, born on January 5, 1963, is the Executive Governor of Kano State. A seasoned civil engineer and politician, he has dedicated his career to public service and the development of Kano State.',
  "Governor Yusuf's journey in public service includes his tenure as the Commissioner of Works, Housing, and Transport from 2011 to 2015, where he oversaw numerous infrastructure projects that have had a lasting impact on the state. His deep understanding of urban and rural development challenges has shaped his people-centric approach to governance.",
  "A graduate of Civil Engineering from Kaduna Polytechnic, he furthered his education with a postgraduate diploma and a master's degree in Business Administration from Bayero University, Kano. His technical expertise, combined with his administrative acumen, provides a solid foundation for his leadership.",
  "As the gubernatorial candidate for the New Nigeria Peoples Party (NNPP) in 2023, his campaign resonated with the people of Kano, leading to his election as the state's leader. His administration is founded on the principles of transparency, accountability, and inclusive development.",
] as const;

export const GOVERNOR_PRIORITIES = [
  'Revitalizing the education sector to provide quality learning for all.',
  'Improving healthcare services and infrastructure across the state.',
  'Fostering economic growth through support for commerce, industry, and agriculture.',
  'Enhancing security to ensure the safety and well-being of all citizens.',
  'Investing in critical infrastructure, including roads, water supply, and urban renewal.',
  'Empowering youth and women through skills acquisition and employment opportunities.',
] as const;

export const GOVERNOR_BIOGRAPHY_HTML = GOVERNOR_BIOGRAPHY_PARAGRAPHS.map((p) => `<p>${p}</p>`).join('\n                    ');

export const GOVERNOR_PROFILE_DATA = {
  name: 'H.E. Abba Kabir Yusuf',
  title: 'Executive Governor of Kano State',
  profileImage: 'assets/img/AbbaKYusuf.jpg',
  defaultAvatarLegacyPath: 'assets/img/default-avatar.png',
  biographyParagraphs: GOVERNOR_BIOGRAPHY_PARAGRAPHS,
  biographyHtml: GOVERNOR_BIOGRAPHY_HTML,
  priorities: GOVERNOR_PRIORITIES,
  prioritiesHtml:
    '<ul>\n' +
    GOVERNOR_PRIORITIES.map((p) => `<li>${p}</li>`).join('\n') +
    '\n</ul>',
  pageH1: 'Meet The Governor',
  pageIntro: "An insight into the life, work, and vision of Kano State's leader.",
  biographyHeading: 'Biography',
  prioritiesHeading: 'Key Priorities',
  handlesLabel: "Governor's Official Handles",
  handles: [
    { href: 'https://x.com/kyusufabba', className: 'twitter', icon: 'bi-twitter' },
    { href: 'https://www.facebook.com/share/1JGSfR3Z4E/', className: 'facebook', icon: 'bi-facebook' },
    { href: 'https://www.instagram.com/abba_kabir_yusuf/', className: 'instagram', icon: 'bi-instagram' },
  ],
} as const;

export const GOVERNOR_SEED_PROFILE: GovernorProfileData & { slug: string } = {
  slug: 'governor-profile',
  name: GOVERNOR_PROFILE_DATA.name,
  title: GOVERNOR_PROFILE_DATA.title,
  profile_image: '/legacy-assets/img/AbbaKYusuf.jpg', // path prefix rewrite `assets/` -> `/legacy-assets/` on verified existing file
  biography: GOVERNOR_BIOGRAPHY_HTML,
  priorities: GOVERNOR_PROFILE_DATA.prioritiesHtml,
};
