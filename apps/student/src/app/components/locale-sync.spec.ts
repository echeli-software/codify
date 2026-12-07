import { NEW_ACCOUNT_MS, decideLocale } from './locale-sync';

describe('decideLocale (docs/11 §5, first meeting of account and device)', () => {
  const old = NEW_ACCOUNT_MS * 100;
  const base = {
    server: 'en-US',
    ui: 'pt-BR' as const,
    chosenOnDevice: false,
    accountAgeMs: old,
  };

  it('does nothing when the account and the screen agree', () => {
    expect(decideLocale({ ...base, ui: 'en-US' })).toBe('none');
  });

  it('a new account takes the language of the device it was made on', () => {
    expect(decideLocale({ ...base, accountAgeMs: 30_000 })).toBe('push');
  });

  it('a language picked on this device goes to the account', () => {
    expect(decideLocale({ ...base, chosenOnDevice: true })).toBe('push');
  });

  it('an existing account brings its language to a new device', () => {
    expect(decideLocale(base)).toBe('adopt');
    expect(decideLocale({ ...base, server: 'pt-BR', ui: 'en-US' })).toBe(
      'adopt',
    );
  });

  it('an account language the app does not have is replaced', () => {
    expect(decideLocale({ ...base, server: 'fr-FR' })).toBe('push');
  });
});
