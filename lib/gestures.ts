/** Convierte la rueda y el panel táctil en pasos: un gesto, un paso.
 *  El problema es la inercia del panel táctil, que sigue enviando eventos después de soltar. */
export function createStepper(opts: { threshold?: number; onStep: (dir: 1 | -1) => boolean; onPull?: (amount: number) => void }) {
  const threshold = opts.threshold ?? 60;
  let acc = 0, lastT = -1e9, last = 0, armed = true, same = 0, peak = 0, fell = false;
  return (delta: number, now: number) => {
    const abs = Math.abs(delta), quiet = now - lastT > 140, flip = last !== 0 && Math.sign(delta) !== Math.sign(last);
    // ratón de rueda: valores grandes e idénticos. La inercia siempre decae.
    same = !quiet && Math.abs(abs - Math.abs(last)) < 0.5 ? same + 1 : 0;
    const wheel = abs >= 80 && same >= 3;
    // un segundo deslizamiento solo cuenta si el primero ya había empezado a decaer
    if (!armed) { peak = Math.max(peak, abs); if (abs < peak * 0.6) fell = true; }
    const rising = fell && abs > Math.abs(last) * 1.35 && abs > 14;
    if (quiet || flip) { acc = 0; armed = true; }
    else if (!armed && (rising || wheel)) { armed = true; acc = 0; }
    lastT = now; last = delta;
    if (!armed) return;
    acc += delta;
    if (Math.abs(acc) >= threshold) {
      opts.onStep(acc > 0 ? 1 : -1);
      // haya cambiado o no (podía estar en plena transición), este gesto ya está gastado
      acc = 0; armed = false; same = 0; peak = abs; fell = false; opts.onPull?.(0);
    } else opts.onPull?.(acc / threshold);
  };
}
