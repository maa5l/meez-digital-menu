import { createEmptyVenueData } from "@/lib/venue-store";
import type { VenueData } from "@/types/venue";

/** منيو محلي للمعاينة فقط — لا يُحفظ ولا يُرسل إلى أي خادم. */
export const HEADER_LAYOUT_FIXTURE: VenueData = {
  ...createEmptyVenueData(),
  categories: [
    { id: "hot", name: "ساخن", nameEn: "Hot", sortOrder: 1 },
    { id: "cold", name: "بارد", nameEn: "Cold", sortOrder: 2 },
  ],
  products: [
    {
      id: "espresso",
      categoryId: "hot",
      name: "إسبريسو",
      nameEn: "Espresso",
      description: "قهوة مركزة",
      descriptionEn: "Concentrated coffee",
      price: 12,
      calories: 5,
      sortOrder: 1,
    },
    {
      id: "latte",
      categoryId: "cold",
      name: "آيس لاتيه",
      nameEn: "Iced latte",
      description: "حليب وقهوة",
      descriptionEn: "Milk and coffee",
      price: 16,
      calories: 120,
      sortOrder: 2,
    },
  ],
  menuSettings: {
    ...createEmptyVenueData().menuSettings,
    showLanguageToggle: true,
    autoHideHeaderOnScroll: false,
  },
};
