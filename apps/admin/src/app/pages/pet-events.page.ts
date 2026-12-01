import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18nService, TranslatePipe } from '@codify/i18n';
import {
  Button,
  EmptyState,
  FormField,
  Icon,
  Input,
  Skeleton,
  ToastService,
  Toggle,
} from '@codify/ui-bootstrap';
import { PetComponent } from '@codify/avatar-art';
import { AdminPetsClient, type AdminPetEvent } from '@codify/api-client';
import { AdminErrors } from '../core/errors';
import { LoadError } from '../core/load-error';
import type { HasUnsavedChanges } from '../core/unsaved-changes';

/** The editable fields of one event; dates as UTC `datetime-local` values. */
export interface PetEventDraft {
  startsAt: string;
  endsAt: string;
  goalLessons: number | string;
  isActive: boolean;
}

const UTC_INPUT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const YEAR_MS = 365 * 86_400_000;

/** ISO instant → `YYYY-MM-DDTHH:mm` in UTC (the event windows are UTC). */
export function isoToUtcInput(iso: string): string {
  return new Date(iso).toISOString().slice(0, 16);
}

/** `YYYY-MM-DDTHH:mm` read as UTC → ISO; null when malformed. */
export function utcInputToIso(v: string): string | null {
  if (!UTC_INPUT.test(v)) return null;
  const d = new Date(`${v}:00Z`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function eventDraftOf(ev: AdminPetEvent): PetEventDraft {
  return {
    startsAt: isoToUtcInput(ev.startsAt),
    endsAt: isoToUtcInput(ev.endsAt),
    goalLessons: ev.goalLessons,
    isActive: ev.isActive,
  };
}

/**
 * Mirrors the API: a half-open window that starts before it ends and is
 * shorter than a year (yearly occurrences never overlap); goal 1–1000.
 */
export function validateEventDraft(d: PetEventDraft): Record<string, string> {
  const errs: Record<string, string> = {};
  const s = utcInputToIso(d.startsAt);
  const e = utcInputToIso(d.endsAt);
  const span = s && e ? Date.parse(e) - Date.parse(s) : NaN;
  if (!(span > 0 && span < YEAR_MS))
    errs['endsAt'] = 'admin.pets.events.invalidWindow';
  const g = Number(d.goalLessons);
  if (!Number.isInteger(g) || g < 1 || g > 1000)
    errs['goalLessons'] = 'admin.pets.events.invalidGoal';
  return errs;
}

function sameDraft(a: PetEventDraft, b: PetEventDraft): boolean {
  return (
    a.startsAt === b.startsAt &&
    a.endsAt === b.endsAt &&
    Number(a.goalLessons) === Number(b.goalLessons) &&
    a.isActive === b.isActive
  );
}

/**
 * Pets → Events: each yearly event's stored window, lesson goal and active
 * flag (ADMIN, audited). Occurrences are computed from the stored window
 * shifted by whole years, so an edit moves every later year — the page
 * says so, and that movable holidays (carnaval) need a yearly edit.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    Button,
    EmptyState,
    FormField,
    Icon,
    Input,
    LoadError,
    PetComponent,
    Skeleton,
    Toggle,
    TranslatePipe,
  ],
  template: `
    <div class="admin-page">
      <header class="page-head">
        <div>
          <h1>{{ 'admin.pets.events.title' | translate }}</h1>
          <p class="muted">{{ 'admin.pets.events.subtitle' | translate }}</p>
        </div>
      </header>

      <p class="admin-card note" role="note" data-testid="recur-note">
        <cdf-icon name="info" size="sm" />
        <span>{{ 'admin.pets.events.recurNote' | translate }}</span>
      </p>

      @if (error(); as err) {
        <cdf-admin-load-error [error]="err" (retry)="load()" />
      } @else if (events(); as list) {
        @if (list.length === 0) {
          <cdf-empty-state
            icon="calendar"
            [title]="'admin.pets.events.emptyTitle' | translate"
            [description]="'admin.pets.events.emptyDescription' | translate"
          />
        }
        @for (ev of list; track ev.key) {
          <form
            class="admin-card event"
            [attr.data-key]="ev.key"
            (submit)="save($event, ev)"
          >
            <header class="section-head">
              <h2>
                {{ ev.names[locale()] }}
                <span class="mono small muted">{{ ev.key }}</span>
              </h2>
              <cdf-toggle
                [name]="ev.key + '-active'"
                [label]="'admin.pets.events.isActive' | translate"
                [(ngModel)]="drafts[ev.key].isActive"
              />
            </header>
            <div
              class="entries"
              [attr.aria-label]="'admin.pets.events.entries' | translate"
            >
              @for (e of ev.entries; track e.key) {
                <span class="entry">
                  <cdf-pet [art]="e.art" [size]="48" [animate]="false" />
                  <span class="small">{{ e.names[locale()] }}</span>
                </span>
              }
            </div>
            <div class="form-grid">
              <cdf-form-field
                [label]="'admin.pets.events.startsAt' | translate"
                [controlId]="ev.key + '-starts'"
              >
                <input
                  class="form-control"
                  type="datetime-local"
                  [id]="ev.key + '-starts'"
                  [name]="ev.key + '-starts'"
                  [(ngModel)]="drafts[ev.key].startsAt"
                />
              </cdf-form-field>
              <cdf-form-field
                [label]="'admin.pets.events.endsAt' | translate"
                [controlId]="ev.key + '-ends'"
                [error]="fieldError(ev.key, 'endsAt')"
              >
                <input
                  class="form-control"
                  type="datetime-local"
                  [id]="ev.key + '-ends'"
                  [name]="ev.key + '-ends'"
                  [(ngModel)]="drafts[ev.key].endsAt"
                />
              </cdf-form-field>
              <cdf-form-field
                [label]="'admin.pets.events.goalLessons' | translate"
                [controlId]="ev.key + '-goal'"
                [error]="fieldError(ev.key, 'goalLessons')"
              >
                <cdf-input
                  type="number"
                  [inputId]="ev.key + '-goal'"
                  [name]="ev.key + '-goal'"
                  [(ngModel)]="drafts[ev.key].goalLessons"
                />
              </cdf-form-field>
            </div>
            <p class="small muted">
              {{ 'admin.pets.events.next' | translate }}:
              {{ utc(ev.next.startsAt) }} – {{ utc(ev.next.endsAt) }}
            </p>
            <div class="form-actions">
              <cdf-button
                kind="primary"
                type="submit"
                [loading]="saving() === ev.key"
                >{{ 'admin.common.save' | translate }}</cdf-button
              >
            </div>
          </form>
        }
      } @else {
        <cdf-skeleton shape="rect" height="240px" />
      }
    </div>
  `,
  styles: [
    `
      .note {
        display: flex;
        gap: var(--cdf-space-2);
        align-items: flex-start;
        cdf-icon {
          color: var(--cdf-color-warning);
        }
      }
      .event h2 {
        display: flex;
        align-items: baseline;
        gap: var(--cdf-space-2);
      }
      .entries {
        display: flex;
        flex-wrap: wrap;
        gap: var(--cdf-space-3);
        margin-bottom: var(--cdf-space-3);
      }
      .entry {
        display: flex;
        align-items: center;
        gap: var(--cdf-space-2);
      }
    `,
  ],
})
export class PetEventsPage implements HasUnsavedChanges {
  private readonly client = inject(AdminPetsClient);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  private readonly errors = inject(AdminErrors);

  protected readonly events = signal<AdminPetEvent[] | null>(null);
  protected readonly error = signal<unknown>(null);
  protected readonly saving = signal<string | null>(null);
  protected readonly fieldErrors = signal<
    Record<string, Record<string, string>>
  >({});
  protected drafts: Record<string, PetEventDraft> = {};

  protected readonly locale = computed(() =>
    this.i18n.currentLocale() === 'en-US' ? 'en-US' : 'pt-BR',
  );

  constructor() {
    void this.load();
  }

  hasUnsavedChanges(): boolean {
    return (this.events() ?? []).some(
      (ev) =>
        this.drafts[ev.key] &&
        !sameDraft(this.drafts[ev.key], eventDraftOf(ev)),
    );
  }

  protected async load(): Promise<void> {
    this.error.set(null);
    try {
      const list = await this.client.events();
      this.drafts = Object.fromEntries(
        list.map((ev) => [ev.key, eventDraftOf(ev)]),
      );
      this.events.set(list);
    } catch (err) {
      this.events.set(null);
      this.error.set(err);
    }
  }

  /** The windows are UTC: shown as `YYYY-MM-DD HH:mm UTC`. */
  protected utc(iso: string): string {
    return `${isoToUtcInput(iso).replace('T', ' ')} UTC`;
  }

  protected fieldError(key: string, field: string): string | null {
    const k = this.fieldErrors()[key]?.[field];
    return k ? this.i18n.t(k) : null;
  }

  protected async save(e: Event, ev: AdminPetEvent): Promise<void> {
    e.preventDefault();
    const d = this.drafts[ev.key];
    const errs = validateEventDraft(d);
    this.fieldErrors.update((all) => ({ ...all, [ev.key]: errs }));
    if (Object.keys(errs).length) return;
    this.saving.set(ev.key);
    try {
      const saved = await this.client.updateEvent(ev.key, {
        startsAt: utcInputToIso(d.startsAt) ?? undefined,
        endsAt: utcInputToIso(d.endsAt) ?? undefined,
        goalLessons: Number(d.goalLessons),
        isActive: d.isActive,
      });
      this.drafts[saved.key] = eventDraftOf(saved);
      this.events.update((list) =>
        (list ?? []).map((x) => (x.key === saved.key ? saved : x)),
      );
      this.toast.success(
        this.i18n.t('admin.pets.events.saved', {
          name: saved.names[this.locale()],
        }),
      );
    } catch (err) {
      this.errors.toast(err, 'admin.errors.saveFailed');
    } finally {
      this.saving.set(null);
    }
  }
}
