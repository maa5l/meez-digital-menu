import { describe, expect, it } from "vitest";
import { resolveLogoSide } from "@/lib/logo-side";

describe("resolveLogoSide", () => {
  it("defaults to logo on the left in Arabic and mirrors in English", () => {
    expect(resolveLogoSide(undefined, "ar")).toBe("left");
    expect(resolveLogoSide(undefined, "en")).toBe("right");
  });

  it("mirrors an explicit Arabic setting in English", () => {
    expect(resolveLogoSide("left", "ar")).toBe("left");
    expect(resolveLogoSide("left", "en")).toBe("right");
    expect(resolveLogoSide("right", "ar")).toBe("right");
    expect(resolveLogoSide("right", "en")).toBe("left");
  });
});
