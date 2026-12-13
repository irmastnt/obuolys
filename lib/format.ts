// Lithuanian convention (decided by the user 2026-12-13): "2 400 €", "150,50 €" — the € sign
// after the amount. Thousands and the € sign are split by a no-break space (U+00A0), so an
// amount never breaks across lines. Whole amounts have no decimals, others always two.
const whole = new Intl.NumberFormat("lt-LT", { maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("lt-LT", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatEuro(amount: number): string {
  const formatter = Number.isInteger(amount) ? whole : cents;
  return `${formatter.format(amount)}\u00a0€`;
}
