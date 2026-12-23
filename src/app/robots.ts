import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/login', '/signup', '/payments', '/privacy', '/terms'],
        disallow: ['/api/', '/delete-account'],
      },
    ],
    sitemap: 'https://nimora-ai.vercel.app/sitemap.xml',
  };
}
