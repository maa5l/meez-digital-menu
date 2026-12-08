import { useEffect, useRef, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import TemplateProductsFeatured from "@/components/menu/TemplateProductsFeatured";
import TemplateProductsDetail from "@/components/menu/TemplateProductsDetail";
import CropsTemplateMolo from "@/components/menu/CropsTemplateMolo";
import CropsTemplatePureShelf from "@/components/menu/CropsTemplatePureShelf";
import MenuEmptyState from "@/components/menu/MenuEmptyState";
import MenuLoadingSplash from "@/components/menu/MenuLoadingSplash";
import { MenuErrorBoundary } from "@/components/menu/MenuErrorBoundary";
import { MenuSyncBanner } from "@/components/menu/MenuSyncBanner";
import { KioskSubscriptionBlocked } from "@/components/subscription/KioskSubscriptionBlocked";
import { useMenuVenue, type MenuVenueResult } from "@/hooks/useMenuVenue";
import { HEADER_LAYOUT_FIXTURE } from "@/lib/header-layout-fixture";
import { useOrderedCatalog } from "@/hooks/useOrderedCatalog";
import { getDeviceMenuType, getDeviceMenuTypeAsync, setDeviceMenuType as persistDeviceMenuType } from "@/lib/venue-store";
import { normalizeMenuCatalogType, resolveMenuDisplayType } from "@/lib/menu-display-type";
import {
  getPendingDeviceCode,
  rotatePendingDeviceCode,
  setPendingDeviceCode,
} from "@/services/device/activation";
import { MENU_KIOSK_GATE_REFRESH_EVENT } from "@/lib/menu-kiosk";
import {
  evaluateKioskGate,
  KIOSK_SUBSCRIPTION_POLL_MS,
  type KioskGateResult,
} from "@/services/device/kiosk-access";
import { shouldUseVenueDatabase } from "@/services/venue/venue-supabase.service";
import { normalizeDeviceCodeParam } from "@/lib/device-pairing";
import { ROUTES } from "@/config/app";
import { useMenuLang, MenuLangProvider } from "@/context/MenuLangContext";
import { getMenuUi } from "@/lib/menu-i18n";
import { getMenuScreenPalette, palettePageStyle, type MenuPalette } from "@/lib/menu-palette";
import { isKioskMode } from "@/lib/kiosk-mode";
import { postKioskReady } from "@/lib/kiosk-bridge";
import { throttle } from "@/lib/throttle";

/**
 * شاشة عرض المنيو — التفعيل + الاشتراك يُفرضان من الخادم (check_kiosk_access).
 */
const MenuDisplay = () => {
  const [params] = useSearchParams();
  const typeParam = params.get("type");
  const tplOverride = params.get("tpl");
  const wantsPreview = params.get("preview") === "1" || !!tplOverride;
  const localFixture = params.get("fixture") === "header" ? HEADER_LAYOUT_FIXTURE : null;
  const codeFromParam = normalizeDeviceCodeParam(params.get("code"));
  const kioskMode = isKioskMode(params);

  const [code] = useState(() => {
    if (codeFromParam) {
      setPendingDeviceCode(codeFromParam);
      return codeFromParam;
    }
    return getPendingDeviceCode() ?? "";
  });

  const isPreview = wantsPreview || localFixture != null;

  const [gate, setGate] = useState<KioskGateResult>({
    allowed: false,
    registered: false,
    registrationStatus: "checking",
  });

  const [deviceMenuType, setDeviceMenuType] = useState<"products" | "crops" | null>(() =>
    isPreview || !code ? null : getDeviceMenuType(code),
  );

  const type = resolveMenuDisplayType({
    isPreview,
    typeParam,
    deviceMenuType,
    gateMenuType: gate.menu_type,
  });

  useEffect(() => {
    if (isPreview || typeParam === "crops" || typeParam === "products" || !code) return;
    void getDeviceMenuTypeAsync(code).then((resolved) => {
      if (!resolved) return;
      setDeviceMenuType(resolved);
    });
  }, [code, typeParam, isPreview]);

  useEffect(() => {
    if (isPreview || !code) return;
    const fromGate = normalizeMenuCatalogType(gate.menu_type);
    if (!fromGate) return;
    setDeviceMenuType(fromGate);
    persistDeviceMenuType(code, fromGate);
  }, [code, gate.menu_type, isPreview]);

  const wasAllowedRef = useRef(false);

  useEffect(() => {
    if (gate.allowed && gate.registered) {
      wasAllowedRef.current = true;
    }
  }, [gate.allowed, gate.registered]);

  useEffect(() => {
    if (isPreview || kioskMode || !code) return;
    // تدوير الرمز فقط عند فصل صريح من لوحة التحكم
    if (
      wasAllowedRef.current &&
      (gate.reason === "device_inactive" || gate.reason === "device_not_registered")
    ) {
      rotatePendingDeviceCode();
      wasAllowedRef.current = false;
    }
  }, [gate.reason, gate.registered, isPreview, kioskMode, code]);

  useEffect(() => {
    if (isPreview || !code) return;

    let cancelled = false;

    const verify = async (silent = false) => {
      if (!silent) {
        setGate((g) => ({ ...g, registrationStatus: "checking" }));
      }
      const result = await evaluateKioskGate(code);
      if (cancelled) return;
      setGate((prev) => {
        if (
          result.reason === "rate_limited" &&
          (prev.allowed || prev.registrationStatus === "registered")
        ) {
          return prev;
        }
        if (
          result.reason === "check_failed" &&
          (prev.allowed || prev.registrationStatus === "registered")
        ) {
          return prev;
        }
        if (
          result.reason === "invalid_response" &&
          (prev.allowed || prev.registrationStatus === "registered")
        ) {
          return prev;
        }
        // لا تسقط الجلسة على فشل عابر أثناء كون الجهاز مفعّلًا
        if (
          prev.allowed &&
          prev.registered &&
          !result.registered &&
          result.reason !== "device_inactive" &&
          result.reason !== "device_not_registered"
        ) {
          return prev;
        }
        return result;
      });
    };

    void verify(false);

    const verifyThrottled = throttle(() => void verify(true), kioskMode ? 8_000 : 30_000);

    const pollMs = shouldUseVenueDatabase() ? KIOSK_SUBSCRIPTION_POLL_MS : 0;
    const pollId =
      pollMs > 0
        ? window.setInterval(() => {
            // صامت دائماً — لا شاشة «جاري التحقق» كل دقيقة
            if (!document.hidden && !cancelled) void verify(true);
          }, pollMs)
        : undefined;

    const onVisible = () => {
      if (!document.hidden && !cancelled) verifyThrottled();
    };
    document.addEventListener("visibilitychange", onVisible);

    const onGateRefresh = () => {
      if (!cancelled) void verify(true);
    };
    window.addEventListener(MENU_KIOSK_GATE_REFRESH_EVENT, onGateRefresh);

    return () => {
      cancelled = true;
      if (pollId != null) window.clearInterval(pollId);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(MENU_KIOSK_GATE_REFRESH_EVENT, onGateRefresh);
    };
  }, [code, isPreview, kioskMode]);

  const venueReady = isPreview || gate.allowed;
  const venue = useMenuVenue(
    isPreview ? null : venueReady ? code : null,
    isPreview,
    venueReady,
    localFixture,
  );

  if (!isPreview && !code) {
    if (kioskMode) {
      return (
        <KioskSubscriptionBlocked
          code=""
          check={{ allowed: false, registered: false, reason: "device_not_registered" }}
          registrationStatus="not_registered"
          kioskMode
        />
      );
    }
    return <Navigate to={ROUTES.pair} replace />;
  }

  if (!isPreview && gate.registrationStatus === "checking") {
    return (
      <KioskSubscriptionBlocked
        code={code}
        check={gate}
        registrationStatus="checking"
        kioskMode={kioskMode}
      />
    );
  }

  if (!isPreview && (!gate.registered || gate.reason === "device_inactive")) {
    if (kioskMode) {
      return (
        <KioskSubscriptionBlocked
          code={code}
          check={gate}
          registrationStatus="not_registered"
          kioskMode
        />
      );
    }
    return <Navigate to={ROUTES.pair} replace />;
  }

  if (!isPreview && gate.registered && !gate.allowed) {
    return <KioskSubscriptionBlocked code={code} check={gate} kioskMode={kioskMode} />;
  }
  const settings = venue.menuSettings;
  const cropsTpl =
    tplOverride === "pureshelf" || tplOverride === "molo"
      ? tplOverride
      : settings.cropsTemplate;

  const productsEmpty = venue.products.length === 0;
  const cropsEmpty = venue.crops.length === 0;
  const pagePalette = getMenuScreenPalette(settings, type);

  const showGraceBanner =
    !isPreview &&
    (gate.access?.status === "grace_period" ||
      gate.subscription_status === "grace_period");

  return (
    <MenuErrorBoundary>
      <MenuLangProvider>
        <MenuDisplayShell
          type={type}
          settings={settings}
          cropsTpl={cropsTpl}
          productsEmpty={productsEmpty}
          cropsEmpty={cropsEmpty}
          pagePalette={pagePalette}
          showGraceBanner={showGraceBanner}
          venue={venue}
          kioskMode={kioskMode}
        />
      </MenuLangProvider>
    </MenuErrorBoundary>
  );
};

type MenuDisplayShellProps = {
  type: "products" | "crops";
  settings: MenuVenueResult["menuSettings"];
  cropsTpl: string | undefined;
  productsEmpty: boolean;
  cropsEmpty: boolean;
  pagePalette: MenuPalette;
  showGraceBanner: boolean;
  venue: MenuVenueResult;
  kioskMode: boolean;
};

const MenuDisplayShell = ({
  type,
  settings,
  cropsTpl,
  productsEmpty,
  cropsEmpty,
  pagePalette,
  showGraceBanner,
  venue,
  kioskMode,
}: MenuDisplayShellProps) => {
  const { lang } = useMenuLang();
  const ui = getMenuUi(lang);

  const orderedProducts = useOrderedCatalog(venue.products, settings.productsOrderMode);
  const orderedCrops = useOrderedCatalog(venue.crops, settings.cropsOrderMode);
  const orderedCategories = useOrderedCatalog(venue.categories, "manual");

  const catalogEmpty = type === "crops" ? cropsEmpty : productsEmpty;
  /** أثناء الاتصال: لا تُظهر الفراغ أبدًا — سبلاش أو الكاش المحلي إن وُجد */
  const showLoadingSplash = !venue.isCatalogResolved && catalogEmpty;
  const showEmptyState = venue.isCatalogResolved && catalogEmpty;

  // Shell handshake: only after catalog resolved + first paint
  useEffect(() => {
    if (!kioskMode || !venue.isCatalogResolved) return;

    let cancelled = false;
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (cancelled) return;
        postKioskReady({ empty: catalogEmpty });
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [kioskMode, venue.isCatalogResolved, catalogEmpty, type]);

  useEffect(() => {
    const previousBody = document.body.style.background;
    const previousRoot = document.documentElement.style.background;
    document.body.style.background = pagePalette.bgColor;
    document.documentElement.style.background = pagePalette.bgColor;
    return () => {
      document.body.style.background = previousBody;
      document.documentElement.style.background = previousRoot;
    };
  }, [pagePalette.bgColor]);

  return (
    <div
      className="menu-display-root relative h-screen overflow-hidden flex flex-col"
      dir={lang === "ar" ? "rtl" : "ltr"}
      style={palettePageStyle(pagePalette)}
    >
      <MenuSyncBanner syncing={venue.isSyncing} notice={venue.syncNotice} error={venue.syncError} />
      {showGraceBanner && (
        <div
          className="shrink-0 px-4 py-2 text-center text-sm font-semibold bg-amber-500/90 text-primary"
          role="status"
        >
          {ui.gracePeriodBanner}
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-hidden">
        {showLoadingSplash ? (
          <MenuLoadingSplash />
        ) : type === "crops" ? (
          showEmptyState ? (
            <MenuEmptyState settings={settings} type="crops" />
          ) : cropsTpl === "molo" ? (
            <CropsTemplateMolo settings={settings} crops={orderedCrops} />
          ) : (
            <CropsTemplatePureShelf settings={settings} crops={orderedCrops} />
          )
        ) : showEmptyState ? (
          <MenuEmptyState settings={settings} type="products" />
        ) : settings.productTemplate === "detail" ? (
          <TemplateProductsDetail
            settings={settings}
            categories={orderedCategories}
            products={orderedProducts}
          />
        ) : (
          <TemplateProductsFeatured
            settings={settings}
            categories={orderedCategories}
            products={orderedProducts}
          />
        )}
      </div>
    </div>
  );
};

export default MenuDisplay;
