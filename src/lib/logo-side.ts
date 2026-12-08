export type LogoSide = "left" | "right";

/** موضع الشعار في الواجهة العربية. الافتراضي: يسار (والسعرات يمين). */
export const DEFAULT_LOGO_SIDE: LogoSide = "left";

/** الإنجليزية تعكس العربية: الشعار يمين والسعرات يسار عند الافتراضي. */
export function resolveLogoSide(logoSide: LogoSide | undefined, lang: "ar" | "en"): LogoSide {
  const arabicSide: LogoSide = logoSide === "right" ? "right" : DEFAULT_LOGO_SIDE;
  if (lang === "ar") return arabicSide;
  return arabicSide === "left" ? "right" : "left";
}
