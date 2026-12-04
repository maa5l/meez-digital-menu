import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { VenueData } from "@/types/venue";
import {
  createEmptyVenueData,
  getCurrentUserId,
  isVenueEffectivelyEmpty,
  loadCurrentVenueData,
  loadVenueForDevice,
  mergeMissingHeaderTheme,
  syncVenueForDeviceIfStale,
} from "@/lib/venue-store";
import { mergeVenueWithPreviewDraft, THEME_PREVIEW_DRAFT_EVENT, THEME_PREVIEW_DRAFT_KEY, THEME_PREVIEW_VENUE_EVENT } from "@/lib/theme-preview-draft";
import { fetchDashboardPreviewVenue } from "@/services/core/platform-security";
import { fetchVenueFromDatabase, shouldUseVenueDatabase, invalidateDeviceVenueCache } from "@/services/venue/venue-supabase.service";
import { usesSupabaseAuth } from "@/config/env";
import { debounce, throttle } from "@/lib/throttle";
import { MENU_KIOSK_RESET_EVENT } from "@/lib/menu-kiosk";
import { isKioskMode } from "@/lib/kiosk-mode";
import { MENU_VENUE_POLL_MS } from "@/config/venue-sync";
import {
  classifyUserFacingError,
  type UserFacingError,
} from "@/lib/user-facing-errors";
import { logger } from "@/lib/logger";

const VENUE_UPDATED = "meez:venue-updated";
const AUTO_RETRY_MS = 8_000;

/** يتجاهل وقت الحفظ وبيانات الصور حتى لا تُعاد هوية المنيو عند تغيّر الختم فقط */
function venuePresentationKey(venue: VenueData): string {
  return JSON.stringify(venue, (key, value: unknown) => {
    if (key === "updatedAt" || key === "syncedAt") return undefined;
    if (typeof value === "string" && value.startsWith("data:image")) return value.length;
    return value;
  });
}

export type MenuVenueResult = VenueData & {
  isCatalogResolved: boolean;
  isSyncing: boolean;
  syncNotice: UserFacingError | null;
  syncError: UserFacingError | null;
};

function isMenuKioskContext(): boolean {
  if (typeof window === "undefined") return false;
  return isKioskMode(new URLSearchParams(window.location.search));
}

/** بيانات المنيو للعرض — polling + cache (RPC-only؛ لا Realtime على الجداول) */
export function useMenuVenue(
  deviceCode: string | null,
  isPreview: boolean,
  ready: boolean,
): MenuVenueResult {
  const load = useCallback(() => {
    if (!ready) return createEmptyVenueData();
    if (isPreview) return loadCurrentVenueData();
    if (deviceCode) return loadVenueForDevice(deviceCode);
    return createEmptyVenueData();
  }, [deviceCode, isPreview, ready]);

  const [venue, setVenue] = useState<VenueData>(load);
  const [isCatalogResolved, setIsCatalogResolved] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<UserFacingError | null>(null);
  const [syncError, setSyncError] = useState<UserFacingError | null>(null);
  const mountedRef = useRef(true);
  const catalogResolvedRef = useRef(false);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  const scheduleAutoRetry = useCallback((forceReload: () => void) => {
    if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    retryTimerRef.current = setTimeout(() => {
      if (mountedRef.current) forceReload();
    }, AUTO_RETRY_MS);
  }, []);

  const reloadFull = useCallback(
    async (force = false) => {
      if (!ready) {
        if (mountedRef.current) {
          setVenue(createEmptyVenueData());
          setIsCatalogResolved(false);
          catalogResolvedRef.current = false;
          setIsSyncing(false);
          setSyncNotice(null);
          setSyncError(null);
        }
        return;
      }

      setIsSyncing(true);
      if (!catalogResolvedRef.current) setSyncError(null);

      try {
        if (isPreview) {
          let next = loadCurrentVenueData();
          if (shouldUseVenueDatabase() && usesSupabaseAuth()) {
            const userId = getCurrentUserId();
            let fromRpc: VenueData | null = null;
            if (userId) {
              for (let attempt = 0; attempt < 2 && !fromRpc; attempt += 1) {
                try {
                  fromRpc = await fetchVenueFromDatabase(userId, true);
                } catch {
                  fromRpc = null;
                  await new Promise((resolve) => setTimeout(resolve, 700));
                }
              }
            }
            if (!fromRpc) fromRpc = await fetchDashboardPreviewVenue(true);
            if (fromRpc?.version === 1) {
              const rpcUpdated = fromRpc.updatedAt ?? "";
              const localUpdated = next.updatedAt ?? "";
              next =
                !localUpdated || rpcUpdated >= localUpdated
                  ? mergeMissingHeaderTheme(fromRpc, next)
                  : mergeMissingHeaderTheme(next, fromRpc);
            }
          }
          if (mountedRef.current) {
            setVenue(mergeVenueWithPreviewDraft(next));
            setSyncNotice(null);
          }
          return;
        }

        if (deviceCode && shouldUseVenueDatabase()) {
          // أول تحميل فقط يعرض الكاش. التحديث الدوري لا يستبدل الهوية بنسخة محلية ناقصة.
          if (!catalogResolvedRef.current) {
            const cached = loadVenueForDevice(deviceCode);
            if (mountedRef.current) setVenue(cached);
          }

          if (!navigator.onLine) {
            const offline = classifyUserFacingError(new Error("offline"), { online: false });
            if (mountedRef.current) {
              if (!catalogResolvedRef.current) setSyncError(offline);
              scheduleAutoRetry(() => void reloadFull(true));
            }
            return;
          }

          if (force) invalidateDeviceVenueCache(deviceCode);
          const { venue: fromCloud } = await syncVenueForDeviceIfStale(deviceCode, force);
          if (mountedRef.current) {
            setVenue((current) => {
              if (!catalogResolvedRef.current) return fromCloud;
              if (isVenueEffectivelyEmpty(fromCloud) && !isVenueEffectivelyEmpty(current)) {
                return current;
              }
              return venuePresentationKey(current) === venuePresentationKey(fromCloud)
                ? current
                : fromCloud;
            });
            setSyncNotice(null);
            setSyncError(null);
          }
          return;
        }

        if (mountedRef.current) setVenue(load());
      } catch (err) {
        const classified = classifyUserFacingError(err);
        logger.error("menu.venue_reload_failed", {
          message: err instanceof Error ? err.message : String(err),
          category: classified.category,
          logLabel: classified.logLabel,
        });
        if (mountedRef.current) {
          // بعد تحميل المنيو: فشل المزامنة لا يُظهر شاشة/بانر خطأ كل بضع ثوانٍ
          if (!catalogResolvedRef.current) setSyncError(classified);
          if (classified.autoRetry) scheduleAutoRetry(() => void reloadFull(true));
        }
      } finally {
        if (mountedRef.current) {
          setIsSyncing(false);
          if (!force) setSyncNotice(null);
        }
        if (mountedRef.current && ready) {
          setIsCatalogResolved(true);
          catalogResolvedRef.current = true;
        }
      }
    },
    [deviceCode, isPreview, ready, load, scheduleAutoRetry],
  );

  const reloadDebounced = useMemo(
    () =>
      debounce(
        (force?: boolean) => void reloadFull(Boolean(force)),
        isMenuKioskContext() ? 150 : 500,
      ),
    [reloadFull],
  );

  const reloadThrottled = useMemo(
    () => throttle(() => void reloadFull(false), isMenuKioskContext() ? 5_000 : 30_000),
    [reloadFull],
  );

  useEffect(() => {
    setIsCatalogResolved(false);
    void reloadFull(false);
  }, [reloadFull]);

  useEffect(() => {
    if (!ready) return;

    const applyPreviewDraft = () => {
      if (!isPreview || !mountedRef.current) return;
      setVenue((current) => mergeVenueWithPreviewDraft(current));
    };

    const applyPreviewDraftDebounced = debounce(applyPreviewDraft, 400);

    const onUpdate = () => reloadDebounced(false);

    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_PREVIEW_DRAFT_KEY) {
        if (isPreview) applyPreviewDraftDebounced();
        return;
      }
      onUpdate();
    };

    const onOnline = () => {
      setSyncError(null);
      void reloadFull(true);
    };

    const onPreviewMessage = (event: MessageEvent) => {
      if (!isPreview || event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; menuSettings?: VenueData["menuSettings"] } | null;
      if (!data?.type) return;
      if (data.type === THEME_PREVIEW_VENUE_EVENT && data.menuSettings) {
        const incoming = data.menuSettings;
        setVenue((current) =>
          mergeVenueWithPreviewDraft({
            ...current,
            menuSettings: {
              ...current.menuSettings,
              ...incoming,
              // سلسلة فارغة = حذف صريح؛ undefined فقط يُبقي الحالي
              logoImage:
                incoming.logoImage === ""
                  ? undefined
                  : incoming.logoImage || current.menuSettings.logoImage,
              headerImage:
                incoming.headerImage === ""
                  ? undefined
                  : incoming.headerImage || current.menuSettings.headerImage,
              featuredImage:
                incoming.featuredImage === ""
                  ? undefined
                  : incoming.featuredImage || current.menuSettings.featuredImage,
              headerBgColor:
                incoming.headerBgColor === ""
                  ? undefined
                  : incoming.headerBgColor || current.menuSettings.headerBgColor,
              headerTextColor:
                incoming.headerTextColor === ""
                  ? undefined
                  : incoming.headerTextColor || current.menuSettings.headerTextColor,
              logoSide: incoming.logoSide || current.menuSettings.logoSide,
            },
          }),
        );
        return;
      }
      if (data.type !== THEME_PREVIEW_DRAFT_EVENT) return;
      applyPreviewDraft();
    };

    window.addEventListener(VENUE_UPDATED, onUpdate);
    window.addEventListener("storage", onStorage);
    window.addEventListener("message", onPreviewMessage);
    window.addEventListener(THEME_PREVIEW_DRAFT_EVENT, applyPreviewDraftDebounced);
    window.addEventListener("online", onOnline);

    const onVisible = () => {
      if (!document.hidden) reloadThrottled();
    };
    document.addEventListener("visibilitychange", onVisible);

    // Soft refresh من التطبيق (دوري وعند العودة للواجهة) = فحص الختم، وسحب المنيو كاملاً فقط إذا تغيّر.
    // لا تستخدم reloadFull(true) هنا: السحب القسري محصور بعودة الاتصال وإعادة المحاولة.
    const onKioskReset = () => void reloadFull(false);
    window.addEventListener(MENU_KIOSK_RESET_EVENT, onKioskReset);

    const pollMs =
      !isPreview && deviceCode && shouldUseVenueDatabase()
        ? MENU_VENUE_POLL_MS
        : 0;
    const pollId =
      pollMs > 0
        ? window.setInterval(() => {
            if (!document.hidden) void reloadFull(false);
          }, pollMs)
        : undefined;

    return () => {
      window.removeEventListener(VENUE_UPDATED, onUpdate);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("message", onPreviewMessage);
      window.removeEventListener(THEME_PREVIEW_DRAFT_EVENT, applyPreviewDraftDebounced);
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(MENU_KIOSK_RESET_EVENT, onKioskReset);
      if (pollId != null) window.clearInterval(pollId);
    };
  }, [ready, reloadDebounced, reloadThrottled, reloadFull, isPreview, deviceCode]);

  return {
    ...venue,
    isCatalogResolved,
    isSyncing,
    syncNotice,
    syncError,
  };
}
