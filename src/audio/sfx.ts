export type SfxKind =
  | 'flick'
  | 'attack'
  | 'ultimate'
  | 'defend'
  | 'swap'
  | 'ko'
  | 'victory'
  | 'click';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtor();
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => undefined);
  }
  return sharedCtx;
}

function tone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  delay = 0
): void {
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSfx(kind: SfxKind, enabled: boolean, volume = 0.45): void {
  if (!enabled || volume <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const v = Math.min(0.45, Math.max(0.02, volume * 0.4));

  switch (kind) {
    case 'click':
      tone(ctx, 560, 420, 0.05, 'triangle', v * 0.5);
      break;
    case 'flick':
      tone(ctx, 210, 620, 0.14, 'sine', v * 0.75);
      tone(ctx, 420, 880, 0.1, 'triangle', v * 0.35, 0.04);
      break;
    case 'attack':
      tone(ctx, 260, 85, 0.16, 'sawtooth', v * 0.75);
      tone(ctx, 520, 180, 0.1, 'square', v * 0.35, 0.02);
      break;
    case 'ultimate':
      tone(ctx, 180, 720, 0.18, 'sawtooth', v * 0.65);
      tone(ctx, 340, 65, 0.32, 'sawtooth', v * 0.9, 0.12);
      tone(ctx, 640, 120, 0.24, 'square', v * 0.4, 0.16);
      break;
    case 'defend':
      tone(ctx, 440, 660, 0.14, 'triangle', v * 0.65);
      tone(ctx, 660, 880, 0.18, 'sine', v * 0.45, 0.06);
      break;
    case 'swap':
      tone(ctx, 300, 560, 0.1, 'sine', v * 0.55);
      tone(ctx, 560, 380, 0.1, 'triangle', v * 0.4, 0.07);
      break;
    case 'ko':
      tone(ctx, 220, 55, 0.34, 'sawtooth', v * 0.9);
      tone(ctx, 160, 42, 0.38, 'triangle', v * 0.7, 0.08);
      break;
    case 'victory':
      tone(ctx, 523.25, 523.25, 0.14, 'triangle', v * 0.7, 0);
      tone(ctx, 659.25, 659.25, 0.14, 'triangle', v * 0.7, 0.12);
      tone(ctx, 783.99, 783.99, 0.16, 'triangle', v * 0.75, 0.24);
      tone(ctx, 1046.5, 1046.5, 0.34, 'sine', v * 0.85, 0.38);
      break;
  }
}
