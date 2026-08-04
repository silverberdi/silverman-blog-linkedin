/// <reference types="vitest/globals" />
import "@testing-library/jest-dom/vitest";

/**
 * Pin "today" to the July 2026 fixture window used across console Vitest suites.
 * Survives per-test `vi.restoreAllMocks()` so July schedule chips stay on the
 * default month/week cursors (Aug 2026 wall-clock would otherwise empty them).
 */
const FIXTURE_NOW_MS = Date.parse("2026-07-20T15:00:00Z");
const RealDate = Date;

class FixtureDate extends RealDate {
  constructor(...args: ConstructorParameters<typeof Date>) {
    if (args.length === 0) {
      super(FIXTURE_NOW_MS);
    } else {
      super(...args);
    }
  }

  static now(): number {
    return FIXTURE_NOW_MS;
  }
}

// Preserve static methods / parse behavior from the real Date.
Object.setPrototypeOf(FixtureDate, RealDate);
Object.getOwnPropertyNames(RealDate).forEach((name) => {
  if (name === "now" || name === "prototype" || name === "length" || name === "name") {
    return;
  }
  const desc = Object.getOwnPropertyDescriptor(RealDate, name);
  if (desc) {
    Object.defineProperty(FixtureDate, name, desc);
  }
});

globalThis.Date = FixtureDate as DateConstructor;
