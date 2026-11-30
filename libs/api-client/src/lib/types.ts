/**
 * Hand-typed API response shapes. These mirror the DTOs in
 * `apps/api/src/app/users/users.dto.ts` and the health controller. When
 * we wire OpenAPI codegen later, this file gets replaced by generated
 * types; the wrapper layer (clients/interceptors) stays the same.
 */

export type ApiUserRole = 'STUDENT' | 'TEACHER' | 'SUPPORT' | 'ADMIN';

/** docs/14 "Minors": 12–17 `minor`, 18+ `adult`. */
export type AgeGroup = 'minor' | 'adult';

/** Learning goal picked at onboarding; ranks "Recommended next". */
export type OnboardingGoal = 'career' | 'newTech' | 'ai' | 'softSkills';

export interface MeResponse {
  id: string;
  email: string;
  displayName: string;
  role: ApiUserRole;
  locale: string;
  timezone: string;
  marketingEmailOptIn: boolean;
  quietHoursStart: number | null;
  quietHoursEnd: number | null;
  onboardedAt: string | null;
  lastSeenAt: string | null;
  createdAt: string;
  /** Running totals updated by Progress completions. */
  totalXp: number;
  coins: number;
  dailyXpGoal: number | null;
  startingLevel: 'NEW' | 'SOME' | 'EXPERIENCED' | null;
  pushConsentAt: string | null;
  interests: string[];
  /** Name of the user's pet (docs/08 §10). Optional for older APIs. */
  petName?: string | null;
  /** Friends may see this user's learning activity (docs/10 §5). */
  activityFeedOptIn?: boolean;
  /** Onboarding goal; null = none stored. Optional for older APIs. */
  onboardingGoal?: OnboardingGoal | null;
  /**
   * Date of birth (YYYY-MM-DD) — GET /me only; staff views leave it out.
   * Set once with `MeClient.setBirthDate` (docs/14 "Minors").
   */
  birthDate?: string | null;
  /** 12–17 `minor`, 18+ `adult`, null = not given. Optional for older APIs. */
  ageGroup?: AgeGroup | null;
  /** ISO 3166-1 alpha-2 from the IP address; null = unknown. */
  country?: string | null;
}

export interface UpdateMeBody {
  displayName?: string;
  locale?: string;
  timezone?: string;
  quietHoursStart?: number;
  quietHoursEnd?: number;
  marketingEmailOptIn?: boolean;
  dailyXpGoal?: number;
  /** `true` marks first-run onboarding finished (sets `onboardedAt` once). */
  onboarded?: boolean;
  /** Pet name (max 30 chars); null or "" clears it. */
  petName?: string | null;
  /** Share learning activity with friends (docs/10 §5). */
  activityFeedOptIn?: boolean;
  /** Onboarding goal (one of four); null clears it. */
  onboardingGoal?: OnboardingGoal | null;
}

export interface CompleteOnboardingBody {
  dailyXpGoal: 10 | 20 | 30 | 50;
  startingLevel: 'NEW' | 'SOME' | 'EXPERIENCED';
  interests: string[];
  timezone?: string;
  pushConsent?: boolean;
}

export interface CategoryTopic {
  id: string;
  slug: string;
  name: string;
  iconName: string | null;
  colorToken: string | null;
}

export interface AdminUserListItem {
  id: string;
  /** 12–17 `minor`, 18+ `adult`, null = not given. Optional for older APIs. */
  ageGroup?: AgeGroup | null;
  email: string;
  displayName: string;
  role: ApiUserRole;
  locale: string;
  lastSeenAt: string | null;
  createdAt: string;
  /** ISO 3166-1 alpha-2 from the IP address; null = unknown. */
  country?: string | null;
}

export interface AdminUserListResponse {
  items: AdminUserListItem[];
  total: number;
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  uptimeSeconds: number;
  database: 'up' | 'down';
  /** `not_configured` when the API runs without REDIS_URL (dev only). */
  redis?: 'up' | 'down' | 'not_configured';
}
