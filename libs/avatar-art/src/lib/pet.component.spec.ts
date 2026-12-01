import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { PetArt } from './pet-art.types.js';
import { PetComponent } from './pet.component.js';
import { DEFAULT_SCENE_PET } from './render-pet.js';

@Component({
  imports: [PetComponent],
  template: `<cdf-pet [art]="art()" [size]="size()" [animate]="animate()" [mood]="mood()" />`,
})
class HostComponent {
  art = signal<PetArt>(DEFAULT_SCENE_PET);
  size = signal(64);
  animate = signal(true);
  mood = signal<'happy' | 'sleepy' | undefined>(undefined);
}

function setup() {
  const fixture = TestBed.createComponent(HostComponent);
  fixture.detectChanges();
  const host = fixture.nativeElement.querySelector('cdf-pet') as HTMLElement;
  return { fixture, host };
}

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
    fixture.componentInstance.art.set({ ...DEFAULT_SCENE_PET, species: 'polvo' });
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
});
