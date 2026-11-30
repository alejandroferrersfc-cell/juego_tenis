// ===== Motor de sonido sintético (Web Audio API, sin archivos externos) =====
const TennisAudio = (() => {
  let ctx = null;
  let muted = false;

  try {
    muted = localStorage.getItem("carrera-tenis-muted") === "1";
  } catch (e) { /* sin almacenamiento */ }

  function ensureContext() {
    if (muted || typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, duration, type = "sine", gainVal = 0.08, delay = 0, freqEnd = null) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function play(effect) {
    if (muted) return;
    try {
      if (effect === "hit") {
        tone(220, 0.07, "triangle", 0.09, 0, 95);
        tone(140, 0.06, "sine", 0.05, 0.14, 80);
      } else if (effect === "ace") {
        tone(340, 0.09, "triangle", 0.11, 0, 120);
        tone(523, 0.10, "sine", 0.06, 0.14);
        tone(659, 0.14, "sine", 0.07, 0.22);
      } else if (effect === "fault") {
        tone(170, 0.14, "sawtooth", 0.05, 0, 110);
      } else if (effect === "pointWin") {
        tone(440, 0.09, "sine", 0.06, 0);
        tone(587, 0.13, "sine", 0.07, 0.08);
      } else if (effect === "pointLoss") {
        tone(290, 0.10, "triangle", 0.05, 0);
        tone(220, 0.15, "triangle", 0.05, 0.09);
      } else if (effect === "game") {
        tone(523, 0.10, "triangle", 0.07, 0);
        tone(659, 0.10, "triangle", 0.07, 0.09);
        tone(784, 0.18, "triangle", 0.08, 0.18);
      } else if (effect === "trophy") {
        tone(523, 0.12, "triangle", 0.08, 0);
        tone(659, 0.12, "triangle", 0.08, 0.11);
        tone(784, 0.12, "triangle", 0.08, 0.22);
        tone(1046, 0.30, "triangle", 0.10, 0.33);
      }
    } catch (e) { /* ignorar restricciones de autoplay */ }
  }

  function isMuted() { return muted; }
  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem("carrera-tenis-muted", muted ? "1" : "0"); } catch (e) { /* nada */ }
    return muted;
  }

  return { play, isMuted, toggleMute };
})();
