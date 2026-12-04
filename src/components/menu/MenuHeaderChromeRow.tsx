import { Logo } from "@/components/Brand";
import MenuCalorieDisclaimer from "@/components/menu/MenuCalorieDisclaimer";
import MenuHeaderAllergenLegend from "@/components/menu/MenuHeaderAllergenLegend";
import { resolveHeaderAllergenIds } from "@/constants/allergens";
import { DEFAULT_MENU_LAYOUT_METRICS } from "@/lib/menu-layout-metrics";
import { menuChromeMotion } from "@/lib/menu-header";
import type { MenuHeaderCustomization } from "@/types/domain";
import { cn } from "@/lib/utils";

type Props = {
  lang: "ar" | "en";
  textColor: string;
  headerFg: string;
  customization: MenuHeaderCustomization;
  logoSizePx?: number;
  overlay?: boolean;
  className?: string;
  /** عنصر إضافي بجانب الشعار — مثل زر اللغة */
  trailing?: React.ReactNode;
  /** لوحة المنيو: صف للشعار والسعرات، وصف لشريط الحساسية */
  layout?: "inline" | "board";
};

function MenuHeaderLogo({
  customization,
  headerFg,
  overlay,
  logoSizePx,
}: Pick<Props, "customization" | "headerFg" | "overlay" | "logoSizePx">) {
  const size = logoSizePx ?? DEFAULT_MENU_LAYOUT_METRICS.logoSizePx;
  return customization.logoImage ? (
    <img
      src={customization.logoImage}
      alt="logo"
      className="w-auto max-w-full object-contain object-center"
      style={{ height: size, maxHeight: size }}
    />
  ) : (
    <span
      style={{ color: overlay ? "#fff" : headerFg, height: size, maxHeight: size }}
      className="inline-flex items-center"
    >
      <Logo className="h-full w-auto max-h-full aspect-[1031/736]" />
    </span>
  );
}

/** صف علوي — سعرات | أسطورة حساسية في الوسط أعلى | شعار */
const MenuHeaderChromeRow = ({
  lang,
  textColor,
  headerFg,
  customization,
  logoSizePx,
  overlay = false,
  className,
  trailing,
  layout = "inline",
}: Props) => {
  /** السعرات تتبع اللغة: يمين بالعربي، يسار بالإنجليزي. الشعار على الجهة المقابلة */
  const caloriesOnRight = lang === "ar";
  const calories = (
    <MenuCalorieDisclaimer
      lang={lang}
      textColor={textColor}
      merged
      board={layout === "board"}
      align={caloriesOnRight ? "right" : "left"}
    />
  );

  const logo = (
    <div className="flex shrink-0 items-center self-center gap-2">
      {trailing}
      <MenuHeaderLogo
        customization={customization}
        headerFg={headerFg}
        overlay={overlay}
        logoSizePx={logoSizePx}
      />
    </div>
  );

  const allergenColor =
    customization.headerAllergenColor?.trim() || textColor;
  const showAllergens = resolveHeaderAllergenIds(customization.headerAllergens).length > 0;

  const allergens = showAllergens ? (
    <div
      className={cn(
        "flex min-w-0",
        layout === "board"
          ? "mt-auto w-[calc(100%+var(--header-inline)*2-16px)] shrink-0 [margin-inline:calc(var(--header-inline)*-1+8px)] pt-1.5"
          : "justify-center overflow-hidden px-1",
      )}
    >
      <MenuHeaderAllergenLegend
        allergenIds={customization.headerAllergens}
        color={allergenColor}
        lang={lang}
        board={layout === "board"}
      />
    </div>
  ) : null;

  const calorieSlot = (
    <div
      className={cn(
        "flex shrink-0",
        layout === "board" ? "justify-end self-center" : "w-[9.4rem] lg:w-[14.2rem]",
      )}
    >
      {calories}
    </div>
  );

  if (layout === "board") {
    return (
      <div
        key={lang}
        className={cn(
          "flex h-full min-h-0 w-full flex-col",
          menuChromeMotion,
          "animate-in fade-in duration-300 fill-mode-both motion-reduce:animate-none",
          className,
        )}
        dir="ltr"
      >
        <div className="flex min-h-[4.875rem] w-full items-center justify-between gap-4">
          {caloriesOnRight ? (
            <>
              <div className="shrink-0">{logo}</div>
              {calorieSlot}
            </>
          ) : (
            <>
              {calorieSlot}
              <div className="shrink-0">{logo}</div>
            </>
          )}
        </div>
        {allergens}
      </div>
    );
  }

  return (
    <div
      key={lang}
      className={cn(
        "grid w-full items-center gap-x-2 md:gap-x-3",
        showAllergens
          ? caloriesOnRight
            ? "grid-cols-[auto_minmax(0,1fr)_9.4rem] lg:grid-cols-[auto_minmax(0,1fr)_14.2rem]"
            : "grid-cols-[9.4rem_minmax(0,1fr)_auto] lg:grid-cols-[14.2rem_minmax(0,1fr)_auto]"
          : caloriesOnRight
            ? "grid-cols-[auto_minmax(0,1fr)]"
            : "grid-cols-[9.4rem_minmax(0,1fr)] lg:grid-cols-[14.2rem_minmax(0,1fr)]",
        menuChromeMotion,
        "animate-in fade-in duration-300 fill-mode-both motion-reduce:animate-none",
        className,
      )}
      dir="ltr"
    >
      {caloriesOnRight ? (
        <>
          <div className="justify-self-start">{logo}</div>
          {allergens}
          <div className="justify-self-end">{calorieSlot}</div>
        </>
      ) : (
        <>
          {calorieSlot}
          {allergens}
          <div className="justify-self-end">{logo}</div>
        </>
      )}
    </div>
  );
};

export default MenuHeaderChromeRow;
