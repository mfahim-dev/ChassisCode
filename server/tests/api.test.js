import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { seedAll } from '../src/seed/index.js';
import { importBasicFromSnapshot, importBasicRecords } from '../src/importers/basicImporter.js';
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
      expect(src.url).not.toContain('vertexaisearch.cloud.google.com');
      expect(src.publisher).toBeTruthy();
      expect(src.dateAccessed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  }
}

describe('ChassisCode v2 API — Verified Catalog (60 Sourced Cars)', () => {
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

  it('seeds 60 verified cars, engines, and sources idempotently', async () => {
    const first = await seedAll();
    expect(first.cars).toBe(60);
    expect(first.engines).toBeGreaterThanOrEqual(45);
    expect(first.sources).toBeGreaterThanOrEqual(80);

    const second = await seedAll();
    expect(second).toEqual(first);
  });

  it('lists all 60 verified cars and supports normalized code search (bnr-34 -> BNR34)', async () => {
    const all = await request(app).get('/api/cars?level=verified&limit=100');
    expect(all.status).toBe(200);
    expect(all.body.items).toHaveLength(60);
    const slugs = all.body.items.map((c) => c.slug);
    expect(slugs).toContain('toyota-corolla-e210');
    expect(slugs).toContain('suzuki-alto-ha36s');
    expect(slugs).toContain('nissan-skyline-r34');
    expect(slugs).toContain('hyundai-ioniq-5-ne');
    expect(slugs).toContain('mercedes-benz-300-sl-gullwing-w198');
    expect(slugs).toContain('ferrari-f40-tipo-f120');
    expect(slugs).toContain('honda-civic-type-r-fl5');

    const search = await request(app).get('/api/cars?q=bnr-34');
    expect(search.status).toBe(200);
    expect(search.body.items[0].slug).toBe('nissan-skyline-r34');
  });

  it('enforces provenance and licensed photos across all 60 verified cars and linked engines', async () => {
    const listRes = await request(app).get('/api/cars?level=verified&limit=100');
    expect(listRes.status).toBe(200);
    expect(listRes.body.items).toHaveLength(60);

    for (const item of listRes.body.items) {
      const res = await request(app).get(
        `/api/cars/${item.makeSlug}/${item.modelSlug}/${item.generationSlug}`
      );
      expect(res.status, `Failed to load ${item.slug}`).toBe(200);
      const { car, engine, sources } = res.body;
      expect(car.level).toBe('verified');
      expect(car.photos.length).toBeGreaterThanOrEqual(1);
      expect(car.photos[0].license).toMatch(/^(CC|Public domain)/i);
      expect(car.photos[0].author).toBeTruthy();
      expect(car.photos[0].pageUrl).toMatch(/^https:\/\//);

      assertAllNonNullFieldsSourced(car.specs, sources, `${car.slug}.specs`);
      assertAllNonNullFieldsSourced(
        { drivetrain: car.drivetrain, transmission: car.transmission },
        sources,
        car.slug
      );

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

    for (const [code, expectedPath] of [
      ['W198', '/cars/mercedes-benz/300-sl-gullwing/w198'],
      ['AE86', '/cars/toyota/sprinter-trueno/ae86'],
      ['FD3S', '/cars/mazda/rx-7/fd3s'],
      ['FL5', '/cars/honda/civic-type-r/fl5'],
      ['G80', '/cars/bmw/m3/g80'],
      ['LFA10', '/cars/lexus/lfa/lfa10'],
    ]) {
      const codeRes = await request(app).get(`/api/c/${code}`);
      expect(codeRes.status, `Failed to resolve /api/c/${code}`).toBe(200);
      expect(codeRes.body.redirectPath).toBe(expectedPath);
    }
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

    const sharedDiesel = await request(app).get('/api/engines/1gd-ftv');
    expect(sharedDiesel.status).toBe(200);
    expect(sharedDiesel.body.engine.code).toBe('1GD-FTV');
    const sharedSlugs = sharedDiesel.body.cars.map((c) => c.slug);
    expect(sharedSlugs).toContain('toyota-hilux-an120');
    expect(sharedSlugs).toContain('toyota-hiace-h300');
  });
});

describe('ChassisCode v2 API — Phase 2 (Bulk Import, Search & Pagination)', () => {
  let importedCount = 0;

  it('imports bulk basic entries from NHTSA vPIC snapshot without duplicates on rerun', async () => {
    const firstRun = await importBasicFromSnapshot();
    expect(firstRun.processed).toBeGreaterThan(50);
    expect(firstRun.inserted).toBeGreaterThan(50);
    expect(firstRun.skippedInvalid).toBe(0);
    importedCount = firstRun.totalCars;

    const secondRun = await importBasicFromSnapshot();
    expect(secondRun.inserted).toBe(0);
    expect(secondRun.updated).toBe(firstRun.inserted);
    expect(secondRun.totalCars).toBe(importedCount);
  });

  it('never overwrites verified cars when a basic record has a colliding slug', async () => {
    const collision = await importBasicRecords([
      {
        make: 'Toyota',
        model: 'Corolla',
        generation: 'E210',
        years: { start: 2024, end: 2024 },
        bodyType: 'Passenger Car',
        region: 'US (NHTSA vPIC)',
        externalId: 'nhtsa-vpic:collision-test',
      },
    ]);

    expect(collision.skippedVerified).toBe(1);
    expect(collision.inserted).toBe(0);
    expect(collision.updated).toBe(0);

    const res = await request(app).get('/api/cars/toyota/corolla/e210');
    expect(res.status).toBe(200);
    expect(res.body.car.level).toBe('verified');
    expect(res.body.car.engineCode).toBe('M20A-FKS');
    expect(res.body.car.specs.power.value).toBe(169);
    expect(res.body.car.photos.length).toBeGreaterThanOrEqual(1);
  });

  it('resolves basic car detail with NHTSA vPIC source provenance and null specs', async () => {
    const listRes = await request(app).get('/api/cars?level=basic&limit=1');
    expect(listRes.status).toBe(200);
    expect(listRes.body.items).toHaveLength(1);

    const basicCar = listRes.body.items[0];
    expect(basicCar.level).toBe('basic');
    expect(basicCar.importSource.provider).toBe('nhtsa-vpic');
    expect(basicCar.importSource.sourceId).toBe('src_nhtsa_vpic');

    const detailRes = await request(app).get(
      `/api/cars/${basicCar.makeSlug}/${basicCar.modelSlug}/${basicCar.generationSlug}`
    );
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.car.level).toBe('basic');
    expect(detailRes.body.car.powertrainType).toBe('Unknown');
    expect(detailRes.body.engine).toBeNull();
    expect(detailRes.body.car.specs.power.value).toBeNull();
    expect(detailRes.body.sources.src_nhtsa_vpic).toBeDefined();
    expect(detailRes.body.sources.src_nhtsa_vpic.url).toMatch(/^https:\/\//);
  });

  it('paginates cleanly across pages with no overlapping slugs and accurate facets', async () => {
    const page1 = await request(app).get('/api/cars?page=1&limit=10');
    const page2 = await request(app).get('/api/cars?page=2&limit=10');

    expect(page1.status).toBe(200);
    expect(page2.status).toBe(200);
    expect(page1.body.items).toHaveLength(10);
    expect(page2.body.items).toHaveLength(10);
    expect(page1.body.pagination.total).toBe(importedCount);
    expect(page1.body.pagination.totalPages).toBe(Math.ceil(importedCount / 10));

    const slugs1 = new Set(page1.body.items.map((c) => c.slug));
    for (const car of page2.body.items) {
      expect(slugs1.has(car.slug)).toBe(false);
    }

    expect(page1.body.facets.counts.verified).toBe(60);
    expect(page1.body.facets.counts.basic).toBe(importedCount - 60);
    expect(page1.body.facets.counts.total).toBe(importedCount);
    expect(page1.body.facets.counts.total).toBeGreaterThanOrEqual(950);
    expect(page1.body.facets.makes.length).toBeGreaterThanOrEqual(45);
    expect(page1.body.facets.bodyTypes.length).toBeGreaterThanOrEqual(3);
  });

  it('ranks exact normalized codes and multi-word searches before pagination', async () => {
    const codeSearch = await request(app).get('/api/cars?q=bnr-34&limit=5');
    expect(codeSearch.status).toBe(200);
    expect(codeSearch.body.items.length).toBeGreaterThanOrEqual(1);
    expect(codeSearch.body.items[0].slug).toBe('nissan-skyline-r34');

    const multiWord = await request(app).get('/api/cars?q=toyota+corolla&limit=5');
    expect(multiWord.status).toBe(200);
    expect(multiWord.body.items.length).toBeGreaterThanOrEqual(1);
    expect(multiWord.body.items[0].slug).toBe('toyota-corolla-e210');
    expect(multiWord.body.items[0].level).toBe('verified');
  });

  it('supports filtering by level, make, and bodyType', async () => {
    const verifiedOnly = await request(app).get('/api/cars?level=verified&limit=100');
    expect(verifiedOnly.status).toBe(200);
    expect(verifiedOnly.body.items).toHaveLength(60);
    expect(verifiedOnly.body.items.every((c) => c.level === 'verified')).toBe(true);

    const toyotaOnly = await request(app).get('/api/cars?make=Toyota&limit=50');
    expect(toyotaOnly.status).toBe(200);
    expect(toyotaOnly.body.items.length).toBeGreaterThan(5);
    expect(toyotaOnly.body.items.every((c) => c.make === 'Toyota')).toBe(true);
    expect(toyotaOnly.body.items[0].level).toBe('verified');

    const passengerCars = await request(app).get('/api/cars?bodyType=Passenger+Car&limit=20');
    expect(passengerCars.status).toBe(200);
    expect(passengerCars.body.items.length).toBeGreaterThan(5);
    expect(passengerCars.body.items.every((c) => c.bodyType === 'Passenger Car')).toBe(true);
  });
});

describe('ChassisCode v2 API — Phase 3 (Comparison)', () => {
  it('compares two verified cars with exact deltas, unit-mismatch safety, and missing-data handling', async () => {
    const res = await request(app).get('/api/compare?cars=toyota-corolla-e210,nissan-skyline-r34');
    expect(res.status).toBe(200);
    expect(res.body.cars).toHaveLength(2);
    expect(res.body.cars[0].slug).toBe('toyota-corolla-e210');
    expect(res.body.cars[1].slug).toBe('nissan-skyline-r34');
    expect(res.body.engines[0].code).toBe('M20A-FKS');
    expect(res.body.engines[1].code).toBe('RB26DETT');

    // Curb Weight: 1411 kg vs 1560 kg -> +149 kg
    expect(res.body.differences.weightKg).toEqual({
      status: 'comparable',
      delta: 149,
      percentDiff: 10.6,
      direction: 'higher',
      unit: 'kg',
    });

    // Power: 169 hp vs 280 PS -> unit_mismatch (never subtract mismatched units)
    expect(res.body.differences.power).toEqual({
      status: 'unit_mismatch',
      delta: null,
      percentDiff: null,
      unit: null,
      leftUnit: 'hp',
      rightUnit: 'PS',
    });

    // 0-100 km/h: null vs null -> missing
    expect(res.body.differences.zeroTo100Sec).toEqual({
      status: 'missing',
      delta: null,
      percentDiff: null,
      unit: null,
    });

    expect(res.body.sources.src_toyota_corolla_2024).toBeDefined();
    expect(res.body.sources.src_nissan_r34_heritage).toBeDefined();
  });

  it('handles EV vs ICE and Verified vs Basic comparisons cleanly', async () => {
    const evVsIce = await request(app).get('/api/compare?cars=toyota-corolla-e210,hyundai-ioniq-5-ne');
    expect(evVsIce.status).toBe(200);
    expect(evVsIce.body.engines[0].code).toBe('M20A-FKS');
    expect(evVsIce.body.engines[1]).toBeNull();
    expect(evVsIce.body.differences.batteryKwh.status).toBe('missing');
    expect(evVsIce.body.differences.power.status).toBe('comparable');
    expect(evVsIce.body.differences.power.delta).toBe(56);

    const basicList = await request(app).get('/api/cars?level=basic&limit=1');
    const basicSlug = basicList.body.items[0].slug;
    const verifiedVsBasic = await request(app).get(
      `/api/compare?cars=toyota-corolla-e210,${encodeURIComponent(basicSlug)}`
    );
    expect(verifiedVsBasic.status).toBe(200);
    expect(verifiedVsBasic.body.cars[1].level).toBe('basic');
    expect(verifiedVsBasic.body.sources.src_nhtsa_vpic).toBeDefined();
    expect(verifiedVsBasic.body.differences.power.status).toBe('missing');
    expect(verifiedVsBasic.body.differences.weightKg.status).toBe('missing');
  });

  it('rejects invalid, duplicate, or unknown slugs cleanly', async () => {
    const oneCar = await request(app).get('/api/compare?cars=toyota-corolla-e210');
    expect(oneCar.status).toBe(400);

    const threeCars = await request(app).get(
      '/api/compare?cars=toyota-corolla-e210,nissan-skyline-r34,hyundai-ioniq-5-ne'
    );
    expect(threeCars.status).toBe(400);

    const duplicate = await request(app).get(
      '/api/compare?cars=toyota-corolla-e210,toyota-corolla-e210'
    );
    expect(duplicate.status).toBe(400);

    const missing = await request(app).get('/api/compare?cars=toyota-corolla-e210,does-not-exist');
    expect(missing.status).toBe(404);
  });
});

describe('ChassisCode v2 API — Phase 6 (Family Tree & Sourced Corrections)', () => {
  it('returns evidence-based vehicle lineages, shared platforms, and shared engine clusters', async () => {
    const res = await request(app).get('/api/family-tree');
    expect(res.status).toBe(200);
    expect(res.body.summary.vehicleCount).toBe(60);
    expect(res.body.summary.engineCount).toBeGreaterThanOrEqual(45);
    expect(res.body.edges.length).toBeGreaterThan(50);

    // RB26DETT shared between BNR32 and BNR34
    const rb26Cluster = res.body.sharedEngineClusters.find((c) => c.engineCode === 'RB26DETT');
    expect(rb26Cluster).toBeDefined();
    expect(rb26Cluster.vehicles.map((v) => v.slug)).toEqual(
      expect.arrayContaining(['nissan-skyline-gt-r-bnr32', 'nissan-skyline-r34'])
    );

    // Make filter narrows nodes cleanly
    const bmwRes = await request(app).get('/api/family-tree?make=BMW');
    expect(bmwRes.status).toBe(200);
    const bmwVehicleNodes = bmwRes.body.nodes.filter((n) => n.nodeType === 'vehicle');
    expect(bmwVehicleNodes.length).toBeGreaterThanOrEqual(3);
    expect(bmwVehicleNodes.every((n) => n.make === 'BMW')).toBe(true);
  });

  it('accepts sourced correction submissions into pending moderation queue and rejects invalid inputs', async () => {
    const badUrl = await request(app).post('/api/corrections').send({
      carSlug: 'toyota-corolla-e210',
      field: 'specs.power',
      proposedValue: '169 hp',
      sourceUrl: 'not-a-url',
    });
    expect(badUrl.status).toBe(400);

    const unknownCar = await request(app).post('/api/corrections').send({
      carSlug: 'non-existent-vehicle-slug',
      field: 'primaryChassisCode',
      proposedValue: 'XYZ',
      sourceUrl: 'https://example.com/spec-sheet',
    });
    expect(unknownCar.status).toBe(404);

    const created = await request(app).post('/api/corrections').send({
      carSlug: 'toyota-corolla-e210',
      field: 'specs.topSpeedKmh',
      proposedValue: '180 km/h (electronically limited)',
      sourceUrl: 'https://pressroom.toyota.com/vehicle/2024-toyota-corolla/',
      sourceTitle: '2024 Toyota Corolla Official Pressroom',
      notes: 'US-market 2.0L CVT',
    });
    expect(created.status).toBe(201);
    expect(created.body.correction.status).toBe('pending');
    expect(created.body.correction.carSlug).toBe('toyota-corolla-e210');

    const list = await request(app).get('/api/corrections');
    expect(list.status).toBe(200);
    expect(list.body.counts.pending).toBeGreaterThanOrEqual(1);
    expect(list.body.items[0].field).toBe('specs.topSpeedKmh');
  });
});
