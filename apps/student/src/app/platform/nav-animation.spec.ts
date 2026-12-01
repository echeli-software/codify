import { cdfNavAnimation } from './nav-animation';

function run(direction: 'forward' | 'back', reduced = false) {
  const enteringEl = document.createElement('div');
  const leavingEl = document.createElement('div');
  const anim = cdfNavAnimation(
    document.createElement('div'),
    { enteringEl, leavingEl, direction },
    () => reduced,
  );
  const [entering, leaving] = anim.childAnimations;
  return { anim, entering, leaving };
}

describe('cdfNavAnimation', () => {
  it('forward: 240ms enter, translateY 12px→0 and opacity 0→1', () => {
    const { anim, entering } = run('forward');
    expect(anim.getDuration()).toBe(240);
    const frames = entering.getKeyframes();
    expect(frames[0]).toMatchObject({
      transform: 'translateY(12px)',
      opacity: 0,
    });
    expect(frames[frames.length - 1]).toMatchObject({
      transform: 'translateY(0px)',
      opacity: 1,
    });
  });

  it('leaving page fades out over 160ms', () => {
    const { leaving } = run('forward');
    expect(leaving.getDuration()).toBe(160);
    const frames = leaving.getKeyframes();
    expect(frames[0]).toMatchObject({ opacity: 1 });
    expect(frames[frames.length - 1]).toMatchObject({ opacity: 0 });
  });

  it('back: reverses', () => {
    const { entering } = run('back');
    expect(entering.getKeyframes()[0]).toMatchObject({
      transform: 'translateY(-12px)',
    });
  });

  it('reduced motion: duration 0', () => {
    const { anim, leaving } = run('forward', true);
    // Ionic clamps 0 to 1ms where Web Animations are unsupported (jsdom).
    expect(anim.getDuration()).toBeLessThanOrEqual(1);
    expect(leaving.getDuration()).toBeLessThanOrEqual(1);
  });
});
