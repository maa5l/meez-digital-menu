import { describe, expect, it } from "vitest";
import {
  HEADER_ALLERGEN_IDS,
  resolveHeaderAllergenIds,
  sanitizeHeaderAllergenIds,
} from "@/constants/allergens";
import { migrateMenuSettings, resolveMenuScreenBackground } from "@/lib/menu-palette";
import {
  boardCalorieMetrics,
  boardCalorieRowHeightPx,
  getBoardHeaderMetrics,
  getEffectiveHeaderHeight,
} from "@/lib/menu-header";
import { getMenuLayoutMetrics } from "@/lib/menu-layout-metrics";
import { defaultMenuSettings } from "@/lib/mockData";
import { menuSettingsSchema } from "@/validations/menu-settings.schema";

const WIDTHS = [768, 1024, 1366, 1500] as const;

function stackedColumnPx(viewportWidth: number): number {
  const box = boardCalorieMetrics(viewportWidth);
  return box.card * 3 + box.gap * 2;
}

describe("header allergens", () => {
  it("treats blank, null, and undefined as show every allergen", () => {
    for (const value of [undefined, null, "", "   "] as const) {
      expect(resolveHeaderAllergenIds(value)).toEqual([...HEADER_ALLERGEN_IDS]);
    }
  });

  it("hides the strip only for an explicit empty array", () => {
    expect(resolveHeaderAllergenIds([])).toEqual([]);
  });

  it("does not turn a blank string into [] on sanitize or migrate", () => {
    expect(sanitizeHeaderAllergenIds("")).toBeUndefined();
    expect(sanitizeHeaderAllergenIds("   ")).toBeUndefined();
    expect(sanitizeHeaderAllergenIds(null)).toBeUndefined();
    expect(sanitizeHeaderAllergenIds(undefined)).toBeUndefined();
    expect(sanitizeHeaderAllergenIds([])).toEqual([]);

    const migrated = migrateMenuSettings({
      ...defaultMenuSettings,
      headerAllergens: "" as unknown as string[],
      cropsHeader: { headerAllergens: "" as unknown as string[] },
    });
    expect(migrated.headerAllergens).toBeUndefined();
    expect(migrated.cropsHeader?.headerAllergens).toBeUndefined();
  });

  it("keeps a blank headerAllergens value unset in the settings schema", () => {
    const parsed = menuSettingsSchema.safeParse({
      ...defaultMenuSettings,
      headerAllergens: "",
      cropsHeader: { headerAllergens: "" },
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.headerAllergens).toBeUndefined();
    expect(parsed.data.cropsHeader?.headerAllergens).toBeUndefined();
  });
});

describe("menu screen background", () => {
  it("uses the header color when the page color is still the default light background", () => {
    expect(resolveMenuScreenBackground("#F1EFEC", "#E07A2F")).toBe("#E07A2F");
    expect(resolveMenuScreenBackground("#ffffff", "#C45C26")).toBe("#C45C26");
    expect(resolveMenuScreenBackground("#fff", "#C45C26")).toBe("#C45C26");
  });

  it("keeps a custom page color and a dark crops page", () => {
    expect(resolveMenuScreenBackground("#1A1512", "#E07A2F")).toBe("#1A1512");
    expect(resolveMenuScreenBackground("#3068A8", "#E07A2F")).toBe("#3068A8");
    expect(resolveMenuScreenBackground("#F1EFEC")).toBe("#F1EFEC");
  });
});

describe("board header height", () => {
  it.each(WIDTHS)("calorie row covers three stacked cards and gaps at %ipx", (width) => {
    const stack = stackedColumnPx(width);
    expect(boardCalorieRowHeightPx(width)).toBeGreaterThanOrEqual(stack);

    const board = getBoardHeaderMetrics(width);
    const height = getEffectiveHeaderHeight(getMenuLayoutMetrics(width), {});
    expect(height).toBeGreaterThanOrEqual(
      Math.ceil(board.paddingTop + stack + 12 + 54 + board.paddingBottom),
    );
  });
});
