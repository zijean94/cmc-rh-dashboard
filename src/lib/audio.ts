let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

function beep(frequence: number, dureeMs: number, delaiMs: number, volume = 0.15) {
  const c = getContext();
  if (!c) return;
  const startTime = c.currentTime + delaiMs / 1000;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(frequence, startTime);
  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + dureeMs / 1000);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(startTime);
  osc.stop(startTime + dureeMs / 1000 + 0.02);
}

export function jouerAlerteContrat() {
  beep(880, 160, 0);
  beep(660, 160, 180);
}

export function jouerAlerteRetraite() {
  beep(520, 220, 0);
  beep(390, 220, 240);
  beep(520, 220, 480);
}
