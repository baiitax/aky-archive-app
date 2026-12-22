import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'the AKY ARCHIVE — Governor Abba K. Yusuf',
    short_name: 'AKY Archive',
    description:
      'A digital archive of the projects, activities, and achievements of the Kano State Government under Governor Abba K. Yusuf.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAF9F6',
    theme_color: '#0B4D32',
    icons: [
      {
        src: '/legacy-assets/img/logo.jpg',
        sizes: '1080x222',
        type: 'image/jpeg',
      },
      {
        src: '/legacy-assets/img/logo.webp',
        sizes: '556x560',
        type: 'image/webp',
        purpose: 'any',
      },
    ],
  };
}
