import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';

/**
 * Allowed mutation surface for `PATCH /api/me`. Role/email/clerkId are
 * intentionally NOT here — those are server-managed (role via admin
 * tooling; email + clerkId via the auth provider).
 */
export class UpdateMeDto {
  @IsOptional()
  @IsString()
  @Length(1, 80)
  displayName?: string;

  @IsOptional()
  @IsString()
  @Length(2, 16)
  locale?: string;

  @IsOptional()
  @IsString()
  @Length(2, 64)
  timezone?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1440)
  quietHoursStart?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1440)
  quietHoursEnd?: number;

  @IsOptional()
  @IsBoolean()
  marketingEmailOptIn?: boolean;
}

/** Public shape returned by /api/me. Excludes deletedAt + clerkId. */
export interface MeResponse {
  id: string;
  email: string;
  displayName: string;
  role: 'STUDENT' | 'TEACHER' | 'SUPPORT' | 'ADMIN';
  locale: string;
  timezone: string;
  marketingEmailOptIn: boolean;
  quietHoursStart: number | null;
  quietHoursEnd: number | null;
  onboardedAt: string | null;
  dailyXpGoal: number | null;
  startingLevel: 'NEW' | 'SOME' | 'EXPERIENCED' | null;
  pushConsentAt: string | null;
  /** Selected interest category slugs. */
  interests: string[];
  lastSeenAt: string | null;
  createdAt: string;
  /** Running gamification totals; cached on the student client. */
  totalXp: number;
  coins: number;
}

export const DAILY_XP_GOALS = [10, 20, 30, 50] as const;
export const STARTING_LEVELS = ['NEW', 'SOME', 'EXPERIENCED'] as const;

export class CompleteOnboardingDto {
  @IsIn(DAILY_XP_GOALS)
  dailyXpGoal!: (typeof DAILY_XP_GOALS)[number];

  @IsIn(STARTING_LEVELS)
  startingLevel!: (typeof STARTING_LEVELS)[number];

  /** Selected interest category slugs (max 8). */
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(8)
  interests!: string[];

  @IsOptional()
  @IsString()
  @Length(2, 64)
  timezone?: string;

  @IsOptional()
  @IsBoolean()
  pushConsent?: boolean;
}

export interface AdminUserListItem {
  id: string;
  email: string;
  displayName: string;
  role: 'STUDENT' | 'TEACHER' | 'SUPPORT' | 'ADMIN';
  locale: string;
  lastSeenAt: string | null;
  createdAt: string;
}
