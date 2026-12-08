import { resolveHeaderAllergenIds } from "@/constants/allergens";
import type { MenuHeaderCustomization } from "@/types/domain";
import {
  DEFAULT_MENU_LAYOUT_METRICS,
  getMenuLayoutMetrics,
  type MenuLayoutMetrics,
} from "@/lib/menu-layout-metrics";
import { HEADER_IMAGE_SPEC } from "@/lib/header-image-spec";

/** مساحة عنوان مميز عند عدم وجود بانر headerImage */
const COMPACT_TITLE_BLOCK_PX = 40;

type HeaderHeightInput = Pick<
  MenuHeaderCustomization,
  "headerImage" | "headerImageAspectRatio" | "featuredTitle" | "featuredSubtitle" | "headerAllergens"
>;

/** مقاسات هيدر اللوحة — تطابق المواصفات عند عرض 1500 وتتصاغر على الشاشات الأضيق */
export function getBoardHeaderMetrics(viewportWidth: number) {
  const width = Math.max(320, viewportWidth);
  return {
    paddingTop: Math.round(Math.min(20, Math.max(12, width * 0.014))),
    paddingBottom: Math.round(Math.min(14, Math.max(10, width * 0.01))),
    paddingInline: Math.round(Math.min(64, Math.max(20, width * 0.0427))),
    logoPx: Math.round(Math.min(96, Math.max(64, width * 0.064))),
    rowPx: Math.round(Math.min(100, Math.max(78, width * 0.067))),
  };
}

const BOARD_ROW_GAP_PX = 12;
const BOARD_ALLERGEN_STRIP_PX = 54;
/** مقاس البطاقة عند عرض 1500، ويُصغَّر بنسبة العرض نفسه على الشاشات الأضيق */
const BOARD_CALORIE_REF_WIDTH = 1500;
const BOARD_CALORIE_BASE = {
  width: 220,
  py: 6,
  px: 12,
  label: 16,
  detail: 12,
  gap: 6,
  stack: 3,
  radius: 14,
} as const;

/** شريط السعرات المضغوط: ثلاث بطاقات ثابتة المقاس وفواصلها وحشوة الشريط */
const COMPACT_CALORIE_CARD_PX = 34;
const COMPACT_CALORIE_GAP_PX = 2;
const COMPACT_CALORIE_BAR_PAD_PX = 16;

export function boardCalorieScale(viewportWidth: number): number {
  return Math.min(1, Math.max(320, viewportWidth) / BOARD_CALORIE_REF_WIDTH);
}

/** مقاسات بطاقة السعرات في اللوحة — نفس النسبة لكل الأبعاد */
export function boardCalorieMetrics(viewportWidth: number) {
  const scale = boardCalorieScale(viewportWidth);
  const py = BOARD_CALORIE_BASE.py * scale;
  const label = BOARD_CALORIE_BASE.label * scale;
  const detail = BOARD_CALORIE_BASE.detail * scale;
  const gap = BOARD_CALORIE_BASE.gap * scale;
  const stack = BOARD_CALORIE_BASE.stack * scale;
  const card = py * 2 + label + stack + detail;
  return {
    scale,
    py,
    px: BOARD_CALORIE_BASE.px * scale,
    label,
    detail,
    gap,
    stack,
    radius: BOARD_CALORIE_BASE.radius * scale,
    width: BOARD_CALORIE_BASE.width * scale,
    card,
    column: card * 3 + gap * 2,
  };
}

/** ارتفاع صف الشعار والسعرات: لا يقل عن عمود البطاقات الثلاث وفواصلها */
export function boardCalorieRowHeightPx(viewportWidth: number): number {
  const logo = getBoardHeaderMetrics(viewportWidth).logoPx;
  return Math.max(logo, boardCalorieMetrics(viewportWidth).column);
}

/** ارتفاع شريط السعرات الثابت عند إخفاء البانر حتى لا تُقص البطاقات المكدسة */
export function compactCalorieBarHeightPx(viewportWidth?: number): number {
  const column = COMPACT_CALORIE_CARD_PX * 3 + COMPACT_CALORIE_GAP_PX * 2;
  const compact =
    viewportWidth == null
      ? DEFAULT_MENU_LAYOUT_METRICS.compactTopHeight
      : getMenuLayoutMetrics(viewportWidth).compactTopHeight;
  return Math.max(compact, column + COMPACT_CALORIE_BAR_PAD_PX + 1);
}

function boardChromeMinPx(viewportWidth: number, hasAllergens: boolean): number {
  const metrics = getBoardHeaderMetrics(viewportWidth);
  const row = boardCalorieRowHeightPx(viewportWidth);
  const strip = hasAllergens ? BOARD_ROW_GAP_PX + BOARD_ALLERGEN_STRIP_PX : 0;
  return Math.ceil(metrics.paddingTop + row + strip + metrics.paddingBottom);
}

const HEADER_HEIGHT_MIN_PX = 72;
const HEADER_HEIGHT_MAX_VIEWPORT_RATIO = 0.55;

function headerHeightFromAspect(
  viewportWidth: number,
  aspectRatio: number,
  floor: number,
): number {
  const proportional = Math.round(viewportWidth / aspectRatio);
  const cap = Math.round(viewportWidth * HEADER_HEIGHT_MAX_VIEWPORT_RATIO);
  return Math.min(Math.max(floor, proportional), cap);
}

/** ارتفاع الهيدر الفعلي — مضغوط بدون بانر، أو بانر كامل مع headerImage */
export function getEffectiveHeaderHeight(
  metrics: MenuLayoutMetrics,
  customization?: HeaderHeightInput,
): number {
  const hasBannerImage = Boolean(customization?.headerImage?.trim());
  let height: number;
  if (!hasBannerImage) {
    const hasSubtitle = Boolean(customization?.featuredSubtitle?.trim());
    height = metrics.compactTopHeight + (hasSubtitle ? COMPACT_TITLE_BLOCK_PX : 0);
  } else {
    const aspect = customization?.headerImageAspectRatio;
    if (aspect != null && aspect > 0 && Number.isFinite(aspect)) {
      height = headerHeightFromAspect(
        metrics.viewportWidth,
        aspect,
        Math.max(metrics.compactTopHeight, HEADER_HEIGHT_MIN_PX),
      );
    } else {
      height = Math.min(metrics.headerHeight, HEADER_IMAGE_SPEC.displayHeight);
    }
  }

  const hasAllergens = resolveHeaderAllergenIds(customization?.headerAllergens).length > 0;
  return Math.max(height, boardChromeMinPx(metrics.viewportWidth, hasAllergens));
}

/** @deprecated استخدم getMenuLayoutMetrics — قيمة افتراضية للآيباد أفقي */
export const MENU_PRODUCT_HEADER_HEIGHT = DEFAULT_MENU_LAYOUT_METRICS.headerHeight;

/** @deprecated استخدم getMenuLayoutMetrics */
export const MENU_SUBHEADER_HEIGHT = DEFAULT_MENU_LAYOUT_METRICS.subheaderHeight;

/** @deprecated استخدم getMenuLayoutMetrics */
export const MENU_CALORIE_ROW_HEIGHT = DEFAULT_MENU_LAYOUT_METRICS.calorieRowHeight;

/** @deprecated استخدم getMenuLayoutMetrics */
export const MENU_LOGO_SIZE_PX = DEFAULT_MENU_LAYOUT_METRICS.logoSizePx;

/** @deprecated استخدم getMenuLayoutMetrics */
export const MENU_LOGO_ROW_HEIGHT = DEFAULT_MENU_LAYOUT_METRICS.logoSizePx;

/** @deprecated استخدم getMenuLayoutMetrics */
export const MENU_COMPACT_TOP_HEIGHT = DEFAULT_MENU_LAYOUT_METRICS.compactTopHeight;

/** @deprecated استخدم MENU_COMPACT_TOP_HEIGHT */
export const MENU_CALORIE_BAR_HEIGHT = DEFAULT_MENU_LAYOUT_METRICS.compactTopHeight;

export function getMenuProductHeaderHeight(viewportWidth?: number): number {
  const m = viewportWidth != null ? getMenuLayoutMetrics(viewportWidth) : DEFAULT_MENU_LAYOUT_METRICS;
  return m.headerHeight;
}

export function getMenuTopChromeHeight(
  hasSubheader: boolean,
  metrics: MenuLayoutMetrics = DEFAULT_MENU_LAYOUT_METRICS,
  customization?: HeaderHeightInput,
): number {
  return getEffectiveHeaderHeight(metrics, customization) + (hasSubheader ? metrics.subheaderHeight : 0);
}

/** ارتفاع الشريط العلوي عند إخفاء البانر — الشعار يبقى دائماً */
export function getHiddenHeaderTopHeight(
  _showLangInCompactBar: boolean,
  metrics: MenuLayoutMetrics = DEFAULT_MENU_LAYOUT_METRICS,
): number {
  return compactCalorieBarHeightPx(metrics.viewportWidth);
}

/** مساحة أعلى منطقة التمرير — تتقلص عند إخفاء الهيدر مع الإبقاء على شريط التصنيفات */
export function getMenuScrollPaddingTop(
  hasSubheader: boolean,
  headerVisible: boolean,
  hideHeader = false,
  metrics: MenuLayoutMetrics = DEFAULT_MENU_LAYOUT_METRICS,
  showLangInCompactBar = false,
  customization?: HeaderHeightInput,
): number {
  if (hideHeader) {
    return getHiddenHeaderTopHeight(showLangInCompactBar, metrics) + (hasSubheader ? metrics.subheaderHeight : 0);
  }
  if (headerVisible) return getMenuTopChromeHeight(hasSubheader, metrics, customization);
  return hasSubheader ? metrics.subheaderHeight : 0;
}

/** موضع شريط التصنيفات الثابت تحت الهيدر أو أعلى الشاشة عند إخفائه */
export function getMenuSubheaderTop(
  headerVisible: boolean,
  hideHeader = false,
  metrics: MenuLayoutMetrics = DEFAULT_MENU_LAYOUT_METRICS,
  showLangInCompactBar = false,
  customization?: HeaderHeightInput,
): number {
  if (hideHeader) return getHiddenHeaderTopHeight(showLangInCompactBar, metrics);
  return headerVisible ? getEffectiveHeaderHeight(metrics, customization) : 0;
}

export const headerHideTransition =
  "transition-[transform,opacity,padding-top,top] duration-420 ease-menu will-change-[transform,padding-top]";

/** حركة خفيفة لعناصر الهيدر عند تبديل اللغة أو الظهور */
export const menuChromeMotion =
  "transition-all duration-300 ease-menu motion-reduce:transition-none";

/** دخول محتوى المنيو (منتجات، تصنيفات، …) */
export const menuContentEnter =
  "animate-in fade-in slide-in-from-bottom-2 duration-300 fill-mode-both motion-reduce:animate-none";

/** محاذاة إفصاح السعرات — الجهة المقابلة لموضع الشعار بعد عكس اللغة */
export function menuCalorieAlignClass(side: "left" | "right"): string {
  return side === "right" ? "items-end" : "items-start";
}

/** محاذاة الشعار — عكس إفصاح السعرات */
export function menuLogoJustifyClass(lang: "ar" | "en"): string {
  return lang === "ar" ? "justify-end" : "justify-start";
}

export function getCalorieDisclaimerColor(
  header: Pick<MenuHeaderCustomization, "calorieTextColor">,
  fallback: string,
): string {
  return header.calorieTextColor ?? fallback;
}

/** ارتفاع منطقة محتوى المنيو — يملأ الشاشة تحت الهيدر (آيباد) */
export function getMenuPanelContentHeight(
  scrollPaddingTop: number,
  bottomInset = 12,
): string {
  return `calc(100dvh - ${scrollPaddingTop + bottomInset}px)`;
}

/** @deprecated استخدم getMenuPanelContentHeight */
export const getMenuCropsContentHeight = getMenuPanelContentHeight;
