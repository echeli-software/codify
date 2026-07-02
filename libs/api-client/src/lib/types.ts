/**
 * Hand-typed API response shapes. These mirror the DTOs in
 * `apps/api/src/app/users/users.dto.ts` and the health controller. When
 * we wire OpenAPI codegen later, this file gets replaced by generated
 * types; the wrapper layer (clients/interceptors) stays the same.
 */

export type ApiUserRole = 'STUDENT' | 'TEACHER' | 'SUPPORT' | 'ADMIN';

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
}

export interface UpdateMeBody {
  displayName?: string;
  locale?: string;
  timezone?: string;
  quietHoursStart?: number;
  quietHoursEnd?: number;
  marketingEmailOptIn?: boolean;
  dailyXpGoal?: number;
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
  email: string;
  displayName: string;
  role: ApiUserRole;
  locale: string;
  lastSeenAt: string | null;
  createdAt: string;
}

export interface AdminUserListResponse {
  items: AdminUserListItem[];
  total: number;
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  uptimeSeconds: number;
  database: 'up' | 'down';
}
