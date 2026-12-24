import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDisplacement,
  getCylinderKinematics,
  getInline4State,
} from './engineKinematics.js';

test('computeDisplacement matches V = (pi/4) * B^2 * S * N / 1000', () => {
  const square = computeDisplacement(86, 86, 4);
  assert.equal(square.totalCc, 1998);
  assert.equal(square.totalLiters, 2.0);
  assert.equal(square.architecture, 'Square');

  const undersquare = computeDisplacement(80.5, 97.6, 4);
  assert.equal(undersquare.totalCc, 1987);
  assert.equal(undersquare.architecture, 'Undersquare (Long-Stroke)');

  const oversquare = computeDisplacement(87, 75, 4);
  assert.equal(oversquare.architecture, 'Oversquare (Short-Stroke)');
});

test('inline-4 firing order 1-3-4-2 puts exactly one cylinder in each stroke simultaneously', () => {
  for (const angle of [45, 225, 405, 585]) {
    const cyls = getInline4State(angle, 86);
    const strokeIds = cyls.map((c) => c.kinematics.stroke.id).sort();
    assert.deepEqual(strokeIds, ['compression', 'exhaust', 'intake', 'power']);
  }

  // Firing sequence check: at 360° Cyl 1 fires, at 540° Cyl 3 fires, at 0° Cyl 4 fires, at 180° Cyl 2 fires
  assert.equal(getInline4State(360, 86)[0].kinematics.stroke.id, 'power');
  assert.equal(getInline4State(540, 86)[2].kinematics.stroke.id, 'power');
  assert.equal(getInline4State(0, 86)[3].kinematics.stroke.id, 'power');
  assert.equal(getInline4State(180, 86)[1].kinematics.stroke.id, 'power');
});

test('crank-slider reaches exact TDC at 0°/360° and BDC at 180°/540° with synchronized valves', () => {
  const tdc = getCylinderKinematics(0, 86);
  assert.ok(Math.abs(tdc.travelFraction) < 1e-6);
  assert.equal(tdc.intakeValveLift, 0);
  assert.equal(tdc.exhaustValveLift, 0);

  const midIntake = getCylinderKinematics(90, 86);
  assert.equal(midIntake.stroke.id, 'intake');
  assert.ok(midIntake.intakeValveLift > 0.99);
  assert.equal(midIntake.exhaustValveLift, 0);

  const bdc = getCylinderKinematics(180, 86);
  assert.ok(Math.abs(bdc.travelFraction - 1) < 1e-6);

  const midExhaust = getCylinderKinematics(630, 86);
  assert.equal(midExhaust.stroke.id, 'exhaust');
  assert.equal(midExhaust.intakeValveLift, 0);
  assert.ok(midExhaust.exhaustValveLift > 0.99);
});
