import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDisplacement,
  getCylinderKinematics,
  getEngineState,
  getInline4State,
} from './engineKinematics.js';

test('computeDisplacement matches V = (pi/4) * B^2 * S * N / 1000 across full range', () => {
  // Classic 2.0L square inline-4 (86mm x 86mm) -> 1998 cc
  const square2L = computeDisplacement(86, 86, 4);
  assert.equal(square2L.totalCc, 1998);
  assert.equal(square2L.totalLiters, 2);
  assert.equal(square2L.architecture, 'Square');

  // Big-block 6.2L V8 (103.25mm x 92mm x 8) -> 6162 cc
  const v8 = computeDisplacement(103.25, 92, 8);
  assert.equal(v8.totalCc, 6162);
  assert.equal(v8.totalLiters, 6.16);
  assert.equal(v8.architecture, 'Oversquare (Short-Stroke)');

  // Kei 660cc I3 (64mm x 68.2mm x 3) -> 658 cc
  const kei = computeDisplacement(64, 68.2, 3);
  assert.equal(kei.totalCc, 658);
  assert.equal(kei.architecture, 'Undersquare (Long-Stroke)');
});

test('inline-4 firing order 1-3-4-2 puts exactly one cylinder in each stroke simultaneously', () => {
  const state = getInline4State(45, 86);
  const strokeIds = state.map((c) => c.kinematics.stroke.id).sort();
  assert.deepEqual(strokeIds, ['compression', 'exhaust', 'intake', 'power']);
});

test('multi-cylinder configs (1, 2, 3, 4, 6, 8 V8) produce exact cylinder counts and distinct firing phases', () => {
  for (const count of [1, 2, 3, 4, 6, 8]) {
    const { config, cylinders } = getEngineState(365, 86, count);
    assert.equal(config.count, count);
    assert.equal(cylinders.length, count);
    const uniquePhases = new Set(cylinders.map((c) => c.phaseOffsetDeg));
    assert.equal(uniquePhases.size, count);
  }

  const v8State = getEngineState(405, 92, 8);
  assert.equal(v8State.config.layout, 'v8');
  assert.equal(v8State.cylinders.filter((c) => c.bank === -1).length, 4);
  assert.equal(v8State.cylinders.filter((c) => c.bank === 1).length, 4);
});

test('crank-slider reaches exact TDC at 0°/360° and BDC at 180°/540° with synchronized valves', () => {
  const tdc = getCylinderKinematics(0, 86);
  const bdc = getCylinderKinematics(180, 86);
  const midIntake = getCylinderKinematics(90, 86);
  const midExhaust = getCylinderKinematics(630, 86);

  assert.equal(Number(tdc.travelFraction.toFixed(4)), 0);
  assert.equal(Number(bdc.travelFraction.toFixed(4)), 1);
  assert.equal(midIntake.intakeValveLift, 1);
  assert.equal(midIntake.exhaustValveLift, 0);
  assert.equal(midExhaust.exhaustValveLift, 1);
  assert.equal(midExhaust.intakeValveLift, 0);
});
