import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import type { PetRarity } from '@codify/domain';
import type { PublicIdentity } from '../pets/pets.dto.js';

/** Fixed reasons, no free text: nothing extra is collected from minors (spec §8). */
export const USER_REPORT_REASONS = [
  'DISPLAY_NAME',
  'PET_NICKNAME',
  'OTHER',
] as const;
export type UserReportReason = (typeof USER_REPORT_REASONS)[number];

export const USER_REPORT_STATUSES = ['OPEN', 'RESOLVED', 'DISMISSED'] as const;
export type UserReportStatus = (typeof USER_REPORT_STATUSES)[number];

export const USER_REPORT_ACTIONS = [
  'clear_nickname',
  'reset_display_name',
  'dismiss',
] as const;
export type UserReportAction = (typeof USER_REPORT_ACTIONS)[number];

/** POST /users/:id/report */
export class ReportUserDto {
  @IsIn(USER_REPORT_REASONS)
  reason!: UserReportReason;
}

/** GET /admin/user-reports */
export class ListUserReportsQueryDto {
  @IsOptional()
  @IsIn(USER_REPORT_STATUSES)
  status?: UserReportStatus;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  cursor?: string;

  /** Only reports about this user. */
  @IsOptional()
  @IsUUID()
  targetId?: string;
}

/**
 * POST /admin/user-reports/:id/resolve. The action is not checked against
 * the report's reason (staff discretion).
 */
export class ResolveUserReportDto {
  @IsIn(USER_REPORT_ACTIONS)
  action!: UserReportAction;

  /** clear_nickname only: the pet to clear. Defaults to the reported one (`petKeySnapshot`). */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  petKey?: string;
}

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
    /** Catalog key of the active pet (staff only; rarity via the catalog). */
    petKey: string | null;
    /** Rarity of the active pet, from the catalog (staff only). */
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
  /** Pass back as `cursor` for the next page; null on the last one. */
  nextCursor: string | null;
}

export interface ResolveUserReportResult {
  ok: true;
  /** Reports closed: this one and every other open one on the same target and reason. */
  resolved: number;
  /**
   * What was done: the requested action, or `dismiss` when there was
   * nothing to act on (no nickname, already 'Learner', deleted account).
   */
  applied: UserReportAction;
}
