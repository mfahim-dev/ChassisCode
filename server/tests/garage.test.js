import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';

let app;
let targetSlug;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  await connectDB({ autoSeed: true, forceMemory: true });
  app = createApp();
  const res = await request(app).get('/api/cars?q=BNR34&limit=1');
  targetSlug = res.body.items?.[0]?.slug;
});

afterAll(async () => {
  await disconnectDB();
});

describe('Phase 7 — Accounts & Private-by-Default Garage API', () => {
  let tokenA;
  let tokenB;
  let itemAId;

  it('rejects unauthenticated access to /api/auth/me and /api/garage', async () => {
    const meRes = await request(app).get('/api/auth/me');
    expect(meRes.status).toBe(401);

    const garageRes = await request(app).get('/api/garage');
    expect(garageRes.status).toBe(401);

    const badTokenRes = await request(app)
      .get('/api/garage')
      .set('Authorization', 'Bearer invalid.token.value');
    expect(badTokenRes.status).toBe(401);
  });

  it('registers a user with private-by-default garage and never leaks passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'Driver_One',
      email: 'Driver1@Example.com',
      password: 'blueprint-password-123',
      displayName: 'Driver One',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.username).toBe('driver_one');
    expect(res.body.user.email).toBe('driver1@example.com');
    expect(res.body.user.garagePublic).toBe(false);
    expect(res.body.user.passwordHash).toBeUndefined();

    tokenA = res.body.token;

    // Duplicate username/email rejected
    const dupRes = await request(app).post('/api/auth/register').send({
      username: 'driver_one',
      email: 'other@example.com',
      password: 'blueprint-password-123',
    });
    expect(dupRes.status).toBe(409);
  });

  it('logs in by email or username and rejects wrong password', async () => {
    const okEmail = await request(app).post('/api/auth/login').send({
      identifier: 'driver1@example.com',
      password: 'blueprint-password-123',
    });
    expect(okEmail.status).toBe(200);
    expect(okEmail.body.token).toBeTruthy();

    const okUsername = await request(app).post('/api/auth/login').send({
      identifier: 'driver_one',
      password: 'blueprint-password-123',
    });
    expect(okUsername.status).toBe(200);

    const badPass = await request(app).post('/api/auth/login').send({
      identifier: 'driver_one',
      password: 'wrong-password',
    });
    expect(badPass.status).toBe(401);
  });

  it('supports authenticated garage CRUD with Car enrichment and duplicate protection', async () => {
    const addRes = await request(app)
      .post('/api/garage')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        carSlug: targetSlug,
        status: 'dream',
        nickname: 'Bayside Project',
        ownershipYears: '',
        notes: 'Stock RB26DETT target spec.',
      });

    expect(addRes.status).toBe(201);
    expect(addRes.body.item.carSlug).toBe(targetSlug);
    expect(addRes.body.item.status).toBe('dream');
    expect(addRes.body.item.car?.primaryChassisCode).toBe('BNR34');
    itemAId = addRes.body.item.id;

    // Duplicate car in same garage returns 409
    const dupCar = await request(app)
      .post('/api/garage')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ carSlug: targetSlug, status: 'saved' });
    expect(dupCar.status).toBe(409);

    // Non-existent car returns 404
    const missingCar = await request(app)
      .post('/api/garage')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ carSlug: 'nonexistent-make-model-gen' });
    expect(missingCar.status).toBe(404);

    // List garage
    const listRes = await request(app)
      .get('/api/garage')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.count).toBe(1);
    expect(listRes.body.owner.garagePublic).toBe(false);

    // Update entry
    const patchRes = await request(app)
      .patch(`/api/garage/${itemAId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'owned', ownershipYears: '2024–present' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.item.status).toBe('owned');
    expect(patchRes.body.item.ownershipYears).toBe('2024–present');
  });

  it('enforces ownership boundaries between accounts', async () => {
    const regB = await request(app).post('/api/auth/register').send({
      username: 'driver_two',
      email: 'driver2@example.com',
      password: 'another-password-123',
    });
    expect(regB.status).toBe(201);
    tokenB = regB.body.token;

    // User B cannot update or delete User A's item
    const patchCross = await request(app)
      .patch(`/api/garage/${itemAId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ nickname: 'Hijacked' });
    expect(patchCross.status).toBe(404);

    const deleteCross = await request(app)
      .delete(`/api/garage/${itemAId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(deleteCross.status).toBe(404);
  });

  it('keeps garages private by default and exposes read-only view only after explicit opt-in', async () => {
    // Private by default -> 404
    const privateRes = await request(app).get('/api/garage/public/driver_one');
    expect(privateRes.status).toBe(404);

    // Explicitly enable public sharing
    const toggleRes = await request(app)
      .patch('/api/auth/me/privacy')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ garagePublic: true });
    expect(toggleRes.status).toBe(200);
    expect(toggleRes.body.user.garagePublic).toBe(true);

    // Public route now returns read-only collection without email
    const publicRes = await request(app).get('/api/garage/public/driver_one');
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.owner.username).toBe('driver_one');
    expect(publicRes.body.owner.email).toBeUndefined();
    expect(publicRes.body.count).toBe(1);
    expect(publicRes.body.items[0].carSlug).toBe(targetSlug);

    // Delete own item
    const delRes = await request(app)
      .delete(`/api/garage/${itemAId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.deletedId).toBe(itemAId);
  });
});
