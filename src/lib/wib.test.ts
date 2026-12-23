import { describe, expect, it } from "vitest";
import {
  diffDaysInclusive,
  formatWibDateLong,
  formatWibDateTime,
  getPeriodBounds,
  getWibParts,
  parseDateParam,
  parseWibDateEndExclusive,
  startOfWibDay,
  toWibDateString,
} from "./wib";
describe("wib", () => {
  it("menghitung awal hari WIB (UTC+7)", () => {
    const at = new Date("2026-12-22T03:00:00.000Z");
    expect(toWibDateString(at)).toBe("2026-12-22");
    expect(startOfWibDay(at).toISOString()).toBe("2026-12-21T17:00:00.000Z");
    expect(getWibParts(at)).toMatchObject({ year: 2026, month: 11, day: 22, hour: 10 });
  });

  it("menghitung periode harian, mingguan (Senin-Minggu), dan bulanan", () => {
    const tuesday = new Date("2026-12-22T03:00:00.000Z");
    const daily = getPeriodBounds("DAILY", tuesday);
    expect(daily.start.toISOString()).toBe("2026-12-21T17:00:00.000Z");
    expect(daily.end.toISOString()).toBe("2026-12-22T17:00:00.000Z");

    const weekly = getPeriodBounds("WEEKLY", tuesday);
    expect(weekly.start.toISOString()).toBe("2026-12-20T17:00:00.000Z");
    expect(weekly.end.toISOString()).toBe("2026-12-27T17:00:00.000Z");

    const sundayNight = new Date("2026-12-27T16:59:59.000Z");
    expect(getPeriodBounds("WEEKLY", sundayNight).start.toISOString()).toBe(
      "2026-12-20T17:00:00.000Z",
    );
    const mondayMidnight = new Date("2026-12-27T17:00:00.000Z");
    expect(getPeriodBounds("WEEKLY", mondayMidnight).start.toISOString()).toBe(
      "2026-12-27T17:00:00.000Z",
    );

    const december = getPeriodBounds("MONTHLY", tuesday);
    expect(december.start.toISOString()).toBe("2026-11-30T17:00:00.000Z");
    expect(december.end.toISOString()).toBe("2026-12-31T17:00:00.000Z");

    const newYear = getPeriodBounds("MONTHLY", new Date("2026-12-31T18:00:00.000Z"));
    expect(newYear.start.toISOString()).toBe("2026-12-31T17:00:00.000Z");
    expect(newYear.end.toISOString()).toBe("2027-01-31T17:00:00.000Z");
  });

  it("memformat tanggal WIB melintasi batas hari UTC", () => {
    const instant = new Date("2026-12-31T18:00:00.000Z");
    expect(formatWibDateLong(instant)).toBe("1 Januari 2027");
    expect(formatWibDateTime(new Date("2026-12-22T07:05:00.000Z"))).toContain("22 Des 2026");
    expect(formatWibDateTime(new Date("2026-12-22T07:05:00.000Z"))).toContain("WIB");
  });

  it("memvalidasi parameter tanggal dan batas 366 hari", () => {
    expect(parseDateParam("2026-02-31")).toBeNull();
    expect(parseDateParam("2026-12-22")?.toISOString()).toBe("2026-12-21T17:00:00.000Z");
    expect(parseWibDateEndExclusive("2026-12-22")?.toISOString()).toBe(
      "2026-12-22T17:00:00.000Z",
    );
    expect(diffDaysInclusive("2026-01-01", "2026-01-01")).toBe(1);
    expect(diffDaysInclusive("2026-01-01", "2026-12-31")).toBe(365);
    expect(diffDaysInclusive("2025-12-31", "2026-12-31")).toBe(366);
    expect(diffDaysInclusive("2025-12-31", "2027-01-01")).toBe(367);
  });
});

