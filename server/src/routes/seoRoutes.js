import { Router } from 'express';
import { Car, Engine } from '../models/index.js';
import { env } from '../config/env.js';

const router = Router();

function escapeXml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

router.get('/robots.txt', (_req, res) => {
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /garage',
    '',
    `Sitemap: ${env.siteUrl}/sitemap.xml`,
    '',
  ].join('\n');

  res.type('text/plain; charset=utf-8').status(200).send(body);
});

router.get('/sitemap.xml', async (_req, res, next) => {
  try {
    const [cars, engines] = await Promise.all([
      Car.find({})
        .select('makeSlug modelSlug generationSlug level updatedAt')
        .sort({ level: -1, updatedAt: -1 })
        .lean(),
      Engine.find({}).select('code updatedAt').sort({ code: 1 }).lean(),
    ]);

    const staticEntries = [
      { loc: `${env.siteUrl}/`, priority: '1.0' },
      { loc: `${env.siteUrl}/compare`, priority: '0.8' },
      { loc: `${env.siteUrl}/lab`, priority: '0.8' },
      { loc: `${env.siteUrl}/family-tree`, priority: '0.8' },
      { loc: `${env.siteUrl}/hub`, priority: '0.7' },
    ];

    const carEntries = cars.map((car) => ({
      loc: `${env.siteUrl}/cars/${encodeURIComponent(car.makeSlug)}/${encodeURIComponent(car.modelSlug)}/${encodeURIComponent(car.generationSlug)}`,
      lastmod: car.updatedAt ? new Date(car.updatedAt).toISOString().slice(0, 10) : undefined,
      priority: car.level === 'verified' ? '0.9' : '0.6',
    }));

    const engineEntries = engines.map((engine) => ({
      loc: `${env.siteUrl}/engines/${encodeURIComponent(engine.code)}`,
      lastmod: engine.updatedAt ? new Date(engine.updatedAt).toISOString().slice(0, 10) : undefined,
      priority: '0.8',
    }));

    const urls = [...staticEntries, ...carEntries, ...engineEntries];
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map((entry) => {
        const lastmod = entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : '';
        return `  <url><loc>${escapeXml(entry.loc)}</loc>${lastmod}<priority>${entry.priority}</priority></url>`;
      }),
      '</urlset>',
      '',
    ].join('\n');

    res.type('application/xml; charset=utf-8').status(200).send(xml);
  } catch (err) {
    next(err);
  }
});

export default router;
