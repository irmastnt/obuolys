import { describe, it, expect } from "vitest";
import { formatEuro } from "@/lib/format";

// lt-LT Intl skaitmenų grupes skiria nepertraukiamuoju tarpu (U+00A0), ne paprastu.
const NBSP = " ";

describe("formatEuro", () => {
  it("rašo € po sumos ir grupuoja tūkstančius kaip lt-LT (2400 → 2 400 €)", () => {
    expect(formatEuro(2400)).toBe(`2${NBSP}400${NBSP}€`);
  });

  it("naudoja būtent nepertraukiamąjį tarpą, kad suma nelūžtų į dvi eilutes", () => {
    expect(formatEuro(2400)).not.toContain(" ");
    expect(formatEuro(2400)).not.toContain(" ");
  });

  it("nulį rodo be dešimtųjų", () => {
    expect(formatEuro(0)).toBe(`0${NBSP}€`);
  });

  it("sveikas sumas rodo be dešimtųjų", () => {
    expect(formatEuro(999)).toBe(`999${NBSP}€`);
  });

  it("trupmenines sumas rodo su dviem skaitmenimis po kablelio", () => {
    expect(formatEuro(1234567.89)).toBe(`1${NBSP}234${NBSP}567,89${NBSP}€`);
    expect(formatEuro(2400.5)).toBe(`2${NBSP}400,50${NBSP}€`);
  });
});
