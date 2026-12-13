// "€2 400" kaip dizaine: € prieš sumą (lt-LT standartas būtų "2 400,00 €"),
// o skaičius formatuojamas lt-LT — tūkstančius skiria nepertraukiamasis tarpas (U+00A0).
const whole = new Intl.NumberFormat("lt-LT", { maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("lt-LT", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatEuro(amount: number): string {
  const formatter = Number.isInteger(amount) ? whole : cents;
  return `€${formatter.format(amount)}`;
}
