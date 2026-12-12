class SoundEffects {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playDrop(kind: 'dry' | 'honey' | 'chunk') {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (kind === 'honey') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.28);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.31);
      return;
    }

    // Soft ceramic + crunchy scatter taps
    const tapCount = kind === 'chunk' ? 4 : 6;
    for (let i = 0; i < tapCount; i++) {
      const delay = 0.22 + i * 0.045 + Math.random() * 0.03;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'chunk' ? 'triangle' : 'sine';
      const baseFreq = kind === 'chunk' ? 320 + Math.random() * 140 : 620 + Math.random() * 280;
      osc.frequency.setValueAtTime(baseFreq, now + delay);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, now + delay + 0.045);

      gain.gain.setValueAtTime(0.001, now + delay);
      gain.gain.linearRampToValueAtTime(0.035 - i * 0.003, now + delay + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.055);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.06);
    }
  }

  public playPour() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 1.15);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      // Filtered grain noise envelope
      const t = i / bufferSize;
      const env = Math.sin(t * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.28;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.linearRampToValueAtTime(1650, now + 0.6);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playSeal() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.18);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playStir() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 1.8);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      // Pulsed swishing cadence matching circular spoon sweeps
      const pulse = 0.4 + 0.6 * Math.abs(Math.sin(t * Math.PI * 5));
      const env = Math.sin(t * Math.PI) * pulse;
      data[i] = (Math.random() * 2 - 1) * env * 0.22;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(860, now);
    filter.frequency.linearRampToValueAtTime(1250, now + 0.9);
    filter.frequency.linearRampToValueAtTime(880, now + 1.8);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playCoffeeSip() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Gentle mug lift clink on ceramic/wood
    const clink = ctx.createOscillator();
    const clinkGain = ctx.createGain();
    clink.type = 'sine';
    clink.frequency.setValueAtTime(980, now);
    clink.frequency.exponentialRampToValueAtTime(640, now + 0.08);
    clinkGain.gain.setValueAtTime(0.001, now);
    clinkGain.gain.linearRampToValueAtTime(0.045, now + 0.01);
    clinkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    clink.connect(clinkGain);
    clinkGain.connect(ctx.destination);
    clink.start(now);
    clink.stop(now + 0.1);

    // Warm soft sip whisper around t = 0.72s
    const sipLen = Math.floor(ctx.sampleRate * 0.45);
    const sipBuf = ctx.createBuffer(1, sipLen, ctx.sampleRate);
    const sData = sipBuf.getChannelData(0);
    for (let i = 0; i < sipLen; i++) {
      const env = Math.sin((i / sipLen) * Math.PI);
      sData[i] = (Math.random() * 2 - 1) * env * 0.18;
    }
    const sipSrc = ctx.createBufferSource();
    sipSrc.buffer = sipBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now + 0.72);
    filter.Q.value = 2.2;
    const sipGain = ctx.createGain();
    sipGain.gain.setValueAtTime(0.055, now + 0.72);
    sipSrc.connect(filter);
    filter.connect(sipGain);
    sipGain.connect(ctx.destination);
    sipSrc.start(now + 0.72);

    // Gentle coaster set-down tap at t = 1.65s
    const setTap = ctx.createOscillator();
    const setGain = ctx.createGain();
    setTap.type = 'triangle';
    setTap.frequency.setValueAtTime(240, now + 1.65);
    setTap.frequency.exponentialRampToValueAtTime(110, now + 1.72);
    setGain.gain.setValueAtTime(0.001, now + 1.65);
    setGain.gain.linearRampToValueAtTime(0.06, now + 1.66);
    setGain.gain.exponentialRampToValueAtTime(0.001, now + 1.75);
    setTap.connect(setGain);
    setGain.connect(ctx.destination);
    setTap.start(now + 1.65);
    setTap.stop(now + 1.76);
  }
}

export const soundEffects = new SoundEffects();
