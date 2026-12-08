import type { LucideIcon } from "lucide-react";
import { Baby, User, UserRound } from "lucide-react";
import { useMenuLayoutMetrics } from "@/hooks/useMenuLayoutMetrics";
import { cn } from "@/lib/utils";
import { boardCalorieMetrics, menuChromeMotion } from "@/lib/menu-header";

type Props = {
  lang: "ar" | "en";
  textColor: string;
  className?: string;
  /** جهة الإفصاح على الشاشة — عكس الشعار، ولا تتبدل مع اللغة */
  align?: "left" | "right";
  /** داخل هيدر المنتجات — بدون خلفية أو حدود منفصلة */
  embedded?: boolean;
  /** مدمج بالكامل مع خلفية الهيدر (لا فصل بصري) */
  merged?: boolean;
  /** بطاقات اللوحة: عمود واحد، أيقونة واسم ثم الرقم ثم الوحدة */
  board?: boolean;
};

type Card = {
  id: string;
  Icon: LucideIcon;
  label: string;
  value: string;
  unit: string;
  detail: string;
};

const copy: Record<"ar" | "en", { title: string; cards: Card[] }> = {
  ar: {
    title: "إفصاح إلزامي — متوسط حرق السعرات خلال 60 دقيقة",
    cards: [
      {
        id: "men",
        Icon: User,
        label: "الرجال",
        value: "300–600",
        unit: "سعرة · 60 د",
        detail: "متوسط حرق السعرات خلال 60 دقيقة: 300 – 600 سعرة حرارية",
      },
      {
        id: "women",
        Icon: UserRound,
        label: "النساء",
        value: "250–500",
        unit: "سعرة · 60 د",
        detail: "متوسط حرق السعرات خلال 60 دقيقة: 250 – 500 سعرة حرارية",
      },
      {
        id: "children",
        Icon: Baby,
        label: "الأطفال",
        value: "150–350",
        unit: "سعرة · 60 د",
        detail: "متوسط حرق السعرات خلال 60 دقيقة: 150 – 350 سعرة حرارية",
      },
    ],
  },
  en: {
    title: "Mandatory disclosure — average calorie burn in 60 minutes",
    cards: [
      {
        id: "men",
        Icon: User,
        label: "Men",
        value: "300–600",
        unit: "kcal · 60 min",
        detail: "Average burn in 60 minutes: 300 – 600 calories",
      },
      {
        id: "women",
        Icon: UserRound,
        label: "Women",
        value: "250–500",
        unit: "kcal · 60 min",
        detail: "Average burn in 60 minutes: 250 – 500 calories",
      },
      {
        id: "children",
        Icon: Baby,
        label: "Children",
        value: "150–350",
        unit: "kcal · 60 min",
        detail: "Average burn in 60 minutes: 150 – 350 calories",
      },
    ],
  },
};

const MenuCalorieDisclaimer = ({
  lang,
  textColor,
  className = "",
  align = "left",
  embedded = false,
  merged = false,
  board = false,
}: Props) => {
  const L = copy[lang];
  const compact = embedded || merged;
  const onRight = align === "right";
  const viewport = useMenuLayoutMetrics();
  const box = board ? boardCalorieMetrics(viewport.viewportWidth) : null;

  const cards = (
    <ul
      className={cn(
        "flex flex-col items-stretch",
        box ? "w-max" : "w-full",
        !box && (compact ? "w-[4.55rem] gap-0.5" : "max-w-xs gap-1"),
        onRight ? "ml-auto" : "mr-auto",
        menuChromeMotion,
        className,
      )}
      style={box ? { width: box.width, gap: box.gap } : undefined}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      {L.cards.map(({ id, label, value, unit, detail }) => (
        <li
          key={id}
          aria-label={detail}
          className={cn(
            "w-full shrink-0 bg-[rgba(70,25,5,0.24)] leading-none",
            !box && "rounded-lg",
            !box && (compact ? "px-1 py-0.5" : "px-2.5 py-1.5"),
          )}
          style={
            box
              ? {
                  borderRadius: box.radius,
                  padding: `${box.py}px ${box.px}px`,
                }
              : undefined
          }
        >
          <div
            className={cn(
              "whitespace-nowrap font-bold leading-none",
              !box && (compact ? "text-[8px]" : "text-[13px]"),
            )}
            style={box ? { color: textColor, fontSize: box.label } : { color: textColor }}
          >
            {label}
          </div>
          <div
            dir="ltr"
            className={cn(
              "whitespace-nowrap font-medium leading-none",
              lang === "ar" ? "text-right" : "text-left",
              !box && "mt-0.5",
              !box && (compact ? "text-[6px]" : "text-[11px]"),
            )}
            style={
              box
                ? { color: textColor, fontSize: box.detail, marginTop: box.stack }
                : { color: textColor }
            }
          >
            {value} {unit}
          </div>
        </li>
      ))}
    </ul>
  );

  if (merged) {
    return (
      <div role="note" aria-label={L.title} className="w-max max-w-full min-w-0">
        {cards}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "w-full shrink-0 border-b border-black/10 bg-black/[0.04] px-3 py-1.5 md:px-6 md:py-2",
        embedded && "bg-black/[0.05] px-2.5 py-1",
      )}
      style={{ color: textColor }}
      role="note"
      aria-label={L.title}
    >
      {cards}
    </div>
  );
};

export default MenuCalorieDisclaimer;
