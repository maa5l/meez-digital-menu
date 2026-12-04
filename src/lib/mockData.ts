export type {
  Category,
  Product,
  CropInfo,
  Device,
  MenuSettings,
  ProductTemplate,
  CropsTemplate,
  Crop,
} from "@/types/domain";

import type { MenuHeaderCustomization, MenuSettings, ProductTemplate, MenuPalette } from "@/types/domain";
import {
  defaultCropsPalette,
  defaultProductsPalette,
  migrateMenuSettings,
} from "@/lib/menu-palette";
import { sanitizeHeaderAllergenIds } from "@/constants/allergens";
import { STORAGE_KEYS } from "@/constants/storage";
import { getLocalJson, setLocalJson, getLocalString } from "@/security/storage";
import { menuSettingsSchema } from "@/validations/menu-settings.schema";
import { sanitizeHexColor, sanitizeImageUrl } from "@/security/sanitize";
import { logger } from "@/lib/logger";

/** إعدادات المنيو الافتراضية — بدون بيانات تجريبية */
export const defaultMenuSettings: MenuSettings = migrateMenuSettings({
  productTemplate: "featured",
  cropsTemplate: "molo",
  productsOrderMode: "manual",
  cropsOrderMode: "manual",
  productsColors: { ...defaultProductsPalette },
  cropsColors: { ...defaultCropsPalette },
  showBurnBar: true,
  showLanguageToggle: true,
  cropsHeader: { showLanguageToggle: true },
  burnBarText: "تفاصيل حرق السعرات",
  burnBarTextEn: "Calorie burn details",
});

const normalizeProductTemplate = (value: unknown): ProductTemplate => {
  if (value === "detail" || value === "split") return "detail";
  return "featured";
};

function migrateLegacySettings(): MenuSettings | null {
  const legacy = getLocalString(STORAGE_KEYS.LEGACY_MENU_SETTINGS);
  if (legacy) {
    try {
      const parsed = JSON.parse(legacy) as Partial<MenuSettings>;
      return {
        ...defaultMenuSettings,
        ...parsed,
        productTemplate: normalizeProductTemplate(parsed?.productTemplate),
      };
    } catch {
      return null;
    }
  }
  const oldTpl = getLocalString(STORAGE_KEYS.LEGACY_TEMPLATE);
  if (oldTpl) {
    return {
      ...defaultMenuSettings,
      productTemplate: normalizeProductTemplate(oldTpl),
    };
  }
  return null;
}

function sanitizeHeaderCustomization(
  header: MenuHeaderCustomization | undefined,
): MenuHeaderCustomization | undefined {
  if (!header) return undefined;
  return {
    featuredTitle: header.featuredTitle?.slice(0, 120),
    featuredSubtitle: header.featuredSubtitle?.slice(0, 200),
    featuredImage: sanitizeImageUrl(header.featuredImage),
    headerBgColor:
      header.headerBgColor === ""
        ? ""
        : header.headerBgColor
          ? (sanitizeHexColor(header.headerBgColor) ?? undefined)
          : undefined,
    headerTextColor:
      header.headerTextColor === ""
        ? ""
        : header.headerTextColor
          ? (sanitizeHexColor(header.headerTextColor) ?? undefined)
          : undefined,
    logoImage: sanitizeImageUrl(header.logoImage),
    logoSide: header.logoSide === "left" || header.logoSide === "right" ? header.logoSide : undefined,
    headerImage: sanitizeImageUrl(header.headerImage),
    calorieTextColor:
      header.calorieTextColor === ""
        ? ""
        : header.calorieTextColor
          ? (sanitizeHexColor(header.calorieTextColor) ?? undefined)
          : undefined,
    headerAllergens: sanitizeHeaderAllergenIds(header.headerAllergens),
    headerAllergenColor:
      header.headerAllergenColor === ""
        ? ""
        : header.headerAllergenColor
          ? (sanitizeHexColor(header.headerAllergenColor) ?? undefined)
          : undefined,
    showLanguageToggle: header.showLanguageToggle ?? true,
    autoHideHeaderOnScroll: header.autoHideHeaderOnScroll,
    hideHeader: header.hideHeader,
  };
}

function sanitizePalette(palette: MenuPalette, fallback: MenuPalette): MenuPalette {
  return {
    bgColor: sanitizeHexColor(palette.bgColor) ?? fallback.bgColor,
    textColor: sanitizeHexColor(palette.textColor) ?? fallback.textColor,
    accentColor: sanitizeHexColor(palette.accentColor) ?? fallback.accentColor,
    cardColor: palette.cardColor
      ? (sanitizeHexColor(palette.cardColor) ?? fallback.cardColor)
      : fallback.cardColor,
    bgImage: sanitizeImageUrl(palette.bgImage),
  };
}

function sanitizeSettings(input: MenuSettings): MenuSettings {
  const migrated = migrateMenuSettings(input);
  return migrateMenuSettings({
    ...migrated,
    productsColors: sanitizePalette(
      migrated.productsColors ?? defaultProductsPalette,
      defaultProductsPalette,
    ),
    cropsColors: sanitizePalette(migrated.cropsColors ?? defaultCropsPalette, defaultCropsPalette),
    cropsHeader: sanitizeHeaderCustomization(input.cropsHeader),
    headerBgColor:
      input.headerBgColor === ""
        ? ""
        : input.headerBgColor
          ? (sanitizeHexColor(input.headerBgColor) ?? undefined)
          : undefined,
    headerTextColor:
      input.headerTextColor === ""
        ? ""
        : input.headerTextColor
          ? (sanitizeHexColor(input.headerTextColor) ?? undefined)
          : undefined,
    calorieTextColor:
      input.calorieTextColor === ""
        ? ""
        : input.calorieTextColor
          ? (sanitizeHexColor(input.calorieTextColor) ?? undefined)
          : undefined,
    headerAllergens: sanitizeHeaderAllergenIds(input.headerAllergens),
    headerAllergenColor:
      input.headerAllergenColor === ""
        ? ""
        : input.headerAllergenColor
          ? (sanitizeHexColor(input.headerAllergenColor) ?? undefined)
          : undefined,
    featuredImage: sanitizeImageUrl(input.featuredImage),
    logoImage: sanitizeImageUrl(input.logoImage),
    logoSide: input.logoSide === "left" || input.logoSide === "right" ? input.logoSide : undefined,
    headerImage: sanitizeImageUrl(input.headerImage),
    featuredTitle: input.featuredTitle?.slice(0, 120),
    featuredSubtitle: input.featuredSubtitle?.slice(0, 200),
    burnBarText: input.burnBarText?.slice(0, 80),
    burnBarTextEn: input.burnBarTextEn?.slice(0, 80),
    showLanguageToggle: input.showLanguageToggle ?? true,
  });
}

/** @deprecated يُستخدم للترحيل فقط — الإعدادات الحالية في venue-store */
const loadMenuSettings = (): MenuSettings => {
  if (typeof window === "undefined") return defaultMenuSettings;

  let raw = getLocalJson<MenuSettings | null>(STORAGE_KEYS.MENU_SETTINGS, null);
  if (!raw) {
    raw = migrateLegacySettings();
    if (raw) saveMenuSettings(raw);
  }
  if (!raw) return defaultMenuSettings;

  const merged = {
    ...defaultMenuSettings,
    ...raw,
    productTemplate: normalizeProductTemplate(raw.productTemplate),
  };

  const parsed = menuSettingsSchema.safeParse(merged);
  if (!parsed.success) {
    logger.warn("menu_settings.validation_failed", { issues: parsed.error.issues.length });
    return sanitizeSettings(merged);
  }
  return sanitizeSettings(parsed.data);
};

/** @deprecated — استخدم venue-store */
const saveMenuSettings = (s: MenuSettings) => {
  const safe = sanitizeSettings(s);
  setLocalJson(STORAGE_KEYS.MENU_SETTINGS, safe);
};
