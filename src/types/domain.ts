export type Category = {
  id: string;
  name: string;
  nameEn?: string;
  /** @deprecated لم يعد يُستخدم في الواجهة */
  icon?: string;
  /** رقم الترتيب اليدوي (أصغر = أولاً) — 1 ثم 2 ثم 3 */
  sortOrder?: number;
};

export type CropBrewingInfo = {
  method?: string;
  methodEn?: string;
  waterTemp?: string;
  ratio?: string;
  grindSize?: string;
  grindSizeEn?: string;
  brewTime?: string;
};

export type CropInfo = {
  beanName: string;
  country: string;
  process: string;
  variety: string;
  altitude: string;
  notes: string;
};

export type Product = {
  id: string;
  categoryId: string;
  name: string;
  nameEn?: string;
  description: string;
  descriptionEn?: string;
  price: number;
  calories: number;
  /** @deprecated — يُرحَّل إلى imageLandscape */
  image?: string;
  /** صورة عرضية — بطاقات المنيو والمعاينة الكاملة */
  imageLandscape?: string;
  /** صورة عمودية — تفاصيل المنتج */
  imagePortrait?: string;
  allergens?: string;
  allergensEn?: string;
  /** شارة زاوية — نص ولون يحددهما العميل */
  badgeText?: string;
  badgeTextEn?: string;
  badgeColor?: string;
  /** ربط بمحصول من قائمة المحاصيل */
  cropId?: string;
  cropInfo?: CropInfo;
  /** رقم الترتيب اليدوي (أصغر = أولاً) — يُستخدم عند productsOrderMode = manual */
  sortOrder?: number;
};

export type Device = {
  id: string;
  name: string;
  code: string;
  lastActive: string;
  status: "active" | "inactive";
  /** نوع المنيو على هذه الشاشة */
  menuType?: "products" | "crops";
};

export type ProductTemplate = "featured" | "detail";
export type CropsTemplate = "molo" | "pureshelf";
/** ترتيب العرض في المنيو: يدوي برقم أو عشوائي */
export type CatalogOrderMode = "manual" | "random";

/** حجم نص المنيو. الصغير = المقاس الحالي */
export type MenuTextSize = "small" | "large";

/** ألوان منيو — منتجات أو محاصيل */
export type MenuPalette = {
  bgColor: string;
  textColor: string;
  accentColor: string;
  cardColor?: string;
  bgImage?: string;
};

/** تخصيص هيدر منيو (منتجات أو محاصيل) */
export type MenuHeaderCustomization = {
  featuredTitle?: string;
  featuredSubtitle?: string;
  featuredImage?: string;
  headerImage?: string;
  /** عرض÷ارتفاع — لضبط ارتفاع الهيدر حسب مقاس البانر المرفوع */
  headerImageAspectRatio?: number;
  headerBgColor?: string;
  headerTextColor?: string;
  logoImage?: string;
  /**
   * موضع الشعار على الشاشة (يسار/يمين) — ثابت ولا يتأثر بتبديل اللغة.
   * افتراضي: right
   */
  logoSide?: "left" | "right";
  calorieTextColor?: string;
  /**
   * مسببات الحساسية الظاهرة في وسط الهيدر.
   * undefined = الكل؛ [] = إخفاء الأسطورة.
   */
  headerAllergens?: string[];
  /** لون أيقونات أسطورة الحساسية في الهيدر (اختياري) */
  headerAllergenColor?: string;
  showLanguageToggle?: boolean;
  /** true (افتراضي) = يختفي الهيدر عند التمرير للأسفل */
  autoHideHeaderOnScroll?: boolean;
  /** إخفاء بانر/عنوان الهيدر — الشعار وإفصاح السعرات يبقيان */
  hideHeader?: boolean;
};

export type MenuSettings = {
  productTemplate: ProductTemplate;
  cropsTemplate: CropsTemplate;
  /** ترتيب منتجات المنيو: يدوي (sortOrder) أو عشوائي */
  productsOrderMode?: CatalogOrderMode;
  /** ترتيب محاصيل المنيو: يدوي (sortOrder) أو عشوائي */
  cropsOrderMode?: CatalogOrderMode;
  /** حجم النص في المنيو. small = الحجم الحالي */
  menuTextSize?: MenuTextSize;
  /** ألوان منيو المنتجات */
  productsColors?: MenuPalette;
  /** ألوان منيو المحاصيل */
  cropsColors?: MenuPalette;
  /** هيدر منيو المحاصيل (منفصل عن المنتجات) */
  cropsHeader?: MenuHeaderCustomization;
  /** @deprecated — يُرحَّل إلى productsColors / cropsColors */
  bgColor?: string;
  /** @deprecated */
  textColor?: string;
  /** @deprecated */
  accentColor?: string;
  /** @deprecated */
  bgImage?: string;
  /** @deprecated */
  cardColor?: string;
  showBurnBar: boolean;
  featuredProductId?: string;
  featuredCropId?: string;
  featuredTitle?: string;
  featuredSubtitle?: string;
  featuredImage?: string;
  /** تخصيص الهيدر */
  headerBgColor?: string;
  headerTextColor?: string;
  logoImage?: string;
  /** موضع الشعار — يسار/يمين ثابت (انظر MenuHeaderCustomization) */
  logoSide?: "left" | "right";
  /** صورة بانر الهيدر (فوق العنوان) */
  headerImage?: string;
  headerImageAspectRatio?: number;
  burnBarText?: string;
  burnBarTextEn?: string;
  showLanguageToggle?: boolean;
  /** لون نص وأيقونات إفصاح السعرات (اختياري) */
  calorieTextColor?: string;
  /** مسببات الحساسية في وسط هيدر المنتجات (انظر MenuHeaderCustomization) */
  headerAllergens?: string[];
  headerAllergenColor?: string;
};

export type AuthSession = {
  userId: string;
  email: string;
  role: "owner" | "staff";
  expiresAt: number;
};

export type Crop = {
  id: string;
  beanName: string;
  beanNameEn: string;
  country: string;
  countryEn: string;
  process: string;
  processEn: string;
  variety: string;
  varietyEn?: string;
  altitude: string;
  notes: string;
  notesEn: string;
  image?: string;
  /** صورة عرضية منفصلة (تفاصيل / بانر) */
  imageLandscape?: string;
  /** صورة عمودية منفصلة (تفاصيل) */
  imagePortrait?: string;
  cardColor?: string;
  textColor?: string;
  bgType?: "color" | "gradient" | "image";
  gradientColors?: string[];
  /** حقول اختيارية — كتالوج القهوة المتخصصة */
  region?: string;
  regionEn?: string;
  farm?: string;
  farmEn?: string;
  producer?: string;
  producerEn?: string;
  roastLevel?: string;
  roastLevelEn?: string;
  roastDate?: string;
  description?: string;
  descriptionEn?: string;
  aroma?: string;
  aromaEn?: string;
  acidity?: string;
  acidityEn?: string;
  body?: string;
  bodyEn?: string;
  sweetness?: string;
  sweetnessEn?: string;
  brewing?: CropBrewingInfo;
  /** رقم الترتيب اليدوي (أصغر = أولاً) — يُستخدم عند cropsOrderMode = manual */
  sortOrder?: number;
};
