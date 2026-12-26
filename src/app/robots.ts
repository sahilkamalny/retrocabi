import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/config';

export default function robots(): MetadataRoute.Robots {
  // Never Disallow /u/ here — social link-preview crawlers (Discord, Reddit) must
  // be able to fetch /u/ pages to read Open Graph meta tags. Search engines skip
  // indexing them via <meta name="robots" content="noindex, nofollow"> and X-Robots-Tag.
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/auth/', '/api/me/'],
    },
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
