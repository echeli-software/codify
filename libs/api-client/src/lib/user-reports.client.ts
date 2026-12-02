import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_CLIENT_CONFIG } from './api-config.js';
import { withIdempotency } from './idempotency.js';
import type { PetRarity } from '@codify/domain';
import type { PublicIdentity } from './identity.client.js';

/** Fixed reasons, no free text (spec §8). */
export type UserReportReason = 'DISPLAY_NAME' | 'PET_NICKNAME' | 'OTHER';
export type UserReportStatus = 'OPEN' | 'RESOLVED' | 'DISMISSED';
export type UserReportAction =
  | 'clear_nickname'
  | 'reset_display_name'
  | 'dismiss';

/** One row of the staff Reports queue. */
export interface AdminUserReportItem {
  id: string;
  reason: UserReportReason;
  createdAt: string;
  status: UserReportStatus;
  reporter: { id: string; displayName: string };
  target: {
    id: string;
    displayName: string;
    /** Owner-view art: the real material, never stripped by the public flag. */
    identity: PublicIdentity;
    currentNickname: string | null;
    /** Catalog key of the active pet (rarity via the domain catalog). */
    petKey: string | null;
    /** Rarity of the active pet (catalog), staff only. */
    rarity: PetRarity | null;
  };
  /** What the reporter saw when reporting. */
  snapshot: {
    displayName: string;
    nickname: string | null;
    petKey: string | null;
  };
}

export interface AdminUserReportPage {
  items: AdminUserReportItem[];
  nextCursor: string | null;
}

export interface ResolveUserReportResult {
  ok: true;
  /** Reports closed: this one and every other open one on the same target and reason. */
  resolved: number;
  /** What was done: the action, or `dismiss` when there was nothing to act on. */
  applied: UserReportAction;
}

/**
 * A learner reports another user's display name or pet nickname. Online
 * only. A repeat (double tap, second tab, retry) is a no-op success.
 */
@Injectable({ providedIn: 'root' })
export class UserReportsClient {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CLIENT_CONFIG);

  report(userId: string, reason: UserReportReason): Promise<{ ok: true }> {
    return firstValueFrom(
      this.http.post<{ ok: true }>(
        `${this.config.baseUrl}/users/${encodeURIComponent(userId)}/report`,
        { reason },
        { context: withIdempotency() },
      ),
    );
  }
}

/** Staff Reports queue (ADMIN and SUPPORT, audited). */
@Injectable({ providedIn: 'root' })
export class AdminUserReportsClient {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CLIENT_CONFIG);
  private get base() {
    return `${this.config.baseUrl}/admin`;
  }

  /** OPEN (the default) oldest first; closed statuses newest first. */
  list(
    query: {
      status?: UserReportStatus;
      cursor?: string | null;
      targetId?: string | null;
    } = {},
  ): Promise<AdminUserReportPage> {
    let params = new HttpParams();
    if (query.status) params = params.set('status', query.status);
    if (query.cursor) params = params.set('cursor', query.cursor);
    if (query.targetId) params = params.set('targetId', query.targetId);
    return firstValueFrom(
      this.http.get<AdminUserReportPage>(`${this.base}/user-reports`, {
        params,
      }),
    );
  }

  /**
   * Closes the report and its open siblings (same target and reason).
   * `petKey` (clear_nickname) defaults to the reported pet.
   */
  resolve(
    reportId: string,
    action: UserReportAction,
    opts: { petKey?: string } = {},
  ): Promise<ResolveUserReportResult> {
    return firstValueFrom(
      this.http.post<ResolveUserReportResult>(
        `${this.base}/user-reports/${encodeURIComponent(reportId)}/resolve`,
        { action, ...(opts.petKey ? { petKey: opts.petKey } : {}) },
      ),
    );
  }

  /** Sets the display name to 'Learner'; the user gets an inbox notice. */
  resetDisplayName(userId: string): Promise<{ ok: true; displayName: string }> {
    return firstValueFrom(
      this.http.put<{ ok: true; displayName: string }>(
        `${this.base}/users/${encodeURIComponent(userId)}/display-name/reset`,
        {},
      ),
    );
  }
}
