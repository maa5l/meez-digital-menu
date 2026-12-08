import MenuHeaderChromeRow from "@/components/menu/MenuHeaderChromeRow";
import MenuLangToggle from "@/components/menu/MenuLangToggle";
import { useMenuLayoutMetrics } from "@/hooks/useMenuLayoutMetrics";
import { compactCalorieBarHeightPx, menuChromeMotion } from "@/lib/menu-header";
import type { MenuHeaderCustomization } from "@/types/domain";
import type { MenuLang } from "@/lib/product-i18n";
import { cn } from "@/lib/utils";

type Props = {
  lang: MenuLang;
  textColor: string;
  headerFg: string;
  customization: MenuHeaderCustomization;
  showLang?: boolean;
  onLangToggle?: () => void;
  /** داخل تدفّق flex — بدون position:fixed */
  embedded?: boolean;
  /** lang-only = شريط اللغة فقط بدون شعار أو سعرات */
  variant?: "full" | "lang-only";
};

/** شريط علوي مدمج — إفصاح السعرات + الشعار في صف واحد */
const MenuFixedCalorieBar = ({
  lang,
  textColor,
  headerFg,
  customization,
  showLang = false,
  onLangToggle,
  embedded = false,
  variant = "full",
}: Props) => {
  const layout = useMenuLayoutMetrics();
  const langOnly = variant === "lang-only";
  const barHeight = langOnly ? layout.langBarHeight : compactCalorieBarHeightPx(layout.viewportWidth);

  return (
  <div
    className={cn(
      "w-full border-b border-black/10 bg-black/[0.04]",
      !embedded && "fixed inset-x-0 top-0 z-40",
      embedded && "relative shrink-0",
      menuChromeMotion,
    )}
    style={{ minHeight: barHeight }}
  >
    <div className={cn("relative px-3 md:px-5", langOnly ? "py-1" : "py-1.5 md:py-2")}>
      {langOnly ? (
        showLang && onLangToggle ? (
          <div className="flex justify-end" dir="ltr">
            <MenuLangToggle
              lang={lang}
              onToggle={onLangToggle}
              textColor={textColor}
              variant="tab"
              className="px-2.5 py-1 text-[11px] md:px-3 md:py-1.5 md:text-xs"
            />
          </div>
        ) : null
      ) : (
        <MenuHeaderChromeRow
          lang={lang}
          textColor={textColor}
          headerFg={headerFg}
          customization={customization}
          logoSizePx={layout.logoSizePx}
          trailing={
            showLang && onLangToggle ? (
              <MenuLangToggle
                lang={lang}
                onToggle={onLangToggle}
                textColor={textColor}
                variant="tab"
                className="px-2.5 py-1 text-[11px] md:px-3 md:py-1.5 md:text-xs"
              />
            ) : undefined
          }
        />
      )}
    </div>
  </div>
  );
};

export default MenuFixedCalorieBar;
