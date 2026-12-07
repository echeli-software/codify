import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@codify/i18n';
import { PublicLayoutComponent } from '../components/public-layout.component.js';
import { usePageMeta } from './shared/seo.js';

export type LegalDoc = 'privacy' | 'terms';
export type LegalRegion = 'br' | 'eu' | 'us';

/** Regional sections after the base text (`student.legal.<doc>.regions`). */
export const LEGAL_REGIONS: readonly LegalRegion[] = ['br', 'eu', 'us'];

const BR_ZONES = new Set(
  'Araguaina Bahia Belem Boa_Vista Campo_Grande Cuiaba Eirunepe Fortaleza Maceio Manaus Noronha Porto_Velho Recife Rio_Branco Santarem Sao_Paulo'
    .split(' ')
    .map((z) => `America/${z}`),
);
const US_ZONES =
  /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Sitka|Nome|Yakutat|Metlakatla|Adak|Menominee|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+)|Pacific\/Honolulu)$/;
/** European zones outside the EEA, the United Kingdom and Switzerland. */
const NON_EEA_EUROPE =
  /^Europe\/(Moscow|Kaliningrad|Samara|Volgograd|Saratov|Ulyanovsk|Astrakhan|Kirov|Minsk|Istanbul|Kyiv|Kiev|Simferopol|Chisinau|Belgrade|Sarajevo|Skopje|Podgorica|Tirane)$/;

/**
 * The regional section to show open, guessed from the device time zone:
 * the public pages know nothing else about a visitor. It only decides
 * which section starts expanded; all of them stay readable.
 */
export function legalRegion(
  timeZone: string | null | undefined,
): LegalRegion | null {
  if (!timeZone) return null;
  if (BR_ZONES.has(timeZone)) return 'br';
  if (US_ZONES.test(timeZone)) return 'us';
  if (
    (timeZone.startsWith('Europe/') && !NON_EEA_EUROPE.test(timeZone)) ||
    timeZone === 'Atlantic/Reykjavik' ||
    timeZone === 'Atlantic/Madeira' ||
    timeZone === 'Atlantic/Azores' ||
    timeZone === 'Atlantic/Canary'
  )
    return 'eu';
  return null;
}

/**
 * Sections per document; the text lives in `student.legal.<doc>.sections.N`
 * (both locales). Keep these counts in sync with the string files —
 * `legal.page.spec.ts` checks every section has a title and a body.
 * The base text is international; what one region's law adds lives in the
 * regional sections (docs/14 §Privacy, docs/15 Phase 16).
 */
export const LEGAL_SECTION_COUNT: Record<LegalDoc, number> = {
  privacy: 12,
  terms: 14,
};

/**
 * Public `/privacy` and `/terms` (docs/14 §Privacy: "Privacy Policy + Terms
 * linked from sign-up and Settings"). The text is a DRAFT pending legal
 * review — the page says so until `student.legal.draftNotice` is removed.
 * Bracketed `[…]` values are facts only the company/legal can supply.
 */
@Component({
  selector: 'cdf-legal-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslatePipe, PublicLayoutComponent],
  template: `
    <cdf-public-layout>
      <article class="lg" [attr.data-doc]="doc">
        <header class="lg__head">
          <h1>{{ 'student.legal.' + doc + '.title' | translate }}</h1>
          <p class="lg__updated">
            {{ 'student.legal.updated' | translate }}
          </p>
          <p class="lg__draft" role="note" data-testid="legal-draft-notice">
            {{ 'student.legal.draftNotice' | translate }}
          </p>
          <p>{{ 'student.legal.' + doc + '.intro' | translate }}</p>
        </header>

        <nav
          class="lg__toc"
          [attr.aria-label]="'student.legal.contents' | translate"
        >
          <ol>
            @for (i of sections; track i) {
              <li>
                <a [href]="'#' + doc + '-' + i">{{
                  'student.legal.' + doc + '.sections.' + i + '.title'
                    | translate
                }}</a>
              </li>
            }
          </ol>
        </nav>

        @for (i of sections; track i) {
          <section [id]="doc + '-' + i" class="lg__section">
            <h2>
              {{ i + 1 }}.
              {{
                'student.legal.' + doc + '.sections.' + i + '.title' | translate
              }}
            </h2>
            <p>
              {{
                'student.legal.' + doc + '.sections.' + i + '.body' | translate
              }}
            </p>
          </section>
        }

        <section class="lg__regions" aria-labelledby="lg-regions">
          <h2 id="lg-regions">
            {{ 'student.legal.regionsTitle' | translate }}
          </h2>
          <p>{{ 'student.legal.regionsIntro' | translate }}</p>
          @for (r of regions; track r) {
            <details
              class="lg__region"
              [attr.data-region]="r"
              [open]="r === region"
            >
              <summary>
                {{
                  'student.legal.' + doc + '.regions.' + r + '.title'
                    | translate
                }}
              </summary>
              <p>
                {{
                  'student.legal.' + doc + '.regions.' + r + '.body' | translate
                }}
              </p>
            </details>
          }
        </section>

        <p class="lg__other">
          @if (doc === 'privacy') {
            <a routerLink="/terms">{{
              'student.legal.terms.title' | translate
            }}</a>
          } @else {
            <a routerLink="/privacy">{{
              'student.legal.privacy.title' | translate
            }}</a>
          }
        </p>
      </article>
    </cdf-public-layout>
  `,
  styles: [
    `
      .lg {
        max-width: 760px;
        margin: 0 auto;
        padding: 40px 16px 56px;
        color: #cbd5e1;
        line-height: 1.65;
      }
      .lg h1,
      .lg h2 {
        color: #f8fafc;
      }
      .lg h1 {
        font-size: clamp(28px, 5vw, 40px);
        margin: 0 0 8px;
      }
      .lg h2 {
        font-size: 19px;
        margin: 28px 0 8px;
        scroll-margin-top: 80px;
      }
      .lg__updated {
        margin: 0 0 16px;
        color: #94a3b8;
        font-size: 14px;
      }
      .lg__draft {
        margin: 0 0 20px;
        padding: 12px 14px;
        border: 1px solid #f59e0b;
        border-radius: 10px;
        background: rgba(245, 158, 11, 0.12);
        color: #fde68a;
        font-weight: 600;
      }
      .lg__toc {
        margin: 20px 0 8px;
        padding: 16px 20px;
        border: 1px solid #334155;
        border-radius: 12px;
        background: #1e293b;
      }
      .lg__toc ol {
        margin: 0;
        padding-left: 20px;
      }
      .lg a {
        color: #a5b4fc;
      }
      .lg a:focus-visible {
        outline: 2px solid #a5b4fc;
        outline-offset: 2px;
      }
      .lg__section p {
        margin: 0;
        overflow-wrap: anywhere;
      }
      .lg__regions {
        margin-top: 36px;
      }
      .lg__region {
        border: 1px solid #334155;
        border-radius: 12px;
        padding: 0 16px;
        margin-top: 12px;
      }
      .lg__region summary {
        cursor: pointer;
        padding: 14px 0;
        min-height: 44px;
        box-sizing: border-box;
        font-weight: 700;
        color: #f8fafc;
      }
      .lg__region summary:focus-visible {
        outline: 2px solid #a5b4fc;
        outline-offset: 2px;
      }
      .lg__region p {
        margin: 0 0 16px;
        overflow-wrap: anywhere;
      }
      .lg__other {
        margin-top: 36px;
      }
    `,
  ],
})
export class LegalPage {
  protected readonly doc: LegalDoc =
    inject(ActivatedRoute).snapshot.data['doc'] === 'terms'
      ? 'terms'
      : 'privacy';
  protected readonly sections = Array.from(
    { length: LEGAL_SECTION_COUNT[this.doc] },
    (_, i) => i,
  );

  protected readonly regions = LEGAL_REGIONS;
  /** The visitor's likely region: its section starts expanded. */
  protected readonly region = legalRegion(deviceTimeZone());

  constructor() {
    usePageMeta(
      `student.legal.${this.doc}.title`,
      `student.legal.${this.doc}.metaDescription`,
    );
  }
}

function deviceTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? null;
  } catch {
    return null;
  }
}
