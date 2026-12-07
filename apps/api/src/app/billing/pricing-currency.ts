/**
 * A user's pricing currency (docs/09 §3, docs/15 Phase 16). USD is the
 * international currency and every plan has USD prices. A plan may also
 * carry prices in a regional currency, offered only to users in that
 * country: today Brazil → BRL. Unknown countries get USD.
 */
export const INTERNATIONAL_CURRENCY = 'USD';

/** ISO 3166-1 alpha-2 country → its regional currency. */
const REGIONAL_CURRENCY: Readonly<Record<string, string>> = { BR: 'BRL' };

/** Currencies with Brazilian card installments, PIX and Boleto. */
export function hasBrazilianMethods(currency: string): boolean {
  return currency.toUpperCase() === 'BRL';
}

/**
 * The one currency `country` is priced in for a plan whose active prices
 * are in `available`: the regional currency when the plan has it, else USD.
 */
export function pricingCurrency(
  country: string | null | undefined,
  available: readonly string[],
): string {
  const regional = country
    ? REGIONAL_CURRENCY[country.trim().toUpperCase()]
    : undefined;
  return regional && available.some((c) => c.toUpperCase() === regional)
    ? regional
    : INTERNATIONAL_CURRENCY;
}

/** The prices of one plan a user in `country` may see and buy. */
export function pricesForCountry<T extends { currency: string }>(
  prices: readonly T[],
  country: string | null | undefined,
): T[] {
  const currency = pricingCurrency(
    country,
    prices.map((p) => p.currency),
  );
  return prices.filter((p) => p.currency.toUpperCase() === currency);
}

/**
 * Do these prices leave people outside the regional markets with nothing
 * to buy? True when some price is active and none of them is in the
 * international currency (docs/15 Phase 16: every plan has USD prices).
 */
export function lacksInternationalPrice(
  prices: readonly { currency: string; isActive?: boolean }[],
): boolean {
  const active = prices.filter((p) => p.isActive !== false);
  return (
    active.length > 0 &&
    !active.some((p) => p.currency.toUpperCase() === INTERNATIONAL_CURRENCY)
  );
}
