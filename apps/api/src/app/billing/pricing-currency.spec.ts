import {
  hasBrazilianMethods,
  pricesForCountry,
  pricingCurrency,
} from './pricing-currency';

describe('pricingCurrency (docs/15 Phase 16)', () => {
  it('Brazil gets BRL when the plan has BRL prices, else USD', () => {
    expect(pricingCurrency('BR', ['USD', 'BRL'])).toBe('BRL');
    expect(pricingCurrency('br', ['USD', 'brl'])).toBe('BRL');
    expect(pricingCurrency('BR', ['USD'])).toBe('USD');
  });

  it('everyone else and unknown countries get USD', () => {
    expect(pricingCurrency('US', ['USD', 'BRL'])).toBe('USD');
    expect(pricingCurrency('PT', ['USD', 'BRL'])).toBe('USD');
    expect(pricingCurrency(null, ['USD', 'BRL'])).toBe('USD');
    expect(pricingCurrency(undefined, ['BRL'])).toBe('USD');
  });
});

describe('pricesForCountry', () => {
  const prices = [
    { id: 'u-m', currency: 'USD' },
    { id: 'u-a', currency: 'USD' },
    { id: 'b-m', currency: 'BRL' },
    { id: 'b-a', currency: 'BRL' },
  ];
  const ids = (country: string | null) =>
    pricesForCountry(prices, country).map((p) => p.id);

  it('returns only the caller’s currency', () => {
    expect(ids('BR')).toEqual(['b-m', 'b-a']);
    expect(ids('JP')).toEqual(['u-m', 'u-a']);
    expect(ids(null)).toEqual(['u-m', 'u-a']);
  });

  it('a BRL-only plan has nothing to sell outside Brazil', () => {
    expect(pricesForCountry([{ currency: 'BRL' }], 'US')).toEqual([]);
  });
});

describe('hasBrazilianMethods', () => {
  it('is true only for reais', () => {
    expect(hasBrazilianMethods('BRL')).toBe(true);
    expect(hasBrazilianMethods('brl')).toBe(true);
    expect(hasBrazilianMethods('USD')).toBe(false);
  });
});
