import type { CSSProperties } from "react";
import type { MenuSettings } from "@/types/domain";
import { sanitizeHeaderAllergenIds } from "@/constants/allergens";

/** ألوان منيو واحد (خلفية، نص، مميّز، بطاقات) */
export type MenuPalette = {
  bgColor: string;
  textColor: string;
  accentColor: string;
  cardColor?: string;
  bgImage?: string;
};

function normalizeBgImage(bgImage?: string): string | undefined {
  const trimmed = bgImage?.trim();
  return trimmed ? trimmed : undefined;
}

function cleanPalette(palette: MenuPalette): MenuPalette {
  return {
    ...palette,
    bgImage: normalizeBgImage(palette.bgImage),
  };
}

export const defaultProductsPalette: MenuPalette = {
  bgColor: "#F1EFEC",
  textColor: "#030303",
  accentColor: "#3068A8",
  cardColor: "#ededed",
};

export const defaultCropsPalette: MenuPalette = {
  bgColor: "#1A1512",
  textColor: "#F4EDE4",
  accentColor: "#B8956B",
  cardColor: "#2C241C",
};

function legacyPalette(settings: MenuSettings): MenuPalette {
  return {
    bgColor: settings.bgColor ?? defaultProductsPalette.bgColor,
    textColor: settings.textColor ?? defaultProductsPalette.textColor,
    accentColor: settings.accentColor ?? defaultProductsPalette.accentColor,
    cardColor: settings.cardColor ?? defaultProductsPalette.cardColor,
    bgImage: settings.bgImage,
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/** يطبّق ترحيل الألوان القديمة إلى حزمتين منفصلتين */
export function migrateMenuSettings(settings: MenuSettings): MenuSettings {
  const safeSettings = isPlainObject(settings) ? settings : ({} as MenuSettings);
  const legacy = legacyPalette(safeSettings);
  const hadLegacyOnly =
    !safeSettings.productsColors &&
    !safeSettings.cropsColors &&
    Boolean(safeSettings.bgColor || safeSettings.textColor || safeSettings.accentColor);

  const cropsHeaderRaw = isPlainObject(safeSettings.cropsHeader)
    ? safeSettings.cropsHeader
    : undefined;
  const cropsHeader = cropsHeaderRaw
    ? {
        ...cropsHeaderRaw,
        headerAllergens: sanitizeHeaderAllergenIds(
          cropsHeaderRaw.headerAllergens as string[] | null | undefined,
        ),
      }
    : undefined;

  const productsColors = isPlainObject(safeSettings.productsColors)
    ? safeSettings.productsColors
    : {};
  const cropsColors = isPlainObject(safeSettings.cropsColors)
    ? safeSettings.cropsColors
    : {};

  return {
    ...safeSettings,
    productTemplate:
      safeSettings.productTemplate === "detail"
        ? "detail"
        : safeSettings.productTemplate === "featured"
          ? "featured"
          : String(safeSettings.productTemplate ?? "") === "split"
            ? "detail"
            : "featured",
    cropsTemplate:
      safeSettings.cropsTemplate === "pureshelf" ? "pureshelf" : "molo",
    headerAllergens: sanitizeHeaderAllergenIds(safeSettings.headerAllergens),
    cropsHeader,
    productsColors: {
      ...defaultProductsPalette,
      ...(hadLegacyOnly ? legacy : {}),
      ...productsColors,
    },
    cropsColors: {
      ...defaultCropsPalette,
      ...cropsColors,
    },
  };
}

export function getProductsPalette(settings: MenuSettings): MenuPalette {
  return cleanPalette(migrateMenuSettings(settings).productsColors!);
}

export function getCropsPalette(settings: MenuSettings): MenuPalette {
  return cleanPalette(migrateMenuSettings(settings).cropsColors!);
}

/** خلفيات الشاشة اللي تشبه الأبيض. الهيدر الملون فوقها يبان كأنه نصف اللون بس. */
const NEUTRAL_SCREEN_BG = new Set([
  "#f1efec",
  "#ffffff",
  "#fff",
  "#f6f2ea",
  "#fafafa",
  "#f5f5f5",
  "#ededed",
]);

export function resolveMenuScreenBackground(pageBg: string, headerBg?: string): string {
  const page = pageBg.trim();
  const header = headerBg?.trim() ?? "";
  if (header && NEUTRAL_SCREEN_BG.has(page.toLowerCase())) return header;
  return page;
}

/** خلفية الشاشة: لون المنيو، أو لون الهيدر إذا لون الشاشة لسا الافتراضي الفاتح. */
export function getMenuScreenPalette(
  settings: MenuSettings,
  type: "products" | "crops",
): MenuPalette {
  const palette = type === "crops" ? getCropsPalette(settings) : getProductsPalette(settings);
  const headerBg =
    type === "crops" ? settings.cropsHeader?.headerBgColor : settings.headerBgColor;
  return {
    ...palette,
    bgColor: resolveMenuScreenBackground(palette.bgColor, headerBg),
  };
}

export function palettePageStyle(palette: MenuPalette): CSSProperties {
  const cleaned = cleanPalette(palette);
  const card = cleaned.cardColor?.trim() || cleaned.bgColor;
  const themeVars: CSSProperties = {
    ["--menu-bg" as string]: cleaned.bgColor,
    ["--menu-ink" as string]: cleaned.textColor,
    ["--menu-accent" as string]: cleaned.accentColor,
    ["--menu-card" as string]: card,
  };
  return cleaned.bgImage
    ? {
        ...themeVars,
        backgroundImage: `linear-gradient(${cleaned.bgColor}cc, ${cleaned.bgColor}ee), url(${cleaned.bgImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        color: cleaned.textColor,
      }
    : { ...themeVars, background: cleaned.bgColor, color: cleaned.textColor };
}
