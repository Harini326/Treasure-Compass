import { describe, expect, it } from 'vitest';
import { AnimationController } from '../src/graphics/AnimationController.js';

describe('Phase 6: AnimationController', () => {
  it('cycles looping animations continuously', () => {
    const anim = new AnimationController({
      idle: { frames: 2, frameDuration: 0.4, loop: true },
      walk: { frames: 4, frameDuration: 0.1, loop: true },
    });

    anim.play('walk');
    expect(anim.currentState).toBe('walk');
    expect(anim.frameIndex).toBe(0);

    anim.update(0.15);
    expect(anim.frameIndex).toBe(1);

    anim.update(0.3);
    expect(anim.frameIndex).toBe(0); // wrapped back cleanly
    expect(anim.finished).toBe(false);
  });

  it('completes one-shot animations without looping', () => {
    const anim = new AnimationController({
      idle: { frames: 2, frameDuration: 0.3, loop: true },
      attack: { frames: 3, frameDuration: 0.08, loop: false },
    });

    anim.play('attack');
    anim.update(0.5);
    expect(anim.frameIndex).toBe(2);
    expect(anim.finished).toBe(true);
  });
});
