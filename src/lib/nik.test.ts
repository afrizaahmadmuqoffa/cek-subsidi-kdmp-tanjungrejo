import { describe, expect, it } from "vitest";
import { formatNik, isValidNik, limitNik, maskNik, stripNik } from "./nik";

describe("nik", () => {
  it("mengambil hanya 16 digit angka dari input paste", () => {
    expect(stripNik("3314-0112-0585-0001")).toBe("3314011205850001");
    expect(stripNik("abc 3314 0112 0585 0001 xyz")).toBe("3314011205850001");
    expect(limitNik("3314 0112 0585 0001 9999")).toBe("3314011205850001");
    expect(isValidNik("3314011205850001")).toBe(true);
    expect(isValidNik("331401120585000")).toBe(false);
    expect(isValidNik("331401120585000a")).toBe(false);
  });

  it("memformat NIK menjadi kelompok empat digit", () => {
    expect(formatNik("3314011205850001")).toBe("3314 0112 0585 0001");
    expect(formatNik("3314 0112")).toBe("3314 0112");
    expect(formatNik("")).toBe("");
  });

  it("menyamarkan NIK untuk metadata log", () => {
    expect(maskNik("3314011205850001")).toBe("331401******0001");
    expect(maskNik("123")).toBe("****");
  });
});
