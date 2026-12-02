import { TRICK_MS } from '@codify/avatar-art';
import { TestBed } from '@angular/core/testing';
import {
  PET_CHEER_REPLAY_MS,
  PET_HOP_MS,
  PET_TRICK_MS,
  PetReactionService,
} from './pet-reaction.service.js';

describe('PetReactionService', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('lesson hops, level-up plays the trick, each resets to none', () => {
    const s = TestBed.inject(PetReactionService);
    expect(s.reaction()).toBe('none');
    s.cheer();
    expect(s.reaction()).toBe('hop');
    jest.advanceTimersByTime(PET_HOP_MS);
    expect(s.reaction()).toBe('none');
    s.cheer('levelUp');
    expect(s.reaction()).toBe('trick');
    expect(s.lastCheerKind()).toBe('levelUp');
    jest.advanceTimersByTime(PET_TRICK_MS);
    expect(s.reaction()).toBe('none');
  });

  it('remembers the latest cheer for replay', () => {
    const s = TestBed.inject(PetReactionService);
    expect(s.isCheerRecent()).toBe(false);
    s.cheer();
    const at = s.lastCheerAt()!;
    expect(s.isCheerRecent(at + PET_CHEER_REPLAY_MS)).toBe(true);
    expect(s.isCheerRecent(at + PET_CHEER_REPLAY_MS + 1)).toBe(false);
  });

  it('PET_TRICK_MS covers the longest trick', () => {
    expect(PET_TRICK_MS).toBeGreaterThanOrEqual(
      Math.max(...Object.values(TRICK_MS)),
    );
  });
});
