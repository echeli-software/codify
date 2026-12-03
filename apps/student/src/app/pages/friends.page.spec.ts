import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { LeaguesClient, MeClient } from '@codify/api-client';
import { petEntry } from '@codify/domain';
import { provideI18n } from '@codify/i18n';
import { FriendsActivityComponent } from '../components/friends-activity.component';
import { ReportSheet } from '../components/report-sheet';
import { AppToastService } from '../platform/app-toast.service';
import { OfflineGate } from '../platform/offline-gate.component';
import { TelemetryService } from '../telemetry/telemetry.service';
import { FriendsPage } from './friends.page';

const capi = petEntry('capivara.base');
if (!capi) throw new Error('catalog');

const identity = (name: string) => ({
  displayName: name,
  pet: { art: capi.art, stage: 'teen', names: capi.names },
  frame: null,
  background: null,
  color: 'c08',
});

async function mount(online = true) {
  const reportSheet = {
    enabled: () => online,
    openOverflow: jest.fn().mockResolvedValue(true),
  };
  await TestBed.configureTestingModule({
    imports: [FriendsPage],
    providers: [
      provideRouter([]),
      provideIonicAngular(),
      provideI18n(),
      {
        provide: LeaguesClient,
        useValue: {
          friends: jest.fn(async () => [
            {
              userId: 'f1',
              displayName: 'Bia',
              level: 3,
              since: '2026-11-01',
              identity: identity('Bia'),
            },
          ]),
          friendRequests: jest.fn(async () => [
            {
              id: 'r1',
              senderId: 's1',
              senderName: 'Caio',
              createdAt: '2026-12-01',
              identity: identity('Caio'),
            },
          ]),
          friendInvite: jest.fn().mockRejectedValue(new Error('x')),
        },
      },
      { provide: MeClient, useValue: { me: jest.fn().mockRejectedValue(1) } },
      {
        provide: AppToastService,
        useValue: { show: jest.fn(), error: jest.fn() },
      },
      { provide: TelemetryService, useValue: { track: jest.fn() } },
      { provide: ReportSheet, useValue: reportSheet },
    ],
  })
    .overrideComponent(FriendsPage, {
      remove: { imports: [OfflineGate, FriendsActivityComponent] },
      add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
    })
    .compileComponents();
  const f = TestBed.createComponent(FriendsPage);
  f.detectChanges();
  for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0));
  f.detectChanges();
  return { el: f.nativeElement as HTMLElement, reportSheet };
}

describe('FriendsPage rows', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('friends rows render badge portraits', async () => {
    const { el } = await mount();
    const friend = el.querySelector('[data-testid="friends-list"] .fr__row');
    const request = el.querySelector('[data-testid="requests-list"] .fr__row');
    for (const row of [friend, request]) {
      const p = row?.querySelector('cdf-pet-portrait');
      expect(p?.getAttribute('data-variant')).toBe('badge');
    }
    expect(el.querySelector('cdf-app-avatar')).toBeNull();
  });

  it('every friend and request row has an overflow menu (Report), no visible Report link', async () => {
    const { el, reportSheet } = await mount();
    const buttons = Array.from(
      el.querySelectorAll<HTMLButtonElement>('[data-testid="friend-more"]'),
    );
    expect(buttons.map((b) => b.dataset['userId'])).toEqual(['s1', 'f1']);
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual([
      'More options for Caio',
      'More options for Bia',
    ]);
    for (const row of Array.from(el.querySelectorAll('.fr__row')))
      expect(row.textContent).not.toMatch(/\bReport\b/);
    buttons[1]?.click();
    expect(reportSheet.openOverflow).toHaveBeenCalledWith('f1', 'Bia');
  });

  it('the overflow trigger is disabled offline', async () => {
    const { el } = await mount(false);
    const buttons = Array.from(
      el.querySelectorAll<HTMLButtonElement>('[data-testid="friend-more"]'),
    );
    expect(buttons.length).toBe(2);
    expect(buttons.every((b) => b.disabled)).toBe(true);
  });
});
