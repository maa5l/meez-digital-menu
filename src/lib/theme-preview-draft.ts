import type { MenuSettings } from "@/lib/mockData";
import { defaultProductsPalette, defaultCropsPalette } from "@/lib/menu-palette";

export const THEME_PREVIEW_DRAFT_KEY = "meez:theme-preview-draft";
export const THEME_PREVIEW_DRAFT_EVENT = "meez:theme-preview-draft";
export const THEME_PREVIEW_VENUE_EVENT = "meez:theme-preview-venue";

export function setThemePreviewDraft(settings: Partial<MenuSettings>): void {
  try {
    localStorage.setItem(THEME_PREVIEW_DRAFT_KEY, JSON.stringify(settings));
    window.dispatchEvent(new Event(THEME_PREVIEW_DRAFT_EVENT));
  } catch {
    /* quota / private mode */
  }
}

export function getThemePreviewDraft(): Partial<MenuSettings> | null {
  try {
    const raw = localStorage.getItem(THEME_PREVIEW_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return parsed as Partial<MenuSettings>;
  } catch {
    return null;
  }
}

export function clearThemePreviewDraft(): void {
  try {
    localStorage.removeItem(THEME_PREVIEW_DRAFT_KEY);
    window.dispatchEvent(new Event(THEME_PREVIEW_DRAFT_EVENT));
  } catch {
    /* ignore */
  }
}

function keepVenueTheme<T>(current: T | undefined, incoming: T | undefined): T | undefined {
  // المفتاح غير موجود في المسودة → أبقِ الحالي. سلسلة فارغة = حذف صريح.
  if (incoming === undefined) return current;
  if (incoming === null || incoming === "") return undefined;
  return incoming;
}

function isDefaultPalette(
  palette: MenuSettings["productsColors"],
  fallback: { bgColor: string; textColor: string; accentColor: string; cardColor?: string },
): boolean {
  if (!palette) return false;
  return (
    palette.bgColor === fallback.bgColor &&
    palette.textColor === fallback.textColor &&
    palette.accentColor === fallback.accentColor &&
    (palette.cardColor ?? fallback.cardColor) === fallback.cardColor
  );
}

/** المسودة تعدّل فوق ثيم المنشأة. ما نستبدل اللون أو الشعار بقيم افتراضية فاضية. */
export function mergeVenueWithPreviewDraft<T extends { menuSettings?: MenuSettings }>(venue: T): T {
  const draft = getThemePreviewDraft();
  const current = venue.menuSettings;
  if (!draft || !current) return venue;
  const next: MenuSettings = { ...current, ...draft };
  next.logoImage = keepVenueTheme(current.logoImage, draft.logoImage);
  next.headerImage = keepVenueTheme(current.headerImage, draft.headerImage);
  next.featuredImage = keepVenueTheme(current.featuredImage, draft.featuredImage);
  next.headerBgColor = keepVenueTheme(current.headerBgColor, draft.headerBgColor);
  next.headerTextColor = keepVenueTheme(current.headerTextColor, draft.headerTextColor);
  next.logoSide = draft.logoSide === "left" || draft.logoSide === "right" ? draft.logoSide : current.logoSide;
  if (
    !draft.productsColors ||
    (isDefaultPalette(draft.productsColors, defaultProductsPalette) &&
      current.productsColors &&
      !isDefaultPalette(current.productsColors, defaultProductsPalette))
  ) {
    next.productsColors = current.productsColors;
  }
  if (
    !draft.cropsColors ||
    (isDefaultPalette(draft.cropsColors, defaultCropsPalette) &&
      current.cropsColors &&
      !isDefaultPalette(current.cropsColors, defaultCropsPalette))
  ) {
    next.cropsColors = current.cropsColors;
  }
  if (!draft.cropsHeader) next.cropsHeader = current.cropsHeader;
  return { ...venue, menuSettings: next };
}
