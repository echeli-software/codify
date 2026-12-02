import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { I18nService, provideI18n } from '@codify/i18n';
import {
  LeaderboardActions,
  LeaderboardPortrait,
  LeaderboardTable,
  type LeaderboardRow,
} from './leaderboard-table.js';

const ROWS: LeaderboardRow[] = Array.from({ length: 6 }, (_, i) => ({
  userId: `u${i}`,
  displayName: `User ${i + 1}`,
  weeklyXp: 100 - i,
  level: 2,
  rank: i + 1,
  isMe: i === 5,
}));

@Component({
  imports: [LeaderboardTable, LeaderboardPortrait, LeaderboardActions],
  template: `
    <cdf-leaderboard-table [rows]="rows" [visibleRows]="2">
      <ng-template cdfLeaderboardPortrait let-row>
        <i class="t-portrait">{{ row.userId }}</i>
      </ng-template>
      <ng-template cdfLeaderboardActions let-row>
        <b class="t-action">{{ row.userId }}</b>
      </ng-template>
    </cdf-leaderboard-table>
  `,
})
class Host {
  rows = ROWS;
}

describe('LeaderboardTable slots', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideI18n()],
    });
    TestBed.inject(I18nService).setLocale('en-US');
  });

  it('renders the portrait and actions templates per row', async () => {
    const f = TestBed.createComponent(Host);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    // `me` is outside the 2 visible rows, so the pinned row always renders.
    const pinned = el.querySelector('.cdf-board__pinned')!;
    expect(
      pinned.querySelector('.cdf-board__portrait .t-portrait')?.textContent,
    ).toBe('u5');
    expect(
      pinned.querySelector('.cdf-board__actions .t-action')?.textContent,
    ).toBe('u5');
    expect(el.querySelector('.cdf-board__avatar')).toBeNull();
  });

  it('keeps the actions cell in the last column for a safe row', async () => {
    const f = TestBed.createComponent(Host);
    await f.whenStable();
    const pinned = (f.nativeElement as HTMLElement).querySelector(
      '.cdf-board__pinned',
    )!;
    // No promote/demote counts: the row is `safe`, so it has no zone cell.
    expect(pinned.querySelector('.cdf-board__zone')).toBeNull();
    const row = pinned.querySelector('.cdf-board__row')!;
    const actions = row.querySelector<HTMLElement>('.cdf-board__actions')!;
    expect(row.lastElementChild).toBe(actions);
    const scss = readFileSync(
      join(__dirname, 'leaderboard-table.scss'),
      'utf8',
    );
    expect(scss).toMatch(/&__actions\s*\{[^}]*grid-column:\s*7/);
    expect(scss).toMatch(/grid-template-columns:\s*(\S+\s+){6}\S+;/);
  });
});
