
const audioCtx = typeof window !== 'undefined' ? new (window.AudioContext || (window as any).webkitAudioContext)() : null;

class SoundEngine {
  private enabled: boolean = true;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  private playTone(freq: number, type: OscillatorType, duration: number, volume: number = 0.1) {
    if (!audioCtx || !this.enabled) return;
    
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  playKeyPress() {
    this.playTone(800 + Math.random() * 200, 'square', 0.05, 0.02);
  }

  playHit() {
    this.playTone(1200, 'sine', 0.1, 0.05);
  }

  playMistake() {
    this.playTone(150, 'sawtooth', 0.2, 0.08);
  }

  playCombo(level: number) {
    const freq = 400 + (level * 100);
    this.playTone(freq, 'sine', 0.15, 0.05);
  }

  playGameOver() {
    if (!audioCtx || !this.enabled) return;
    const now = audioCtx.currentTime;
    [200, 150, 100].forEach((freq, i) => {
      this.playTone(freq, 'sawtooth', 0.5, 0.1);
    });
  }

  playSuccess() {
    if (!audioCtx || !this.enabled) return;
    [600, 800, 1200].forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 'sine', 0.3, 0.05), i * 100);
    });
  }
}

export const sounds = new SoundEngine();
