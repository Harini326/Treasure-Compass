import { describe, expect, it } from 'vitest';
import { Enemy, ENEMY_TYPES } from '../src/entities/Enemy.js';
import { CombatSystem } from '../src/systems/CombatSystem.js';

describe('Phase 13: CombatSystem & Enemy Drops', () => {
  it('hits enemies within the forward slash arc and respects cooldown', () => {
    const combat = new CombatSystem({ cooldown: 0.4, range: 64 });
    const player = { x: 100, y: 100, facingAngle: 0 }; // facing East
    const frontEnemy = new Enemy({ id: 'e1', type: ENEMY_TYPES.SCOUT, x: 145, y: 100 });
    const behindEnemy = new Enemy({ id: 'e2', type: ENEMY_TYPES.SCOUT, x: 50, y: 100 });

    const res = combat.triggerAttack(player, [frontEnemy, behindEnemy]);
    expect(res.triggered).toBe(true);
    expect(res.hits).toHaveLength(1);
    expect(frontEnemy.hp).toBe(1);
    expect(behindEnemy.hp).toBe(2);

    // Immediate second attack blocked by cooldown
    expect(combat.triggerAttack(player, [frontEnemy]).triggered).toBe(false);

    combat.update(0.45);
    const res2 = combat.triggerAttack(player, [frontEnemy]);
    expect(res2.triggered).toBe(true);
    expect(res2.hits[0].defeated).toBe(true);
    expect(res2.drops).toHaveLength(1);
  });
});
