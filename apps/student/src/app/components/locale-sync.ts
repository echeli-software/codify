import { Injectable, inject } from '@angular/core';
import { MeClient } from '@codify/api-client';
import { AuthService } from '@codify/auth';
import { I18nService, isLocale, type Locale } from '@codify/i18n';
import { OfflineSyncService } from '../offline/offline-sync.service.js';

const KEY = 'codify.locale.synced.';
/** An account this young was just created: the device knows its language. */
export const NEW_ACCOUNT_MS = 10 * 60 * 1000;

export type LocaleDecision = 'none' | 'push' | 'adopt';

/**
 * docs/11 §5: the language on the account (emails, pushes) and the one on
 * the screen should agree the first time an account meets a device.
 *
 *   none   they already agree
 *   push   send the device's language to the account: the account was just
 *          created (its language is only the server default, or what the
 *          sign-up request said), or the user picked a language on this
 *          device before signing in
 *   adopt  an existing account on a device that only detected its
 *          language: show the account's language
 *
 * After this first meeting the language switcher keeps both in step.
 */
export function decideLocale(s: {
  server: string;
  ui: Locale;
  chosenOnDevice: boolean;
  accountAgeMs: number;
}): LocaleDecision {
  if (s.server === s.ui) return 'none';
  if (s.chosenOnDevice || s.accountAgeMs < NEW_ACCOUNT_MS) return 'push';
  return isLocale(s.server) ? 'adopt' : 'push';
}

/** Runs {@link decideLocale} once per account on this device. */
@Injectable({ providedIn: 'root' })
export class LocaleSync {
  private readonly me = inject(MeClient);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly sync = inject(OfflineSyncService);

  async check(now = Date.now()): Promise<LocaleDecision> {
    const userId = this.auth.user()?.id;
    if (!userId || this.done(userId)) return 'none';
    let me: { locale: string; createdAt: string };
    try {
      me = await this.me.me();
    } catch {
      return 'none'; // offline: next start
    }
    const ui = this.i18n.currentLocale();
    const decision = decideLocale({
      server: me.locale,
      ui,
      chosenOnDevice: this.i18n.hasStoredChoice(),
      accountAgeMs: now - Date.parse(me.createdAt),
    });
    if (decision === 'push') {
      this.auth.updateProfile({ locale: ui });
      await this.sync.updatePreferences({ locale: ui }).catch(() => false);
    } else if (decision === 'adopt' && isLocale(me.locale)) {
      await this.i18n.setLocale(me.locale);
    }
    this.mark(userId);
    return decision;
  }

  private done(userId: string): boolean {
    try {
      return localStorage.getItem(KEY + userId) === '1';
    } catch {
      return false;
    }
  }

  private mark(userId: string): void {
    try {
      localStorage.setItem(KEY + userId, '1');
    } catch {
      /* best-effort */
    }
  }
}
