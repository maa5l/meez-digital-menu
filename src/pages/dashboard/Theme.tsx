import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { ThemeEditorNav, ThemeEditorNavMobile } from "@/components/dashboard/theme/ThemeEditorNav";
import {
  AdvancedCollapsible,
  ColorPickerField,
  ImageUploadField,
  TemplateOptionCard,
  ToggleChip,
} from "@/components/dashboard/theme/ThemeFields";
import { ThemePreviewFrame, ThemePreviewOrientationToggle, type PreviewOrientation } from "@/components/dashboard/theme/ThemePreviewFrame";
import { ThemeCard, ThemeFieldGroup, ThemeSectionPanel } from "@/components/dashboard/theme/ThemeSectionPanel";
import { Button } from "@/components/ui/button";
import { SubscriptionGuard } from "@/components/subscription/SubscriptionGuard";
import {
  getCropsHeaderCustomization,
  getProductsHeaderCustomization,
} from "@/lib/menu-header-settings";
import {
  HEADER_IMAGE_SPEC,
  formatHeaderImageDisplayLabel,
  formatHeaderImageSpecLabel,
} from "@/lib/header-image-spec";
import { getThemePreviewDraft, setThemePreviewDraft } from "@/lib/theme-preview-draft";
import { useThemeEditor } from "@/pages/dashboard/theme/useThemeEditor";
import { THEME_SECTIONS, type ThemeSectionId } from "@/pages/dashboard/theme/theme-sections";
import {
  getHeaderAllergenOptions,
  HEADER_ALLERGEN_IDS,
  resolveHeaderAllergenIds,
} from "@/constants/allergens";
import {
  Check,
  Coffee,
  ExternalLink,
  GalleryHorizontal,
  ListChecks,
  Loader2,
  Minus,
  Palette,
  RotateCcw,
  Save,
  Star,
  UtensilsCrossed,
} from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

const Theme = () => {
  const editor = useThemeEditor();
  const [section, setSection] = useState<ThemeSectionId>("overview");
  const [previewOrientation, setPreviewOrientation] = useState<PreviewOrientation>("landscape");

  const productsHeader = getProductsHeaderCustomization(editor.settings);
  const cropsHeader = getCropsHeaderCustomization(editor.settings);

  const productsPreviewUrl = "/menu?preview=1";
  const cropsPreviewUrl = "/menu?type=crops&preview=1";
  const activePreviewUrl = section.startsWith("crops") ? cropsPreviewUrl : productsPreviewUrl;

  const sectionMeta = THEME_SECTIONS.find((s) => s.id === section)!;

  const showSidePreview = section !== "preview";

  return (
    <SubscriptionGuard requireEdit>
      <DashboardLayout
        title="تخصيص المنيو"
        subtitle="صمّم مظهر منيو المنتجات والمحاصيل"
        hideSubscriptionBanner={false}
      >
        {/* شريط علوي ثابت */}
        <div className="sticky top-0 z-30 -mx-6 mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-background/90 px-6 py-3 backdrop-blur-md md:-mx-10 md:px-10 md:py-4">
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-black text-primary md:text-xl">{sectionMeta.label}</p>
            <p className="truncate text-xs text-muted-foreground">{sectionMeta.description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="gap-1.5 touch-manipulation" asChild>
              <a href={activePreviewUrl} target="_blank" rel="noreferrer">
                <ExternalLink className="h-3.5 w-3.5" />
                معاينة
              </a>
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5 touch-manipulation" onClick={editor.reset}>
              <RotateCcw className="h-3.5 w-3.5" />
              إعادة الافتراضي
            </Button>
            <Button
              variant="hero"
              size="sm"
              className="gap-1.5 touch-manipulation"
              onClick={() => void editor.onSave()}
              disabled={!editor.dirty || editor.saving}
            >
              {editor.saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  جاري الحفظ…
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  حفظ
                </>
              )}
            </Button>
          </div>
        </div>

        {/* تنقّل أفقي — جوال وآيباد */}
        <ThemeEditorNavMobile active={section} onSelect={setSection} className="sticky top-[4.75rem] z-20 -mx-4 mb-4 bg-background/95 px-4 py-2 backdrop-blur-sm lg:hidden sm:-mx-6 sm:px-6 md:-mx-10 md:px-10" />

        <div className="flex min-h-0 flex-col gap-5 lg:flex-row lg:items-start lg:gap-6">
          {/* شريط جانبي — سطح مكتب / آيباد أفقي كبير */}
          <ThemeEditorNav active={section} onSelect={setSection} className="hidden lg:flex" />

          <div className="min-w-0 flex-1 space-y-5 lg:min-w-[18rem]">
            <ThemeSectionContent
              section={section}
              editor={editor}
              productsHeader={productsHeader}
              cropsHeader={cropsHeader}
              productsPreviewUrl={productsPreviewUrl}
              cropsPreviewUrl={cropsPreviewUrl}
              previewOrientation={previewOrientation}
              onPreviewOrientationChange={setPreviewOrientation}
              onSelectSection={setSection}
            />
          </div>

          {showSidePreview && (
            <aside className="hidden shrink-0 lg:block">
              <div className="sticky top-[5.5rem] flex w-[min(100%,380px)] justify-center xl:w-[400px]">
                <ThemePreviewFrame
                  activeSection={section}
                  productsPreviewUrl={productsPreviewUrl}
                  cropsPreviewUrl={cropsPreviewUrl}
                  orientation={previewOrientation}
                  onOrientationChange={setPreviewOrientation}
                />
              </div>
            </aside>
          )}
        </div>
      </DashboardLayout>
    </SubscriptionGuard>
  );
};

type Editor = ReturnType<typeof useThemeEditor>;

function ThemeSectionContent({
  section,
  editor,
  productsHeader,
  cropsHeader,
  productsPreviewUrl,
  cropsPreviewUrl,
  previewOrientation,
  onPreviewOrientationChange,
  onSelectSection,
}: {
  section: ThemeSectionId;
  editor: Editor;
  productsHeader: ReturnType<typeof getProductsHeaderCustomization>;
  cropsHeader: ReturnType<typeof getCropsHeaderCustomization>;
  productsPreviewUrl: string;
  cropsPreviewUrl: string;
  previewOrientation: PreviewOrientation;
  onPreviewOrientationChange: (o: PreviewOrientation) => void;
  onSelectSection: (id: ThemeSectionId) => void;
}) {
  const { settings, update, products, crops, productsColors, cropsColors } = editor;

  switch (section) {
    case "overview":
      return (
        <ThemeSectionPanel title="نظرة عامة" description="ملخص سريع لإعدادات المنيو الحالية — اضغط البطاقة للانتقال للتعديل">
          <div className="flex flex-col gap-3">
            <OverviewStat
              icon={<UtensilsCrossed className="h-5 w-5" />}
              label="منيو المنتجات"
              template={settings.productTemplate === "featured" ? "مميّز + بطاقات" : "مميّز + تفاصيل"}
              order={(settings.productsOrderMode ?? "manual") === "random" ? "ترتيب عشوائي" : "ترتيب يدوي"}
              swatch={productsColors.accentColor}
              onClick={() => onSelectSection("products-template")}
            />
            <OverviewStat
              icon={<Coffee className="h-5 w-5" />}
              label="منيو المحاصيل"
              template={settings.cropsTemplate === "molo" ? "بطاقات بالعرض" : "قائمة + تفاصيل"}
              order={(settings.cropsOrderMode ?? "manual") === "random" ? "ترتيب عشوائي" : "ترتيب يدوي"}
              swatch={cropsColors.accentColor}
              onClick={() => onSelectSection("crops-template")}
            />
          </div>
          <ThemeCard>
            <ThemeFieldGroup
              label="حجم النص"
              hint="الصغير هو الحجم الحالي. الكبير أوضح بدرجة محسوبة ويبقى داخل البطاقة."
            >
              <div className="flex flex-wrap gap-2">
                <ToggleChip
                  label="صغير"
                  checked={settings.menuTextSize !== "large"}
                  onChange={() => {
                    const next = { ...settings, menuTextSize: "small" as const };
                    update(next);
                    setThemePreviewDraft({ ...(getThemePreviewDraft() ?? {}), menuTextSize: "small" });
                  }}
                />
                <ToggleChip
                  label="كبير"
                  checked={settings.menuTextSize === "large"}
                  onChange={() => {
                    const next = { ...settings, menuTextSize: "large" as const };
                    update(next);
                    setThemePreviewDraft({ ...(getThemePreviewDraft() ?? {}), menuTextSize: "large" });
                  }}
                />
              </div>
            </ThemeFieldGroup>
          </ThemeCard>
          <ThemeCard className="border-dashed bg-secondary/30">
            <p className="text-sm leading-relaxed text-muted-foreground">
              اختر قسماً من القائمة الجانبية لتعديل إعداد واحد. التغييرات تظهر في المعاينة مباشرة قبل الحفظ.
            </p>
          </ThemeCard>
        </ThemeSectionPanel>
      );

    case "products-template":
      return (
        <ThemeSectionPanel title="قالب المنتجات" description="اختر طريقة عرض قائمة المنتجات على الشاشة">
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
            <TemplateOptionCard
              active={settings.productTemplate === "featured"}
              icon={<Star className="h-7 w-7" />}
              title="مميّز + بطاقات"
              description="شبكة بطاقات بصور كبيرة"
              onClick={() => update({ ...settings, productTemplate: "featured" })}
            />
            <TemplateOptionCard
              active={settings.productTemplate === "detail"}
              icon={<ListChecks className="h-7 w-7" />}
              title="مميّز + تفاصيل"
              description="قائمة جانبية + صورة كاملة وتفاصيل تحتها"
              onClick={() => update({ ...settings, productTemplate: "detail" })}
            />
          </div>
          <ThemeFieldGroup
            label="ترتيب العرض"
            hint="يدوي برقم الترتيب في صفحة المنتجات، أو عشوائي عند كل فتح للمنيو"
          >
            <div className="flex flex-wrap gap-2">
              <ToggleChip
                label="ترتيب يدوي برقم"
                checked={(settings.productsOrderMode ?? "manual") === "manual"}
                onChange={() => update({ ...settings, productsOrderMode: "manual" })}
              />
              <ToggleChip
                label="عشوائي"
                checked={settings.productsOrderMode === "random"}
                onChange={() => update({ ...settings, productsOrderMode: "random" })}
              />
            </div>
          </ThemeFieldGroup>
        </ThemeSectionPanel>
      );

    case "products-header":
      return (
        <HeaderSection
          title="هيدر المنتجات"
          description="البانر والشعار أعلى منيو المنتجات"
          header={productsHeader}
          textColorFallback={productsColors.textColor}
          onPatch={editor.patchProductsHeader}
          onLogoUpload={editor.onUploadProductsImage("logoImage")}
          onHeaderImageUpload={editor.onUploadProductsImage("headerImage")}
        />
      );

    case "products-colors":
      return (
        <ColorsSection
          title="ألوان المنتجات"
          description="الألوان الأساسية لمنيو المنتجات"
          palette={productsColors}
          onChange={editor.patchProductsColors}
        />
      );

    case "products-cards":
      return (
        <CardsSection
          title="بطاقات وخلفية المنتجات"
          description="لون بطاقات المنتجات وصورة خلفية الشاشة"
          palette={productsColors}
          onPaletteChange={editor.patchProductsColors}
          onBgUpload={editor.onUploadPaletteBg("products")}
        />
      );

    case "products-featured":
      return (
        <FeaturedSection
          title="منتج مميّز"
          description="اختر منتجاً لإبرازه في المنيو — اختياري"
          options={products.map((p) => ({ value: p.id, label: p.name }))}
          value={settings.featuredProductId || ""}
          onChange={(v) => update({ ...settings, featuredProductId: v || undefined })}
        />
      );

    case "crops-template":
      return (
        <ThemeSectionPanel title="قالب المحاصيل" description="شكل عرض كتالوج القهوة">
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
            <TemplateOptionCard
              active={settings.cropsTemplate === "molo"}
              icon={<GalleryHorizontal className="h-7 w-7" />}
              title="بطاقات بالعرض"
              description="كاروسيل أفقي بطاقات محاصيل"
              onClick={() => update({ ...settings, cropsTemplate: "molo" })}
            />
            <TemplateOptionCard
              active={settings.cropsTemplate === "pureshelf"}
              icon={<Minus className="h-7 w-7" />}
              title="قائمة + تفاصيل"
              description="قائمة جانبية وبطاقة تفاصيل"
              onClick={() => update({ ...settings, cropsTemplate: "pureshelf" })}
            />
          </div>
          <ThemeFieldGroup
            label="ترتيب العرض"
            hint="يدوي برقم الترتيب في صفحة المحاصيل، أو عشوائي عند كل فتح للمنيو"
          >
            <div className="flex flex-wrap gap-2">
              <ToggleChip
                label="ترتيب يدوي برقم"
                checked={(settings.cropsOrderMode ?? "manual") === "manual"}
                onChange={() => update({ ...settings, cropsOrderMode: "manual" })}
              />
              <ToggleChip
                label="عشوائي"
                checked={settings.cropsOrderMode === "random"}
                onChange={() => update({ ...settings, cropsOrderMode: "random" })}
              />
            </div>
          </ThemeFieldGroup>
        </ThemeSectionPanel>
      );

    case "crops-header":
      return (
        <HeaderSection
          title="هيدر المحاصيل"
          description="بانر وشعار منيو محاصيل البن"
          header={cropsHeader}
          textColorFallback={cropsColors.textColor}
          onPatch={editor.patchCropsHeader}
          onLogoUpload={editor.onUploadCropsImage("logoImage")}
          onHeaderImageUpload={editor.onUploadCropsImage("headerImage")}
        />
      );

    case "crops-colors":
      return (
        <ColorsSection
          title="ألوان المحاصيل"
          description="الألوان الأساسية لمنيو المحاصيل"
          palette={cropsColors}
          onChange={editor.patchCropsColors}
        />
      );

    case "crops-cards":
      return (
        <CardsSection
          title="بطاقات المحاصيل"
          description="لون البطاقات وخلفية شاشة المحاصيل"
          palette={cropsColors}
          onPaletteChange={editor.patchCropsColors}
          onBgUpload={editor.onUploadPaletteBg("crops")}
        />
      );

    case "crops-featured":
      return (
        <FeaturedSection
          title="محصول الشهر"
          description="المحصول المميّز في منيو البن"
          options={crops.map((c) => ({ value: c.id, label: c.beanName }))}
          value={settings.featuredCropId || ""}
          onChange={(v) => update({ ...settings, featuredCropId: v || undefined })}
        />
      );

    case "preview":
      return (
        <ThemeSectionPanel title="معاينة حية" description="شاهد التغييرات فوراً دون حفظ">
          <div className="mb-6 flex justify-center">
            <ThemePreviewOrientationToggle
              orientation={previewOrientation}
              onChange={onPreviewOrientationChange}
            />
          </div>
          <div className="grid gap-8 lg:grid-cols-2">
            <ThemePreviewFrame
              activeSection="products-template"
              productsPreviewUrl={productsPreviewUrl}
              cropsPreviewUrl={cropsPreviewUrl}
              orientation={previewOrientation}
              onOrientationChange={onPreviewOrientationChange}
              showOrientationToggle={false}
            />
            <ThemePreviewFrame
              activeSection="crops-template"
              productsPreviewUrl={productsPreviewUrl}
              cropsPreviewUrl={cropsPreviewUrl}
              orientation={previewOrientation}
              onOrientationChange={onPreviewOrientationChange}
              showOrientationToggle={false}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <a href={productsPreviewUrl} target="_blank" rel="noreferrer">
                <ExternalLink className="h-4 w-4" />
                فتح منيو المنتجات
              </a>
            </Button>
            <Button variant="outline" asChild>
              <a href={cropsPreviewUrl} target="_blank" rel="noreferrer">
                <ExternalLink className="h-4 w-4" />
                فتح منيو المحاصيل
              </a>
            </Button>
          </div>
        </ThemeSectionPanel>
      );

    default:
      return null;
  }
}

function OverviewStat({
  icon,
  label,
  template,
  order,
  swatch,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  template: string;
  order: string;
  swatch?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center gap-3 rounded-2xl border border-border/80 bg-card p-4 text-right shadow-sm transition-all touch-manipulation hover:border-accent/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent transition-colors group-hover:bg-accent/25">
        {icon}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-xs font-semibold text-muted-foreground">{label}</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex max-w-full rounded-full bg-secondary px-2.5 py-1 text-xs font-bold text-primary">
            {template}
          </span>
          <span className="inline-flex rounded-full border border-border/70 bg-background px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
            {order}
          </span>
        </div>
      </div>
      {swatch && (
        <span
          className="h-8 w-8 shrink-0 rounded-full border-2 border-border/70 shadow-sm"
          style={{ background: swatch }}
          title="لون الثيم"
          aria-hidden
        />
      )}
    </button>
  );
}

function HeaderSection({
  title,
  description,
  header,
  textColorFallback,
  onPatch,
  onLogoUpload,
  onHeaderImageUpload,
}: {
  title: string;
  description: string;
  header: ReturnType<typeof getProductsHeaderCustomization>;
  textColorFallback: string;
  onPatch: (patch: Partial<typeof header>) => void;
  onLogoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onHeaderImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  const headerSpecs = useMemo(
    () => [
      { label: "المقاس الموصى به", value: formatHeaderImageSpecLabel() },
      { label: "الرفع", value: formatHeaderImageDisplayLabel() },
      { label: "الحد الأقصى للملف", value: `${HEADER_IMAGE_SPEC.maxWidth}×${HEADER_IMAGE_SPEC.maxHeight} بكسل` },
    ],
    [],
  );

  return (
    <ThemeSectionPanel title={title} description={description}>
      <ThemeCard>
        <ImageUploadField
          label="بانر الهيدر"
          description="يُقبل أي مقاس — تُحفظ نسبة الصورة كما هي"
          previewUrl={header.headerImage}
          specs={headerSpecs}
          onUpload={onHeaderImageUpload}
          onClear={
            header.headerImage
              ? () => onPatch({ headerImage: undefined, headerImageAspectRatio: undefined })
              : undefined
          }
        />
      </ThemeCard>

      <ThemeCard>
        <ImageUploadField
          label="شعار المنيو"
          description="اختياري — يظهر بجانب إفصاح السعرات"
          previewUrl={header.logoImage}
          aspectClass="aspect-[2/1] max-h-24 object-contain bg-muted/30"
          onUpload={onLogoUpload}
          onClear={header.logoImage ? () => onPatch({ logoImage: undefined }) : undefined}
        />
        <div className="mt-3">
          <p className="mb-2 text-xs font-bold text-muted-foreground">موضع الشعار — ثابت ولا يتغير مع اللغة</p>
          <div className="flex flex-wrap gap-2">
            <ToggleChip
              label="يمين"
              checked={(header.logoSide ?? "right") === "right"}
              onChange={() => onPatch({ logoSide: "right" })}
            />
            <ToggleChip
              label="يسار"
              checked={header.logoSide === "left"}
              onChange={() => onPatch({ logoSide: "left" })}
            />
          </div>
        </div>
      </ThemeCard>

      <ThemeCard>
        <p className="mb-3 text-sm font-bold text-primary">خيارات العرض</p>
        <div className="flex flex-wrap gap-2">
          <ToggleChip
            label="إخفاء البانر"
            checked={header.hideHeader === true}
            onChange={(v) => onPatch({ hideHeader: v })}
          />
          <ToggleChip
            label="إخفاء عند التمرير"
            checked={header.autoHideHeaderOnScroll !== false}
            disabled={header.hideHeader === true}
            onChange={(v) => onPatch({ autoHideHeaderOnScroll: v })}
          />
          <ToggleChip
            label="زر اللغة"
            checked={header.showLanguageToggle !== false}
            onChange={(v) => onPatch({ showLanguageToggle: v })}
          />
        </div>
      </ThemeCard>

      <ThemeCard>
        <p className="mb-3 text-sm font-bold text-primary">ألوان الهيدر</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <ColorPickerField
            label="خلفية الهيدر"
            value={header.headerBgColor || `${textColorFallback}18`}
            onChange={(v) => onPatch({ headerBgColor: v })}
          />
          <ColorPickerField
            label="نص الهيدر"
            value={header.headerTextColor || textColorFallback}
            onChange={(v) => onPatch({ headerTextColor: v })}
          />
        </div>
        {(header.headerBgColor || header.headerTextColor) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-2"
            onClick={() => onPatch({ headerBgColor: undefined, headerTextColor: undefined })}
          >
            إعادة ألوان الهيدر للافتراضي
          </Button>
        )}
      </ThemeCard>

      <ThemeCard>
        <ThemeFieldGroup
          label="مسببات الحساسية في الهيدر"
          hint="كل المسببات متاحة للاختيار — أيقونات صغيرة ثابتة في وسط أعلى المنيو"
        >
          <HeaderAllergenPicker
            value={header.headerAllergens}
            onChange={(ids) => onPatch({ headerAllergens: ids })}
          />
        </ThemeFieldGroup>
        <div className="mt-4 space-y-2">
          <ColorPickerField
            label="لون أيقونات الحساسية"
            value={header.headerAllergenColor || header.calorieTextColor || textColorFallback}
            onChange={(v) => onPatch({ headerAllergenColor: v })}
          />
          {header.headerAllergenColor && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onPatch({ headerAllergenColor: undefined })}
            >
              إعادة لون الأيقونات للافتراضي
            </Button>
          )}
        </div>
      </ThemeCard>

      <AdvancedCollapsible title="إعدادات متقدمة — إفصاح السعرات">
        <ColorPickerField
          label="لون نص إفصاح السعرات"
          value={header.calorieTextColor || textColorFallback}
          onChange={(v) => onPatch({ calorieTextColor: v })}
        />
        {header.calorieTextColor && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onPatch({ calorieTextColor: undefined })}>
            إعادة اللون الافتراضي
          </Button>
        )}
      </AdvancedCollapsible>
    </ThemeSectionPanel>
  );
}

function HeaderAllergenPicker({
  value,
  onChange,
}: {
  value?: string[];
  onChange: (ids: string[]) => void;
}) {
  const selected = resolveHeaderAllergenIds(value);
  const options = getHeaderAllergenOptions();

  const toggle = (id: string) => {
    const next = selected.includes(id)
      ? selected.filter((v) => v !== id)
      : [...selected, id];
    onChange(resolveHeaderAllergenIds(next));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <ToggleChip
          label="تحديد الكل"
          checked={selected.length === HEADER_ALLERGEN_IDS.length}
          onChange={() => onChange([...HEADER_ALLERGEN_IDS])}
        />
        <ToggleChip
          label="إخفاء الكل"
          checked={selected.length === 0}
          onChange={() => onChange([])}
        />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {options.map(({ id, labelAr, labelEn, Icon }) => {
          const on = selected.includes(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => toggle(id)}
              className={cn(
                "relative flex items-center gap-2 rounded-xl border-2 px-2.5 py-2 text-right transition-all touch-manipulation",
                on
                  ? "border-accent bg-accent/15 shadow-sm"
                  : "border-border bg-card hover:border-accent/40",
              )}
              aria-pressed={on}
            >
              {on && (
                <span className="absolute top-1.5 left-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-accent-foreground">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              )}
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                  on ? "bg-accent/25 text-primary" : "bg-secondary text-muted-foreground",
                )}
              >
                <Icon className="h-4 w-4" strokeWidth={2} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-bold text-primary">{labelAr}</span>
                <span className="block truncate text-[10px] text-muted-foreground" dir="ltr">
                  {labelEn}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ColorsSection({
  title,
  description,
  palette,
  onChange,
}: {
  title: string;
  description: string;
  palette: { bgColor: string; textColor: string; accentColor: string };
  onChange: (patch: Partial<typeof palette>) => void;
}) {
  const fields = [
    {
      key: "bgColor" as const,
      label: "الخلفية",
      hint: "لون خلفية شاشة المنيو",
      value: palette.bgColor,
    },
    {
      key: "textColor" as const,
      label: "النص",
      hint: "العناوين والنصوص الأساسية",
      value: palette.textColor,
    },
    {
      key: "accentColor" as const,
      label: "مميّز",
      hint: "التمييز والعناصر النشطة",
      value: palette.accentColor,
    },
  ];

  return (
    <ThemeSectionPanel title={title} description={description}>
      <ThemeCard>
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-primary">
          <Palette className="h-4 w-4" />
          ألوان الثيم
        </div>

        <div
          className="mb-5 overflow-hidden rounded-2xl border border-border/80"
          style={{ background: palette.bgColor, color: palette.textColor }}
          aria-hidden
        >
          <div className="border-b border-black/10 px-4 py-3">
            <p className="text-[11px] font-semibold opacity-60">معاينة سريعة</p>
            <p className="font-display text-lg font-black">منيو المنتجات</p>
          </div>
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span
              className="rounded-full px-3 py-1 text-xs font-bold text-white shadow-sm"
              style={{ background: palette.accentColor }}
            >
              مميّز
            </span>
            <span className="text-sm font-bold opacity-80">12 ر.س</span>
          </div>
        </div>

        <div className="grid gap-3 grid-cols-1 sm:grid-cols-3">
          {fields.map((field) => (
            <ColorPickerField
              key={field.key}
              label={field.label}
              hint={field.hint}
              value={field.value}
              onChange={(v) => onChange({ [field.key]: v })}
            />
          ))}
        </div>
      </ThemeCard>
    </ThemeSectionPanel>
  );
}

function CardsSection({
  title,
  description,
  palette,
  onPaletteChange,
  onBgUpload,
}: {
  title: string;
  description: string;
  palette: { cardColor?: string; bgImage?: string };
  onPaletteChange: (patch: Partial<typeof palette>) => void;
  onBgUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <ThemeSectionPanel title={title} description={description}>
      <ThemeCard>
        <ColorPickerField
          label="لون البطاقات"
          value={palette.cardColor || "#ededed"}
          onChange={(v) => onPaletteChange({ cardColor: v })}
        />
      </ThemeCard>
      <ThemeCard>
        <ImageUploadField
          label="صورة خلفية المنيو"
          description="اختياري — تغطي خلفية الشاشة بالكامل"
          previewUrl={palette.bgImage}
          aspectClass="aspect-video"
          onUpload={onBgUpload}
          onClear={palette.bgImage ? () => onPaletteChange({ bgImage: undefined }) : undefined}
        />
      </ThemeCard>
    </ThemeSectionPanel>
  );
}

function FeaturedSection({
  title,
  description,
  options,
  value,
  onChange,
}: {
  title: string;
  description: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <ThemeSectionPanel title={title} description={description}>
      <ThemeCard>
        <ThemeFieldGroup label="الاختيار" hint="اتركه فارغاً لعدم إبراز عنصر">
          <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm touch-manipulation"
          >
            <option value="">— لا يوجد —</option>
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </ThemeFieldGroup>
      </ThemeCard>
    </ThemeSectionPanel>
  );
}

export default Theme;
