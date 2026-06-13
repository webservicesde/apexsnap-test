import type { APIRoute } from 'astro';
import { dbAPI } from '../lib/db';

export const GET: APIRoute = async () => {
  const blogs = await dbAPI.getBlogPosts(true);
  const siteUrl = 'https://apexsnaps.com';

  const pages = [
    '',
    '/packages',
    '/gallery',
    '/weddings',
    '/corporate',
    '/ai-trading-cards',
    '/blog',
    '/contact',
    '/booking',
    '/portal'
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${pages.map(page => `
  <url>
    <loc>${siteUrl}${page}</loc>
    <changefreq>weekly</changefreq>
    <priority>${page === '' ? '1.0' : '0.8'}</priority>
  </url>`).join('')}
  ${blogs.map(blog => `
  <url>
    <loc>${siteUrl}/blog/${blog.slug}</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`).join('')}
</urlset>`;

  return new Response(sitemap, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600'
    }
  });
};
