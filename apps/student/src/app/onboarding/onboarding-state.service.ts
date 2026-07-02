import { Injectable, inject, signal } from '@angular/core';
import { MeClient } from '@codify/api-client';

/** Caches whether the current user has completed first-run onboarding. */
@Injectable({ providedIn: 'root' })
export class OnboardingStateService {
  private readonly me = inject(MeClient);
  private readonly _onboarded = signal<boolean | null>(null);
  readonly onboarded = this._onboarded.asReadonly();

  /** Loads /me once and caches the result. Fails open (true) so offline users aren't trapped. */
  async ensureLoaded(): Promise<boolean> {
    const cached = this._onboarded();
    if (cached !== null) return cached;
    try {
      const me = await this.me.me();
      this._onboarded.set(me.onboardedAt != null);
    } catch {
      this._onboarded.set(true);
    }
    return this._onboarded() ?? true;
  }

  markOnboarded(): void {
    this._onboarded.set(true);
  }
}
