import { describe, it, expect } from "vitest";
import { escapeLike, ilikeAnyFilter, searchQuery } from "@/lib/search";

describe("escapeLike", () => {
  it("leaves ordinary text unchanged, including Lithuanian letters", () => {
    expect(escapeLike("Ąžuolas Žemaitis")).toBe("Ąžuolas Žemaitis");
  });

  it("escapes % and _ so they match literally", () => {
    expect(escapeLike("100%")).toBe("100\\%");
    expect(escapeLike("a_b")).toBe("a\\_b");
  });

  it("escapes the backslash itself first (no double escaping)", () => {
    expect(escapeLike("a\\b")).toBe("a\\\\b");
    expect(escapeLike("\\%")).toBe("\\\\\\%");
  });

  it("escapes every occurrence", () => {
    expect(escapeLike("%%__")).toBe("\\%\\%\\_\\_");
  });

  it("returns an empty string for empty input", () => {
    expect(escapeLike("")).toBe("");
  });
});

describe("ilikeAnyFilter", () => {
  const columns = ["first_name", "last_name", "email"];

  it("builds one quoted ilike condition per column", () => {
    expect(ilikeAnyFilter(columns, "jon")).toBe(
      'first_name.ilike."%jon%",last_name.ilike."%jon%",email.ilike."%jon%"',
    );
  });

  it("keeps commas, parentheses and dots inside the quoted value", () => {
    // Unquoted, "a,b)" would close the or=(...) group early and add a new condition.
    expect(ilikeAnyFilter(["email"], "a,b)")).toBe('email.ilike."%a,b)%"');
    expect(ilikeAnyFilter(["email"], "x.eq.1")).toBe('email.ilike."%x.eq.1%"');
  });

  it('escapes double quotes so "x" cannot end the quoted value', () => {
    expect(ilikeAnyFilter(["email"], '"x"')).toBe('email.ilike."%\\"x\\"%"');
  });

  it("escapes LIKE wildcards first, then backslashes for the quoted value", () => {
    // escapeLike: 100% -> 100\%; quoting doubles the backslash: 100\\%.
    expect(ilikeAnyFilter(["email"], "100%")).toBe('email.ilike."%100\\\\%%"');
  });

  it("produces exactly one condition per column whatever the input", () => {
    const filter = ilikeAnyFilter(columns, 'a,b),email.eq."x"');
    // Split only on commas outside quotes: same parser rule PostgREST uses.
    const parts = filter.match(/(?:[^,"]|"(?:\\.|[^"\\])*")+/g);
    expect(parts).toHaveLength(3);
  });
});

describe("searchQuery", () => {
  it("returns the trimmed query", () => {
    expect(searchQuery("  Jonas ")).toBe("Jonas");
  });

  it("returns an empty string when the parameter is missing or repeated", () => {
    expect(searchQuery(undefined)).toBe("");
    expect(searchQuery(["a", "b"])).toBe("");
  });
});
