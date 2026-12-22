/**
 * VERBATIM strings, URLs, images, and labels from legacy PHP templates.
 * Do not paraphrase, modernize, or reword — constraint: text must match legacy verbatim.
 */
import type { KanoPageKey } from '@/lib/models';

export const SITE_META = {
  title: 'AKY Archive -- Kano State',
  description:
    'A digital archive of the projects, activities, and achievements of the Kano State Government under Governor Abba K. Yusuf.',
  keywords: 'Kano State, Abba Kabir Yusuf, Projects, News, Archive, Government',
  iconLegacyPath: 'assets/img/logo.jpg', // logo.jpg used for both rel="icon" and apple-touch-icon in include/header.php!
  logoLegacyPath: 'assets/img/logo.jpg',
  logoAlt: 'Kano Archive Logo',
  logoWidth: 1080,
  logoHeight: 222,
} as const;

export const TOP_BARS = [
  {
    hashtag: '#AbbaIsWorking',
    links: [
      { href: 'https://twitter.com/search?q=%23AbbaIsWorking', className: 'twitter', icon: 'bi-twitter' },
      { href: 'https://www.facebook.com/hashtag/abbaisworking', className: 'facebook', icon: 'bi-facebook' },
      { href: 'https://www.instagram.com/explore/tags/abbaisworking/', className: 'instagram', icon: 'bi-instagram' },
    ],
  },
  {
    hashtag: "Governor's Official Handles",
    links: [
      { href: 'https://x.com/kyusufabba', className: 'twitter', icon: 'bi-twitter' },
      // Legacy header URL literally contains `shere` — preserved verbatim:
      { href: 'https://www.facebook.com/shere/abba_kabir_yusuf', className: 'facebook', icon: 'bi-facebook' },
      { href: 'https://www.instagram.com/abba_kabir_yusuf/', className: 'instagram', icon: 'bi-instagram' },
    ],
  },
] as const;

export const ABOUT_PAGES_LEGACY_FILES = [
  'about-kano.php',
  'historical-background.php',
  'local-government-areas.php',
  'economy-and-investment.php',
  'culture-and-tourism.php',
] as const;

export const ABOUT_MENU_ITEMS = [
  { label: 'About Kano', legacyHref: 'about-kano.php', href: '/kano/about-kano', key: 'about-kano' as KanoPageKey },
  { label: 'Historical Background', legacyHref: 'historical-background.php', href: '/kano/historical-background', key: 'historical-background' as KanoPageKey },
  { label: 'Local Government Areas', legacyHref: 'local-government-areas.php', href: '/kano/local-government-areas', key: 'local-government-areas' as KanoPageKey },
  { label: 'Economy and Investment', legacyHref: 'economy-and-investment.php', href: '/kano/economy-and-investment', key: 'economy-and-investment' as KanoPageKey },
  { label: 'Culture and Tourism', legacyHref: 'culture-and-tourism.php', href: '/kano/culture-and-tourism', key: 'culture-and-tourism' as KanoPageKey },
] as const;

export const NAV_LABELS = {
  home: 'Home',
  meetTheGovernor: 'Meet The Governor',
  projects: 'Projects',
  aboutUs: 'About Us',
  gallery: 'Gallery',
  videoGallery: "Video's Gallery",
  weeklyRecap: 'Weekly Recap',
  councilMeetings: 'Council Meetings',
  feedback: 'Feedback',
} as const;

export const FOOTER_CONTENT = {
  bgLegacyPath: 'assets/img/archive/SSA.jpeg',
  headings: ['Powered By', 'ABDULLAHI I. IBRAHIM', 'SSA DIGITAL MEDIA'] as const,
  addressLine1: 'Kano State Government House',
  addressLine2: 'Kano, Nigeria',
  phoneLabel: 'Phone:',
  phone: '+234 8067482255',
  emailLabel: 'Email:',
  email: 'info@akyarchive.com',
  socialLinks: [
    { href: 'https://x.com/babarh_', className: 'twitter', icon: 'bi-twitter' },
    { href: 'https://www.facebook.com/babarh_', className: 'facebook', icon: 'bi-facebook' },
    { href: 'https://www.instagram.com/babarh_', className: 'instagram', icon: 'bi-instagram' },
  ],
  copyrightLead: '© Copyright ',
  copyrightStrong: 'AKY Archive 2025',
  copyrightTail: '. All Rights Reserved',
  designedBy: 'Designed by ',
  designerName: 'Mujahhid Y Baita',
  designerUrl: 'https://x.com/itx_baiita',
} as const;

export const HOME_CONTENT = {
  visitSlug: 'Homepage', // exact case used by index.php (`log_page_visit($conn, 'Homepage')`)
  slides: [
    'assets/img/archive/Slider-6.jpeg',
    'assets/img/archive/Slider-5.jpeg',
    'assets/img/archive/Slider-1.jpeg', // index 2 was `.active` in legacy index.php DOM
    'assets/img/archive/Slider-2.jpeg',
    'assets/img/archive/Slider-3.jpeg',
    'assets/img/archive/Slider-4.jpeg',
  ] as const,
  initialActiveSlideIndex: 2,
  prevLabel: 'Previous',
  nextLabel: 'Next',
  archiveSectionTitle: "Governor Abba K. Yusuf's Archive",
  archiveSectionSubtitle: 'A comprehensive repository of projects and initiatives categorized by sector.',
  archiveCategories: [
    { label: 'Infrastructure', image: 'assets/img/archive/INFRASTRUCTURE.png' },
    { label: 'Health', image: 'assets/img/archive/HEALTH.png' },
    { label: 'Education', image: 'assets/img/archive/EDUCATION.png' },
    { label: 'Economy', image: 'assets/img/archive/Economy.jpeg' },
    { label: 'Agriculture', image: 'assets/img/archive/AGRIC.png' },
    { label: 'Environment', image: 'assets/img/archive/ENVIRONMENT.png' },
    { label: 'Civil Service', image: 'assets/img/archive/CIVIL SERVICE.png' },
    { label: 'Human Development', image: 'assets/img/archive/HUMAN DEV.png' },
  ] as const,
  categoryFallbackImage: 'assets/img/Council/slider-1.jpeg', // legacy fallback in `index.php` map
  glanceTitle: 'At a Glance',
  glanceSubtitle: 'Quick links to the latest activities and information from the Kano State Government.',
  latestPrefix: 'Latest:',
  noRecentUpdates: 'No recent updates.',
  viewAllLabel: 'View All',
  glanceRows: [
    {
      label: 'Projects',
      link: '/projects',
      legacyLink: 'project-tracker.php',
      detailsLinkBase: '/projects',
      legacyDetailsLinkBase: 'project-details?id=',
      defaultImage: 'assets/img/archive/projects.jpeg',
    },
    {
      label: 'News',
      // Legacy index.php uses `press_release.jpeg` for News default image — preserved verbatim!
      link: '/news',
      legacyLink: 'news.php',
      detailsLinkBase: '/news',
      legacyDetailsLinkBase: 'news-details?id=',
      defaultImage: 'assets/img/archive/press_release.jpeg',
    },
    {
      label: 'Press Releases',
      link: '/press-releases',
      legacyLink: 'press-releases.php',
      detailsLinkBase: '/press-releases',
      legacyDetailsLinkBase: 'press-release-details?id=',
      defaultImage: 'assets/img/archive/press_release.jpeg',
    },
    {
      label: 'Council Meetings',
      link: '/council-meetings',
      legacyLink: 'council-meetings.php',
      detailsLinkBase: '/council-meetings',
      legacyDetailsLinkBase: 'council-meeting-details?id=',
      defaultImage: 'assets/img/archive/Council 1.jpg',
    },
    {
      label: 'Visitations',
      link: '/governor-visitations',
      legacyLink: 'governor-visitations.php',
      detailsLinkBase: '/governor-visitations',
      legacyDetailsLinkBase: 'visitation-details?id=',
      defaultImage: 'assets/img/archive/Visitation.jpeg',
    },
  ] as const,
} as const;

export const CONTACT_CONTENT = {
  visitSlug: 'contact',
  pageTitle: 'Contact',
  breadcrumbCurrent: 'Contact',
  mapEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3932.946958888433!2d8.51852531526388!3d11.99450999151016!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x11ae816793159275%3A0x4723913c3831f173!2sGovernment%20House%20Kano!5e0!3m2!1sen!2sng!4v1676961268712!5m2!1sen!2sng',
  cards: [
    { icon: 'bi-geo-alt', title: 'Location', text: 'Government House, Kano, Kano State, Nigeria' },
    { icon: 'bi-envelope', title: 'Email', text: 'info@akyarchive.com' },
    { icon: 'bi-telephone', title: 'Call', text: '+234  8067482255' }, // double space preserved verbatim
    { icon: 'bi-clock', title: 'Open Hours', text: 'Monday-Friday: 9AM - 5PM' },
  ],
  formTitle: 'Get in Touch',
  formIntro:
    "Have a question, comment, or suggestion? We'd love to hear from you. Fill out the form below and we will get back to you as soon as possible.",
  placeholders: {
    name: 'Your Name',
    email: 'Your Email',
    subject: 'Subject',
    message: 'Message',
  },
  loadingText: 'Loading',
  sentText: 'Your message has been sent. Thank you!',
  submitText: 'Send Message',
  // Exact error strings in `forms/contact.php`:
  validationError: 'Please fill all fields correctly.',
  serverError: 'Something went wrong. Please try again later.',
} as const;

export const ERROR_404 = {
  code: '404',
  title: 'Page Not Found',
  text: "Sorry, the page you are looking for doesn't exist.",
  buttonText: 'Back to home',
} as const;

export const ERROR_500 = {
  code: '500',
  title: 'Internal Server Error',
  text: 'Sorry, something went wrong on our end. We are working to fix it.',
  buttonText: 'Back to home',
} as const;
