import { describe, expect, it } from 'vitest';
import { NITRO_TOP_SPEED_BOOST } from '../vehicles/nitro';
import { vehicleSpec } from '../vehicles/vehicleCatalog';
import { bumperDamage, crushDamage, healthAfterDamage, MIN_DAMAGING_IMPACT_SPEED } from './damage';

const beetle = vehicleSpec('beetle');

describe('bumperDamage', () => {
  it('deals full bumper damage at top speed', () => {
    expect(bumperDamage(beetle, beetle.maxSpeed)).toBe(beetle.bumperDamage);
  });

  it('deals half damage at half speed', () => {
    expect(bumperDamage(beetle, beetle.maxSpeed / 2)).toBeCloseTo(beetle.bumperDamage / 2);
  });

  it('rewards a nitro-boosted hit with extra damage, up to the nitro speed boost', () => {
    const boostedSpeed = beetle.maxSpeed * NITRO_TOP_SPEED_BOOST;
    expect(bumperDamage(beetle, boostedSpeed)).toBeCloseTo(
      beetle.bumperDamage * NITRO_TOP_SPEED_BOOST,
    );
    expect(bumperDamage(beetle, boostedSpeed * 3)).toBeCloseTo(bumperDamage(beetle, boostedSpeed));
  });

  it('ignores nudges below the minimum impact speed', () => {
    expect(bumperDamage(beetle, MIN_DAMAGING_IMPACT_SPEED - 0.01)).toBe(0);
  });

  it('ignores vehicles separating from each other', () => {
    expect(bumperDamage(beetle, -10)).toBe(0);
  });
});

describe('crushDamage', () => {
  it('scales with time spent crushing', () => {
    expect(crushDamage(beetle, 0.5)).toBe(beetle.crushDamagePerSecond / 2);
  });
});

describe('healthAfterDamage', () => {
  it('subtracts damage', () => {
    expect(healthAfterDamage(55, 20)).toBe(35);
  });

  it('stops at zero on overkill', () => {
    expect(healthAfterDamage(10, 200)).toBe(0);
  });
});
