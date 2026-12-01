import { createAnimation, type Animation } from '@ionic/angular/standalone';

const EMPHASIZED = 'cubic-bezier(0.3,0,0,1)';
const ENTER_MS = 240;
const LEAVE_MS = 160;
const SHIFT_PX = 12;

/** The subset of Ionic's `TransitionOptions` this animation reads. */
export interface CdfNavOptions {
  enteringEl: HTMLElement;
  leavingEl?: HTMLElement;
  direction?: 'forward' | 'back';
}

/**
 * Page transition (app vivo): the entering page eases in 240ms with an
 * emphasized curve, translateY 12px -> 0 (from -12px when going back) and
 * opacity 0 -> 1; the leaving page fades out over 160ms. Reduced motion
 * zeroes the duration (no translate, no fade).
 *
 * Tab switches never reach this builder (Ionic disables their animation);
 * their 120ms crossfade is CSS in styles.scss.
 */
export function cdfNavAnimation(
  _baseEl: HTMLElement,
  opts: CdfNavOptions,
  reduced: () => boolean,
): Animation {
  const duration = reduced() ? 0 : ENTER_MS;
  const shift = opts.direction === 'back' ? -SHIFT_PX : SHIFT_PX;

  const entering = createAnimation()
    .addElement(opts.enteringEl)
    .beforeRemoveClass('ion-page-invisible')
    .fromTo('transform', `translateY(${shift}px)`, 'translateY(0px)')
    .fromTo('opacity', 0, 1);

  const root = createAnimation()
    .duration(duration)
    .easing(EMPHASIZED)
    .addAnimation(entering);

  if (opts.leavingEl) {
    root.addAnimation(
      createAnimation()
        .addElement(opts.leavingEl)
        .duration(reduced() ? 0 : LEAVE_MS)
        .fromTo('opacity', 1, 0),
    );
  }
  return root;
}
