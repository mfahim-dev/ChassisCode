import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { seedAll } from '../src/seed/index.js';
import { createApp } from '../src/app.js';

let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  await connectDB({ autoSeed: true, forceMemory: true });
  app = createApp();
});

afterAll(async () => {
  await disconnectDB();
});

function assertAllNonNullFieldsSourced(obj, sourcesMap, label) {
  for (const [key, field] of Object.entries(obj)) {
    if (!field || typeof field !== 'object' || !('value' in field)) continue;
    if (field.value !== null && field.value !== undefined) {
      expect(field.sourceId, `${label}.${key} missing sourceId`).toBeTruthy();
      expect(['official', 'published', 'community'], `${label}.${key} invalid confidence`).toContain(field.confidence);
      const src = sourcesMap[field.sourceId];
      expect(src, `${label}.${key} sourceId "${field.sourceId}" not found in sources map`).toBeDefined();
      expect(src.url).toMatch(/^https:\/\//);
      expect(src.publisher).toBeTruthy();
      expect(src.dateAccessed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  }
}

describe('ChassisCode v2 API — Phase 1 (Three Cars End-to-End)', () => {
  it('returns healthy v2 status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      status: 'ok',
      service: 'ChassisCode API',
      version: '2.0.0',
      dbMode: 'memory',
    });
  });

  it('seeds 3 verified cars, 2 engines, and 5 sources idempotently', async () => {
    const first = await seedAll();
    expect(first).toEqual({ sources: 5, engines: 2, cars: 3 });

    const second = await seedAll();
    expect(second).toEqual(first);
  });

  it('lists all 3 cars and supports normalized code search (bnr-34 -> BNR34)', async () => {
    const all = await request(app).get('/api/cars');
    expect(all.status).toBe(200);
    expect(all.body.items).toHaveLength(3);
    expect(all.body.items.map((c) => c.slug).sort()).toEqual([
      'hyundai-ioniq-5-ne',
      'nissan-skyline-r34',
      'toyota-corolla-e210',
    ]);

    const search = await request(app).get('/api/cars?q=bnr-34');
    expect(search.status).toBe(200);
    expect(search.body.items[0].slug).toBe('nissan-skyline-r34');
  });

  it('enforces provenance on every non-null figure and keeps unknown values null', async () => {
    const paths = [
      '/api/cars/toyota/corolla/e210',
      '/api/cars/nissan/skyline/r34',
      '/api/cars/hyundai/ioniq-5/ne',
    ];

    for (const p of paths) {
      const res = await request(app).get(p);
      expect(res.status).toBe(200);
      const { car, engine, sources } = res.body;
      expect(car.level).toBe('verified');
      expect(car.photos.length).toBeGreaterThanOrEqual(1);
      expect(car.photos[0].license).toMatch(/^CC/);
      expect(car.photos[0].author).toBeTruthy();

      assertAllNonNullFieldsSourced(car.specs, sources, `${car.slug}.specs`);
      assertAllNonNullFieldsSourced({ drivetrain: car.drivetrain, transmission: car.transmission }, sources, car.slug);
      expect(car.specs.zeroTo100Sec.value).toBeNull();

      if (engine) {
        assertAllNonNullFieldsSourced(engine, sources, `engine.${engine.code}`);
      }
    }
  });

  it('resolves /api/c/:code with normalized chassis codes', async () => {
    const hyphenated = await request(app).get('/api/c/bnr-34');
    expect(hyphenated.status).toBe(200);
    expect(hyphenated.body.normalizedCode).toBe('bnr34');
    expect(hyphenated.body.redirectPath).toBe('/cars/nissan/skyline/r34');

    const uppercase = await request(app).get('/api/c/E210');
    expect(uppercase.status).toBe(200);
    expect(uppercase.body.redirectPath).toBe('/cars/toyota/corolla/e210');

    const missing = await request(app).get('/api/c/does-not-exist');
    expect(missing.status).toBe(404);
  });

  it('handles EV missing engine data cleanly on Hyundai IONIQ 5', async () => {
    const res = await request(app).get('/api/cars/hyundai/ioniq-5/ne');
    expect(res.status).toBe(200);
    expect(res.body.car.powertrainType).toBe('EV');
    expect(res.body.car.engineCode).toBeNull();
    expect(res.body.engine).toBeNull();
    expect(res.body.car.specs.batteryKwh.value).toBe(77.4);
  });

  it('resolves engines by normalized code with sourced specs and linked cars', async () => {
    const rb26 = await request(app).get('/api/engines/rb-26-dett');
    expect(rb26.status).toBe(200);
    expect(rb26.body.engine.code).toBe('RB26DETT');
    expect(rb26.body.cars.some((c) => c.slug === 'nissan-skyline-r34')).toBe(true);
    assertAllNonNullFieldsSourced(rb26.body.engine, rb26.body.sources, 'RB26DETT');

    const m20a = await request(app).get('/api/engines/M20A-FKS');
    expect(m20a.status).toBe(200);
    expect(m20a.body.engine.displacementCc.value).toBe(1987);
    expect(m20a.body.cars.some((c) => c.slug === 'toyota-corolla-e210')).toBe(true);
  });
});
