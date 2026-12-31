const KEY = "clube-som-dos-pedidos";

/** A escolha vale para este aparelho. Sem armazenamento, o som começa desligado. */
export function readSoundChoice(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function saveSoundChoice(isOn: boolean) {
  try {
    if (isOn) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {}
}

let context: AudioContext | null = null;

/** O navegador só libera som depois de um toque na página. */
export function unlockSound() {
  try {
    context ??= new AudioContext();
    void context.resume().catch(() => {});
  } catch {}
}

/** Duas notas curtas, geradas na hora: não há arquivo de som para baixar. */
export function playChime() {
  unlockSound();
  if (!context) return;
  for (const [index, frequency] of [784, 1047].entries()) {
    const start = context.currentTime + index * 0.18;
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(0.3, start + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
    tone.connect(volume).connect(context.destination);
    tone.start(start);
    tone.stop(start + 0.5);
  }
}
