export class ArcadeAudio {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.context = null;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  async unlock() {
    if (!this.enabled) return;
    const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioContext) return;
    this.context ||= new AudioContext();
    if (this.context.state === 'suspended') {
      await this.context.resume();
    }
  }

  play(type) {
    if (!this.enabled || !this.context || this.context.state !== 'running') return;

    const presets = {
      paddle: { from: 235, to: 315, duration: 0.055, volume: 0.035, wave: 'square' },
      wall: { from: 150, to: 125, duration: 0.04, volume: 0.022, wave: 'square' },
      point: { from: 115, to: 62, duration: 0.18, volume: 0.045, wave: 'sawtooth' },
      serve: { from: 360, to: 540, duration: 0.09, volume: 0.028, wave: 'square' },
      select: { from: 280, to: 460, duration: 0.07, volume: 0.025, wave: 'square' },
      win: { from: 330, to: 660, duration: 0.28, volume: 0.04, wave: 'triangle' },
    };
    const preset = presets[type] || presets.select;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    oscillator.type = preset.wave;
    oscillator.frequency.setValueAtTime(preset.from, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, preset.to), now + preset.duration);
    gain.gain.setValueAtTime(preset.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + preset.duration);

    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + preset.duration + 0.01);
  }
}
