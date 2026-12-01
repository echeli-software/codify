import { effect, signal, untracked, type Signal } from '@angular/core';

/**
 * Returns a flag that turns true whenever `value` changes (never on the first
 * run). Bind it to `[class.cdf-pop]` and call `.set(false)` on `animationend`.
 * Must run in an injection context.
 */
export function popOnChange(value: Signal<unknown>) {
  const pop = signal(false);
  let first = true;
  effect(() => {
    value();
    if (first) {
      first = false;
      return;
    }
    untracked(() => pop.set(true));
  });
  return pop;
}
