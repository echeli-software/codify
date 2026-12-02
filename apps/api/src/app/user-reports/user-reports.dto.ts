import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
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
}

/** POST /admin/user-reports/:id/resolve */
export class ResolveUserReportDto {
  @IsIn(USER_REPORT_ACTIONS)
  action!: UserReportAction;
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
}
