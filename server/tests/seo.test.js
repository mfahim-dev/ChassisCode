import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { injectHtmlMeta } from '../src/middleware/seoSpa.js';

let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  await connectDB({ autoSeed: true, forceMemory: true });
  app = createApp();
});

afterAll(async () => {
  await disconnectDB();
});

describe('Phase 8 — SEO, Sitemap & HTML Meta Injection', () => {
  it('serves robots.txt allowing archive pages and disallowing /api and /garage', async () => {
    const res = await request(app).get('/robots.txt');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/plain/);
    expect(res.text).toContain('Allow: /');
    expect(res.text).toContain('Disallow: /api/');
    expect(res.text).toContain('Disallow: /garage');
    expect(res.text).toMatch(/Sitemap: .+\/sitemap\.xml/);
  });

  it('generates dynamic sitemap.xml with core routes, vehicles, and engines', async () => {
    const res = await request(app).get('/sitemap.xml');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/xml/);
    expect(res.text).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(res.text).toContain('/compare</loc>');
    expect(res.text).toContain('/lab</loc>');
    expect(res.text).toContain('/cars/');
    expect(res.text).toContain('/engines/');
  });

  it('injects escaped title, description, canonical, OpenGraph, and JSON-LD into SPA HTML', () => {
    const baseHtml =
      '<!doctype html><html><head><meta name="description" content="Old" /><title>Old</title></head><body></body></html>';
    const result = injectHtmlMeta(baseHtml, {
      title: 'Nissan Skyline GT-R (BNR34) — ChassisCode',
      description: 'Specs & "verified" <data> for BNR34.',
      canonicalUrl: 'https://chassiscode.example/cars/nissan/skyline-gt-r/r34',
      image: 'https://upload.wikimedia.org/example.jpg',
      type: 'article',
      jsonLd: { '@context': 'https://schema.org', '@type': 'Car', name: 'Nissan Skyline GT-R R34' },
    });

    expect(result).toContain('<title>Nissan Skyline GT-R (BNR34) — ChassisCode</title>');
    expect(result).toContain('content="Specs &amp; &quot;verified&quot; &lt;data&gt; for BNR34."');
    expect(result).toContain('<link rel="canonical" href="https://chassiscode.example/cars/nissan/skyline-gt-r/r34" />');
    expect(result).toContain('<meta property="og:image" content="https://upload.wikimedia.org/example.jpg" />');
    expect(result).toContain('application/ld+json');
    expect(result).toContain('Nissan Skyline GT-R R34');
  });
});
