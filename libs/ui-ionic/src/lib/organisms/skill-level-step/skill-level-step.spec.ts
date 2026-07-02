import { TestBed } from '@angular/core/testing';
import { SkillLevelStep, SKILL_LEVELS } from './skill-level-step.js';

describe('SkillLevelStep', () => {
  it('exposes three ordered levels', () => {
    expect(SKILL_LEVELS.map((l) => l.value)).toEqual(['NEW', 'SOME', 'EXPERIENCED']);
  });

  it('emits the chosen level', () => {
    TestBed.configureTestingModule({
      imports: [SkillLevelStep],
    });

    const fixture = TestBed.createComponent(SkillLevelStep);
    const c = fixture.componentInstance;

    const emitted: string[] = [];
    c.valueChange.subscribe((v: string) => emitted.push(v));

    c.choose('SOME');

    expect(emitted).toEqual(['SOME']);
  });
});
