import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Car, Engine } from '../models/index.js';
import { env } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DIST_DIR = path.resolve(__dirname, '../../../client/dist');

function escapeHtmlAttr(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function injectHtmlMeta(html, { title, description, canonicalUrl, image = '', type = 'website', jsonLd = null }) {
  let out = html;
  const safeTitle = escapeHtmlAttr(title);
  const safeDesc = escapeHtmlAttr(description);
  const safeUrl = escapeHtmlAttr(canonicalUrl);

  if (title) {
    out = out.replace(/<title>[^<]*<\/title>/i, `<title>${safeTitle}</title>`);
  }
  if (description) {
    out = out.replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${safeDesc}" />`
    );
  }

  const headTags = [
    canonicalUrl ? `<link rel="canonical" href="${safeUrl}" />` : '',
    title ? `<meta property="og:title" content="${safeTitle}" />` : '',
    description ? `<meta property="og:description" content="${safeDesc}" />` : '',
    `<meta property="og:type" content="${escapeHtmlAttr(type)}" />`,
    canonicalUrl ? `<meta property="og:url" content="${safeUrl}" />` : '',
    image ? `<meta property="og:image" content="${escapeHtmlAttr(image)}" />` : '',
    title ? `<meta name="twitter:title" content="${safeTitle}" />` : '',
    description ? `<meta name="twitter:description" content="${safeDesc}" />` : '',
    image ? `<meta name="twitter:image" content="${escapeHtmlAttr(image)}" />` : '',
    jsonLd
      ? `<script id="chassiscode-jsonld" type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`
      : '',
  ]
    .filter(Boolean)
    .join('\n    ');

  if (headTags) {
    out = out.replace('</head>', `    ${headTags}\n  </head>`);
  }
  return out;
}

async function resolveRouteMeta(reqPath) {
  const carMatch = reqPath.match(/^\/cars\/([^/]+)\/([^/]+)\/([^/]+)\/?$/i);
  if (carMatch) {
    const [, makeSlug, modelSlug, generationSlug] = carMatch.map((part) =>
      decodeURIComponent(part || '').toLowerCase()
    );
    const car = await Car.findOne({ makeSlug, modelSlug, generationSlug }).lean();
    if (car) {
      const photo = (car.photos || []).find(
        (p) => p && (!p.verificationStatus || p.verificationStatus === 'verified')
      );
      return {
        title: `${car.make} ${car.model} ${car.generation}${car.primaryChassisCode ? ` (${car.primaryChassisCode})` : ''} — ChassisCode`,
        description: `Source-verified specifications, chassis code${car.primaryChassisCode ? ` (${car.primaryChassisCode})` : ''}, dimensions, and engine links for the ${car.make} ${car.model} ${car.generation}.`,
        canonicalUrl: `${env.siteUrl}/cars/${car.makeSlug}/${car.modelSlug}/${car.generationSlug}`,
        image: photo?.url || '',
        type: 'article',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Car',
          name: `${car.make} ${car.model} ${car.generation}`,
          manufacturer: { '@type': 'Organization', name: car.make },
          model: car.model,
          bodyType: car.bodyType,
          ...(car.years?.start ? { modelDate: String(car.years.start) } : {}),
          ...(photo?.url ? { image: photo.url } : {}),
        },
      };
    }
  }

  const engineMatch = reqPath.match(/^\/engines\/([^/]+)\/?$/i);
  if (engineMatch) {
    const code = decodeURIComponent(engineMatch[1] || '');
    const engine = await Engine.findOne({ code: new RegExp(`^${code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }).lean();
    if (engine) {
      const photo = (engine.photos || []).find(
        (p) => p && (!p.verificationStatus || p.verificationStatus === 'verified')
      );
      return {
        title: `${engine.code} (${engine.manufacturer}) Engine — ChassisCode`,
        description: `Sourced specifications, displacement, bore, stroke, and vehicle applications for the ${engine.manufacturer} ${engine.code} engine.`,
        canonicalUrl: `${env.siteUrl}/engines/${encodeURIComponent(engine.code)}`,
        image: photo?.url || '',
        type: 'article',
      };
    }
  }

  return null;
}

export function mountSeoSpa(app, distDir = DEFAULT_DIST_DIR) {
  const shouldServe = env.serveClient || env.nodeEnv === 'production';
  if (!shouldServe) return;

  const indexPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexPath)) return;

  const baseHtml = fs.readFileSync(indexPath, 'utf8');
  app.use(express.static(distDir, { index: false, maxAge: '7d' }));

  app.get(/^(?!\/api(?:\/|$)).*/, async (req, res, next) => {
    try {
      const meta = await resolveRouteMeta(req.path);
      const html = meta ? injectHtmlMeta(baseHtml, meta) : baseHtml;
      res.type('text/html; charset=utf-8').status(200).send(html);
    } catch (err) {
      next(err);
    }
  });
}
