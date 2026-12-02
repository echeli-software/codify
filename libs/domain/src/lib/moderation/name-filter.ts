/**
 * Name filter for public names (pet nicknames, display names). Pet names and
 * display names are shown to minors, so every write path runs `checkName`.
 *
 * - Allowed characters: letters, combining marks, decimal digits, space,
 *   `-`, `'` (and the typographic `’`), `.`. A run of 4+ digits is rejected
 *   (phone numbers, ages, years).
 * - Blocklist matching works on whole tokens after folding (lowercase, no
 *   diacritics, Cyrillic/Greek look-alikes → Latin, leetspeak, runs of 2+
 *   identical letters collapsed to one). Never substrings: "Cassandra" passes.
 *   The whole name with separators removed and runs of single letters
 *   ("s.h.i.t", "s h i t") are matched too.
 */
import blocklist from './blocklist.v1.json' with { type: 'json' };

export const NICKNAME_MAX_LENGTH = 20;
/** Today's `UpdateMeDto` limit (users.dto.ts); unchanged. */
export const DISPLAY_NAME_MAX_LENGTH = 80;
export const NAME_BLOCKLIST_VERSION: number = blocklist.version;

export type NameCheck =
  | { ok: true; value: string | null }
  | { ok: false; reason: 'too_long' | 'chars' | 'digits' | 'blocked' };

/** Letters that render blank: Hangul fillers. */
const INVISIBLE_LETTERS = /[ᅟᅠㅤﾠ]/gu;

/**
 * NFKC (fullwidth → ASCII), strips control and format characters (incl.
 * U+200B–U+200D and U+FEFF), collapses whitespace, trims.
 */
export function normalizeName(raw: string): string {
  return raw
    .normalize('NFKC')
    .replace(/\p{Cf}/gu, '')
    .replace(INVISIBLE_LETTERS, '')
    .replace(/\s+/gu, ' ')
    .replace(/\p{Cc}/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
}

/**
 * Cyrillic and Greek letters that look like Latin ones (F23). NFKC keeps
 * them apart, so `fооl` with Cyrillic `о` would pass without this table.
 * Applied before lowercasing, so capitals map by their shape (Greek `Η` → h);
 * a letter maps the same in both cases (`η` and `Η` → h).
 */
const CONFUSABLES: Readonly<Record<string, string>> = {
  // Cyrillic, lowercase
  а: 'a',
  в: 'b',
  е: 'e',
  і: 'i',
  ј: 'j',
  к: 'k',
  м: 'm',
  н: 'h',
  о: 'o',
  р: 'p',
  с: 'c',
  т: 't',
  у: 'y',
  х: 'x',
  ѕ: 's',
  ԁ: 'd',
  һ: 'h',
  ӏ: 'l',
  ԛ: 'q',
  ԝ: 'w',
  ү: 'y',
  ь: 'b',
  // Cyrillic, uppercase
  А: 'a',
  В: 'b',
  Е: 'e',
  І: 'i',
  Ј: 'j',
  К: 'k',
  М: 'm',
  Н: 'h',
  О: 'o',
  Р: 'p',
  С: 'c',
  Т: 't',
  У: 'y',
  Х: 'x',
  Ѕ: 's',
  Ԁ: 'd',
  Һ: 'h',
  Ӏ: 'l',
  Ԛ: 'q',
  Ԝ: 'w',
  Ү: 'y',
  // Greek, lowercase
  α: 'a',
  β: 'b',
  γ: 'y',
  ε: 'e',
  η: 'h', // same as capital Η (shape of the capital; consistent per letter)
  ι: 'i',
  κ: 'k',
  ν: 'v',
  ο: 'o',
  ρ: 'p',
  τ: 't',
  υ: 'u',
  χ: 'x',
  ω: 'w',
  ϲ: 'c',
  ϳ: 'j',
  // Greek, uppercase
  Α: 'a',
  Β: 'b',
  Ε: 'e',
  Ζ: 'z',
  Η: 'h',
  Ι: 'i',
  Κ: 'k',
  Μ: 'm',
  Ν: 'n',
  Ο: 'o',
  Ρ: 'p',
  Τ: 't',
  Υ: 'y',
  Χ: 'x',
  Ϲ: 'c',
  Ϳ: 'j',
  // Latin look-alikes outside ASCII
  ı: 'i',
  ɑ: 'a',
  ɡ: 'g',
};

const LEET: Readonly<Record<string, string>> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
};

/**
 * The matching form of a name: normalised, diacritics stripped, look-alikes
 * mapped to Latin, lowercased, leetspeak undone, and every run of 2+
 * identical letters collapsed to one (F22). The blocklist is stored in this
 * form, so `foldName(term) === term` for each term.
 */
export function foldName(raw: string): string {
  const stripped = normalizeName(raw).normalize('NFD').replace(/\p{M}/gu, '');
  let out = '';
  for (const ch of stripped) out += CONFUSABLES[ch] ?? ch;
  out = out.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  out = out.replace(/[013457@$]/g, (c) => LEET[c] ?? c);
  return collapseRuns(out);
}

/** Every run of 2+ identical letters → one (a loop: no regex backreference). */
function collapseRuns(s: string): string {
  let out = '';
  let prev = '';
  for (const ch of s) {
    if (ch === prev && /\p{L}/u.test(ch)) continue;
    out += ch;
    prev = ch;
  }
  return out;
}

const BLOCKED: ReadonlySet<string> = new Set(
  Object.values(blocklist.terms).flat(),
);

/**
 * What is matched against the list (all collapsed):
 * - each token (split on non-letters);
 * - the whole name without separators (`f.u.c.k`, `fu ck`);
 * - each space-separated word with its non-letters removed (`sh.it`,
 *   `fu-ck`, `sh2it` inside a longer name);
 * - runs of 2+ single-letter tokens (`my s.h.i.t dog`);
 * - adjacent pairs of short tokens, 3 letters or fewer (`fu ck off`).
 */
function candidates(folded: string): string[] {
  const tokens = folded.split(/[^\p{L}]+/u).filter(Boolean);
  const out = [...tokens, tokens.join('')];
  for (const word of folded.split(' '))
    out.push(word.replace(/[^\p{L}]+/gu, ''));
  let run: string[] = [];
  for (const t of [...tokens, '']) {
    if ([...t].length === 1) {
      run.push(t);
      continue;
    }
    if (run.length > 1) out.push(run.join(''));
    run = [];
  }
  const short = (t: string) => [...t].length <= 3;
  for (let i = 0; i + 1 < tokens.length; i++)
    if (short(tokens[i]) && short(tokens[i + 1]))
      out.push(tokens[i] + tokens[i + 1]);
  return out.filter(Boolean).map(collapseRuns);
}

const ALLOWED = /^[\p{L}\p{M}\p{Nd} \-'’.]+$/u;
/** Variation selectors and enclosing marks turn digits into emoji (keycaps). */
const EMOJI_MARKS = /[︀-️\p{Me}]/u;

/**
 * Checks a public name. Blank (after normalisation) is `{ ok: true, value:
 * null }`; callers that need a name treat null as not allowed. The value is
 * the normalised name: nothing is trimmed silently beyond whitespace.
 */
export function checkName(
  raw: string | null | undefined,
  opts: { maxLength: number },
): NameCheck {
  const value = normalizeName(raw ?? '');
  if (!value) return { ok: true, value: null };
  if ([...value].length > opts.maxLength)
    return { ok: false, reason: 'too_long' };
  if (candidates(foldName(value)).some((c) => BLOCKED.has(c)))
    return { ok: false, reason: 'blocked' };
  if (
    !ALLOWED.test(value) ||
    EMOJI_MARKS.test(value) ||
    !/[\p{L}\p{Nd}]/u.test(value)
  )
    return { ok: false, reason: 'chars' };
  if (/\p{Nd}{4,}/u.test(value)) return { ok: false, reason: 'digits' };
  return { ok: true, value };
}
