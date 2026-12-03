import { describe, expect, it } from 'vitest';
import { AudioManager } from '../src/audio/AudioManager.js';

describe('Phase 16: Web Audio AudioManager', () => {
  it('plays valid SFX presets safely in headless mode and respects mute/volume', () => {
    const audio = new AudioManager({ createContext: () => null });

    expect(audio.play('coin')).toBe(true);
    expect(audio.play('chestOpen')).toBe(true);
    expect(audio.playedLog).toEqual(['coin', 'chestOpen']);

    expect(audio.toggleMute()).toBe(true);
    expect(audio.play('dash')).toBe(false);

    expect(audio.toggleMute()).toBe(false);
    audio.setVolume(0);
    expect(audio.play('dash')).toBe(false);

    audio.setVolume(0.8);
    expect(audio.play('victory')).toBe(true);
  });
});
