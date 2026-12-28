import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { TrickKey } from '@codify/domain';
import { SPECIES_KEYS, type PetArt } from './pet-art.types.js';
import { CHEER_MS } from './pet-cheers.js';
import { TRICK_MS } from './pet-tricks.js';
import { PetComponent } from './pet.component.js';
import { DEFAULT_SCENE_PET } from './render-pet.js';

@Component({
  imports: [PetComponent],
  template: `<cdf-pet
    [art]="art()"
    [size]="size()"
    [animate]="animate()"
    [mood]="mood()"
    [stage]="stage()"
    [reaction]="reaction()"
    [silhouette]="silhouette()"
  />`,
})
class HostComponent {
  art = signal<PetArt>(DEFAULT_SCENE_PET);
  size = signal(64);
  animate = signal(true);
  mood = signal<'happy' | 'sleepy' | undefined>(undefined);
  stage = signal<'baby' | 'teen' | 'adult'>('adult');
  reaction = signal<'none' | 'hop' | TrickKey>('none');
  silhouette = signal(false);
}

function setup() {
  const fixture = TestBed.createComponent(HostComponent);
  fixture.detectChanges();
  const host = fixture.nativeElement.querySelector('cdf-pet') as HTMLElement;
  return { fixture, host };
}

const MONSTRO: PetArt = {
  kind: 'monstro',
  body: 'round',
  eyes: 'two',
  mouth: 'smile',
  top: 'cat',
  pattern: 'belly',
  c1: '#8bd448',
  c2: '#3ddbb0',
  material: 'none',
  rarePart: 'none',
  accessory: 'none',
};

describe('PetComponent', () => {
  it('renders the pet SVG at the requested size', () => {
    const { host } = setup();
    const svg = host.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('viewBox')).toBe('-8 -12 136 136');
    expect(host.style.width).toBe('64px');
    expect(host.style.height).toBe('64px');
  });

  it('re-renders when art or mood change', async () => {
    const { fixture, host } = setup();
    expect(host.querySelector('.blink')).not.toBeNull();
    fixture.componentInstance.mood.set('sleepy');
    fixture.detectChanges();
    expect(host.querySelector('.blink')).toBeNull();
    fixture.componentInstance.art.set({
      ...DEFAULT_SCENE_PET,
      species: 'polvo',
    });
    fixture.detectChanges();
    // Octopus has tentacles instead of feet.
    expect(host.querySelector('svg')?.innerHTML).toContain('M30 84Q');
  });

  it('marks the host still when animate is false', () => {
    const { fixture, host } = setup();
    expect(host.classList.contains('cdf-pet--still')).toBe(false);
    fixture.componentInstance.animate.set(false);
    fixture.detectChanges();
    expect(host.classList.contains('cdf-pet--still')).toBe(true);
  });

  it('renders the stage', () => {
    const { fixture, host } = setup();
    expect(host.querySelector('.pet-stage')).toBeNull();
    fixture.componentInstance.stage.set('baby');
    fixture.detectChanges();
    expect(host.querySelector('.pet-stage')).not.toBeNull();
  });

  it('silhouette adds the class and no animation', () => {
    const { fixture, host } = setup();
    fixture.componentInstance.silhouette.set(true);
    fixture.componentInstance.reaction.set('hop');
    fixture.detectChanges();
    expect(host.classList.contains('cdf-pet--silhouette')).toBe(true);
    expect(host.classList.contains('cdf-pet--hop')).toBe(false);
    // Jest doesn't load component styles: assert on the stylesheet source.
    const scss = readFileSync(join(__dirname, 'pet-animations.scss'), 'utf8');
    expect(scss).toMatch(
      /\.cdf-pet--silhouette\s*\{[^}]*\{[^}]*brightness\(0\)[^}]*opacity: 0\.85/,
    );
    expect(scss).toMatch(
      /\.cdf-pet--still,\s*\.cdf-pet--silhouette\s*\{\s*@include cdf-pet-still/,
    );
  });

  describe('hop', () => {
    afterEach(() => {
      jest.useRealTimers();
      document.documentElement.classList.remove('cdf-reduced-motion');
    });

    it('each species has its own cheer, and it ends', () => {
      jest.useFakeTimers();
      const { fixture, host } = setup();
      const scss = readFileSync(join(__dirname, 'pet-cheers.scss'), 'utf8');
      for (const species of SPECIES_KEYS) {
        fixture.componentInstance.art.set({ ...DEFAULT_SCENE_PET, species });
        fixture.componentInstance.reaction.set('none');
        fixture.detectChanges();
        fixture.componentInstance.reaction.set('hop');
        fixture.detectChanges();
        expect(host.classList.contains(`cdf-pet--cheer-${species}`)).toBe(true);
        expect(host.classList.contains('cdf-pet--hop')).toBe(false);
        jest.advanceTimersByTime(CHEER_MS[species]);
        fixture.detectChanges();
        expect(host.className).not.toContain('cheer');
        // The stylesheet and the timer agree, within the 400 to 700 ms budget.
        expect(CHEER_MS[species]).toBeGreaterThanOrEqual(400);
        expect(CHEER_MS[species]).toBeLessThanOrEqual(700);
        expect(scss).toContain(`  ${species}: ${CHEER_MS[species]}ms,`);
        expect(scss).toContain(`@keyframes cdf-pet-cheer-${species} {`);
      }
    });

    it('a monster hops for 400ms', () => {
      jest.useFakeTimers();
      const { fixture, host } = setup();
      fixture.componentInstance.art.set(MONSTRO);
      fixture.componentInstance.reaction.set('hop');
      fixture.detectChanges();
      expect(host.classList.contains('cdf-pet--hop')).toBe(true);
      jest.advanceTimersByTime(400);
      fixture.detectChanges();
      expect(host.classList.contains('cdf-pet--hop')).toBe(false);
    });

    it('hop under reduced motion does nothing', () => {
      document.documentElement.classList.add('cdf-reduced-motion');
      const { fixture, host } = setup();
      fixture.componentInstance.reaction.set('hop');
      fixture.detectChanges();
      expect(host.className).not.toContain('cheer');
      expect(host.classList.contains('cdf-pet--hop')).toBe(false);
    });
  });

  describe('tricks', () => {
    afterEach(() => {
      jest.useRealTimers();
      document.documentElement.classList.remove('cdf-reduced-motion');
    });

    it('trick sets and clears its class', () => {
      jest.useFakeTimers();
      const { fixture, host } = setup();
      for (const key of Object.keys(TRICK_MS) as TrickKey[]) {
        expect(TRICK_MS[key]).toBeLessThanOrEqual(1200);
        fixture.componentInstance.reaction.set('none');
        fixture.detectChanges();
        fixture.componentInstance.reaction.set(key);
        fixture.detectChanges();
        expect(host.classList.contains(`cdf-pet--trick-${key}`)).toBe(true);
        expect(host.classList.contains('cdf-pet')).toBe(true);
        jest.advanceTimersByTime(TRICK_MS[key]);
        fixture.detectChanges();
        expect(host.classList.contains(`cdf-pet--trick-${key}`)).toBe(false);
      }
    });

    it('nothing plays under reduced motion', () => {
      document.documentElement.classList.add('cdf-reduced-motion');
      const { fixture, host } = setup();
      fixture.componentInstance.reaction.set('spin');
      fixture.detectChanges();
      expect(host.classList.contains('cdf-pet--trick-spin')).toBe(false);
    });

    it('silhouettes never play a trick', () => {
      const { fixture, host } = setup();
      fixture.componentInstance.silhouette.set(true);
      fixture.componentInstance.reaction.set('flip');
      fixture.detectChanges();
      expect(host.classList.contains('cdf-pet--trick-flip')).toBe(false);
    });
  });
});
