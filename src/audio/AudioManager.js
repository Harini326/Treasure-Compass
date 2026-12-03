/**
 * Procedural Web Audio API sound effects & adaptive audio manager.
 * Requires zero external audio files and degrades safely in headless Node tests.
 */

const SOUND_PRESETS = Object.freeze({
  coin: { type: 'sine', freq: 880, endFreq: 1320, duration: 0.11, gain: 0.14 },
  gem: { type: 'triangle', freq: 660, endFreq: 1480, duration: 0.18, gain: 0.16 },
  shard: { type: 'sine', freq: 523, endFreq: 1046, duration: 0.25, gain: 0.16 },
  potion: { type: 'sine', freq: 440, endFreq: 660, duration: 0.22, gain: 0.15 },
  key: { type: 'triangle', freq: 740, endFreq: 1110, duration: 0.16, gain: 0.15 },
  dig: { type: 'triangle', freq: 160, endFreq: 95, duration: 0.08, gain: 0.12 },
  dash: { type: 'sine', freq: 340, endFreq: 140, duration: 0.12, gain: 0.12 },
  slash: { type: 'sawtooth', freq: 420, endFreq: 160, duration: 0.11, gain: 0.1 },
  hit: { type: 'square', freq: 210, endFreq: 90, duration: 0.1, gain: 0.12 },
  hurt: { type: 'sawtooth', freq: 190, endFreq: 70, duration: 0.22, gain: 0.18 },
  unlock: { type: 'triangle', freq: 520, endFreq: 880, duration: 0.24, gain: 0.15 },
  compassPing: { type: 'sine', freq: 988, endFreq: 988, duration: 0.09, gain: 0.07 },
  chestOpen: { notes: [523.25, 659.25, 783.99, 1046.5], step: 0.08, gain: 0.16 },
  levelClear: { notes: [440, 554.37, 659.25, 880], step: 0.1, gain: 0.16 },
  victory: { notes: [523.25, 659.25, 783.99, 1046.5, 1318.5], step: 0.11, gain: 0.18 },
  gameOver: { notes: [330, 293.66, 246.94, 196], step: 0.14, gain: 0.15 },
});

export class AudioManager {
  /**
   * @param {Object} [options]
   * @param {() => AudioContext | null} [options.createContext] - Injectable AudioContext factory.
   */
  constructor({ createContext = null } = {}) {
    this._createContext =
      createContext ??
      (() => {
        const Ctx =
          globalThis.AudioContext || globalThis.webkitAudioContext || null;
        return Ctx ? new Ctx() : null;
      });
    this.ctx = null;
    this.muted = false;
    this.volume = 0.7;
    this.playedLog = [];
  }

  /**
   * Lazily initializes or resumes the AudioContext on user gesture.
   * @returns {AudioContext | null}
   */
  unlock() {
    if (!this.ctx) {
      try {
        this.ctx = this._createContext();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Toggles mute state and returns the new state.
   * @returns {boolean}
   */
  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /**
   * Sets master volume in `[0, 1]`.
   * @param {number} value
   */
  setVolume(value) {
    this.volume = Math.max(0, Math.min(1, value));
  }

  /**
   * Plays a synthesized sound preset by name.
   * @param {string} name
   * @returns {boolean} True if played (not muted and valid preset).
   */
  play(name) {
    const preset = SOUND_PRESETS[name];
    if (!preset || this.muted || this.volume <= 0) {
      return false;
    }

    this.playedLog.push(name);
    if (this.playedLog.length > 32) {
      this.playedLog.shift();
    }

    const ctx = this.unlock();
    if (!ctx || typeof ctx.createOscillator !== 'function') {
      return true;
    }

    const now = ctx.currentTime;
    if (Array.isArray(preset.notes)) {
      preset.notes.forEach((freq, idx) => {
        this._scheduleTone(ctx, {
          type: 'triangle',
          freq,
          endFreq: freq,
          startTime: now + idx * preset.step,
          duration: preset.step * 1.4,
          gain: preset.gain * this.volume,
        });
      });
      return true;
    }

    this._scheduleTone(ctx, {
      type: preset.type,
      freq: preset.freq,
      endFreq: preset.endFreq,
      startTime: now,
      duration: preset.duration,
      gain: preset.gain * this.volume,
    });
    return true;
  }

  _scheduleTone(ctx, { type, freq, endFreq, startTime, duration, gain }) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        startTime + duration
      );
    }

    amp.gain.setValueAtTime(0.0001, startTime);
    amp.gain.linearRampToValueAtTime(gain, startTime + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}
