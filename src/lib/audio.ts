"use client";

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private listeners = new Set<(enabled: boolean) => void>();

  isEnabled() {
    return this.enabled;
  }

  subscribe(fn: (enabled: boolean) => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.playBeep(680, 0.045, "square", 0.03);
    }
    this.listeners.forEach((fn) => fn(this.enabled));
    return this.enabled;
  }

  setEnabled(next: boolean): boolean {
    this.enabled = Boolean(next);
    if (this.enabled) {
      this.playBeep(680, 0.045, "square", 0.03);
    }
    this.listeners.forEach((fn) => fn(this.enabled));
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playBeep(
    freq = 540,
    duration = 0.035,
    type: OscillatorType = "triangle",
    gainPeak = 0.025
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playHover() {
    this.playBeep(820, 0.022, "sine", 0.014);
  }

  playClick() {
    this.playBeep(420, 0.038, "square", 0.022);
  }

  playBlink() {
    this.playBeep(240, 0.03, "triangle", 0.016);
  }
}

export const soundEngine = new SoundEngine();
