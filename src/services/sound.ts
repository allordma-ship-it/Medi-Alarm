import type { RingtoneOption } from '../types/medication';

/**
 * Web Audio Synthesizer for medication reminders and feedback sounds.
 * Supports customizable ringtones (gentle, chime, bell, pulse).
 */
class SoundService {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;
  /** 0..1 multiplier for the alarm tones (app volume setting). */
  public volume: number = 1;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  // Play specific selected ringtone
  playRingtone(tone: RingtoneOption = 'gentle') {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    switch (tone) {
      case 'gentle': {
        // Soft sine wave arpeggio (E5 -> G#5 -> B5)
        [
          { freq: 659.25, time: 0, dur: 0.6, gain: 0.18 },
          { freq: 830.61, time: 0.2, dur: 0.8, gain: 0.22 },
          { freq: 987.77, time: 0.4, dur: 1.2, gain: 0.25 },
        ].forEach(note => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(note.freq, now + note.time);
          g.gain.setValueAtTime(Math.max(0.002, note.gain * this.volume), now + note.time);
          g.gain.exponentialRampToValueAtTime(0.001, now + note.time + note.dur);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now + note.time);
          osc.stop(now + note.time + note.dur);
        });
        break;
      }

      case 'chime': {
        // Bright hospital chime (C5 -> E5 -> G5 -> C6)
        [
          { freq: 523.25, time: 0, dur: 0.5 },
          { freq: 659.25, time: 0.15, dur: 0.5 },
          { freq: 783.99, time: 0.3, dur: 0.6 },
          { freq: 1046.5, time: 0.45, dur: 1.0 },
        ].forEach(note => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(note.freq, now + note.time);
          g.gain.setValueAtTime(Math.max(0.002, 0.2 * this.volume), now + note.time);
          g.gain.exponentialRampToValueAtTime(0.001, now + note.time + note.dur);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now + note.time);
          osc.stop(now + note.time + note.dur);
        });
        break;
      }

      case 'bell': {
        // Crystal resonant bell
        [
          { freq: 739.99, time: 0, dur: 0.7 },
          { freq: 880.0, time: 0.25, dur: 0.9 },
          { freq: 1108.73, time: 0.5, dur: 1.4 },
        ].forEach(note => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(note.freq, now + note.time);
          g.gain.setValueAtTime(Math.max(0.002, 0.24 * this.volume), now + note.time);
          g.gain.exponentialRampToValueAtTime(0.001, now + note.time + note.dur);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now + note.time);
          osc.stop(now + note.time + note.dur);
        });
        break;
      }

      case 'pulse': {
        // Energetic rhythm alert
        [
          { freq: 587.33, time: 0, dur: 0.2 },
          { freq: 587.33, time: 0.15, dur: 0.2 },
          { freq: 880.0, time: 0.35, dur: 0.4 },
          { freq: 880.0, time: 0.55, dur: 0.6 },
        ].forEach(note => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(note.freq, now + note.time);
          g.gain.setValueAtTime(Math.max(0.002, 0.12 * this.volume), now + note.time);
          g.gain.exponentialRampToValueAtTime(0.001, now + note.time + note.dur);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now + note.time);
          osc.stop(now + note.time + note.dur);
        });
        break;
      }
    }
  }

  // Play a gentle reminder chime
  playReminderChime() {
    this.playRingtone('gentle');
  }

  // Play an uplifting short chord when dose is recorded as taken
  playSuccessChime() {
    if (!this.enabled) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.15, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.4);
      });
    } catch (e) {
      console.warn('Audio play failed:', e);
    }
  }

  // Play a soft warning beep
  playWarningSound() {
    if (!this.enabled) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.setValueAtTime(260, now + 0.15);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
    } catch (e) {
      console.warn('Audio warning failed:', e);
    }
  }
}

export const soundService = new SoundService();
