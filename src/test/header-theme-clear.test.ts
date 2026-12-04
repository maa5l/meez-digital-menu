import { beforeEach, describe, expect, it, vi } from "vitest";
import type { VenueData } from "@/types/venue";
import { defaultMenuSettings } from "@/lib/mockData";
import { sanitizeImageUrl } from "@/security/sanitize";
import { getProductsHeaderCustomization } from "@/lib/menu-header-settings";
import { migrateMenuSettings } from "@/lib/menu-palette";
import { menuSettingsSchema } from "@/validations/menu-settings.schema";
import { parseVenueDataSafe } from "@/lib/venue-schema";
import { setLocalJson } from "@/security/storage";
import { STORAGE_KEYS } from "@/constants/storage";
import { VENUE_REMOTE_UPDATED_PREFIX } from "@/config/venue-sync";
import { TRIAL_SUBSCRIPTION } from "@/lib/venue-store";

const fetchVenueUpdatedAtForOwner = vi.fn();
const fetchVenueFromDatabase = vi.fn();
const saveVenueToDatabase = vi.fn();
const fetchVenueUpdatedAtForDevice = vi.fn();
const fetchVenueForDeviceFromDatabase = vi.fn();

vi.mock("@/services/venue/venue-supabase.service", () => ({
  shouldUseVenueDatabase: () => true,
  fetchVenueUpdatedAtForOwner: (...args: unknown[]) => fetchVenueUpdatedAtForOwner(...args),
  fetchVenueFromDatabase: (...args: unknown[]) => fetchVenueFromDatabase(...args),
  saveVenueToDatabase: (...args: unknown[]) => saveVenueToDatabase(...args),
  fetchVenueUpdatedAtForDevice: (...args: unknown[]) => fetchVenueUpdatedAtForDevice(...args),
  fetchVenueForDeviceFromDatabase: (...args: unknown[]) =>
    fetchVenueForDeviceFromDatabase(...args),
  invalidateOwnerVenueCache: vi.fn(),
  invalidateDeviceVenueCache: vi.fn(),
}));

vi.mock("@/lib/venue-idb", () => ({
  idbGetVenue: vi.fn(async () => null),
  idbSetVenue: vi.fn(async () => undefined),
}));

const TINY_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

function baseVenue(overrides: Partial<VenueData> = {}): VenueData {
  const now = "2026-12-05T00:00:00.000Z";
  return {
    version: 1,
    createdAt: now,
    updatedAt: now,
    categories: [{ id: "c1", name: "مشروبات", nameEn: "Drinks", sortOrder: 0 }],
    products: [
      {
        id: "p1",
        categoryId: "c1",
        name: "فلات وايت",
        nameEn: "Flat White",
        description: "test",
        price: 18,
        calories: 100,
        sortOrder: 0,
        imageLandscape: TINY_PNG,
      },
    ],
    crops: [],
    devices: [],
    menuSettings: {
      ...defaultMenuSettings,
      logoImage: "data:image/png;base64,CLOUDLOGO",
      headerImage: "data:image/png;base64,HEADER",
      headerBgColor: "#112233",
      cropsHeader: {
        logoImage: "data:image/png;base64,CROPSLOGO",
        headerImage: "data:image/png;base64,CROPSHEADER",
      },
    },
    subscription: { ...TRIAL_SUBSCRIPTION },
    ...overrides,
  };
}

describe("explicit theme clear with empty string", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
    fetchVenueUpdatedAtForOwner.mockReset();
    fetchVenueFromDatabase.mockReset();
    saveVenueToDatabase.mockReset();
    fetchVenueUpdatedAtForDevice.mockReset();
    fetchVenueForDeviceFromDatabase.mockReset();
    saveVenueToDatabase.mockResolvedValue(undefined);
  });

  it('keeps "" through sanitize, schema, migrate, and normalize', () => {
    expect(sanitizeImageUrl("")).toBe("");
    const migrated = migrateMenuSettings({
      ...defaultMenuSettings,
      logoImage: "",
      headerImage: "data:image/png;base64,HEADER",
      cropsHeader: { logoImage: "", headerImage: "data:image/png;base64,CROPSHEADER" },
    });
    expect(migrated.logoImage).toBe("");
    expect(migrated.headerImage).toBe("data:image/png;base64,HEADER");
    expect(migrated.cropsHeader?.logoImage).toBe("");

    const parsed = menuSettingsSchema.safeParse(migrated);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.logoImage).toBe("");
      expect(parsed.data.headerImage).toBe("data:image/png;base64,HEADER");
    }

    const header = getProductsHeaderCustomization(migrated);
    expect(header.logoImage).toBe("");
    expect(header.headerImage).toBe("data:image/png;base64,HEADER");

    const normalized = parseVenueDataSafe(
      baseVenue({
        menuSettings: migrated,
      }),
    );
    expect(normalized.menuSettings.logoImage).toBe("");
    expect(normalized.menuSettings.headerImage).toBe("data:image/png;base64,HEADER");
  });

  it("does not restore cleared logo from cloud when local is newer", async () => {
    const { mergeMissingHeaderTheme, pullVenueFromCloudDetailed } = await import("@/lib/venue-store");

    const userId = "owner-clear-logo";
    const remote = baseVenue({
      updatedAt: "2026-12-05T10:00:00.000Z",
    });
    const local = baseVenue({
      updatedAt: "2026-12-05T12:00:00.000Z",
      menuSettings: {
        ...remote.menuSettings,
        logoImage: "",
        headerImage: "data:image/png;base64,HEADER",
        cropsHeader: {
          ...remote.menuSettings.cropsHeader,
          logoImage: "",
          headerImage: "data:image/png;base64,CROPSHEADER",
        },
      },
    });

    const merged = mergeMissingHeaderTheme(local, remote);
    expect(merged.menuSettings.logoImage).toBe("");
    expect(merged.menuSettings.headerImage).toBe("data:image/png;base64,HEADER");
    expect(merged.menuSettings.cropsHeader?.logoImage).toBe("");
    expect(merged.menuSettings.cropsHeader?.headerImage).toBe("data:image/png;base64,CROPSHEADER");

    setLocalJson(`meez:venue:${userId}`, local);
    fetchVenueUpdatedAtForOwner.mockResolvedValue("2026-12-05T10:00:00.000Z");
    fetchVenueFromDatabase.mockResolvedValue(remote);

    const outcome = await pullVenueFromCloudDetailed(userId, true);
    expect(outcome.venue.menuSettings.logoImage).toBe("");
    expect(outcome.venue.menuSettings.headerImage).toBe("data:image/png;base64,HEADER");
    expect(outcome.venue.menuSettings.cropsHeader?.logoImage).toBe("");

    await vi.waitFor(() => {
      expect(saveVenueToDatabase).toHaveBeenCalled();
    });
    const uploaded = saveVenueToDatabase.mock.calls.at(-1)?.[1] as VenueData;
    expect(uploaded.menuSettings.logoImage).toBe("");
    expect(uploaded.menuSettings.headerImage).toBe("data:image/png;base64,HEADER");
    expect(uploaded.menuSettings.cropsHeader?.logoImage).toBe("");
  });

  it("keeps cleared logo after pull failure / offline sync attempt", async () => {
    const { pullVenueFromCloudDetailed } = await import("@/lib/venue-store");
    const userId = "owner-offline-clear";
    const local = baseVenue({
      updatedAt: "2026-12-05T13:00:00.000Z",
      menuSettings: {
        ...defaultMenuSettings,
        logoImage: "",
        headerImage: "data:image/png;base64,HEADER",
      },
    });
    setLocalJson(`meez:venue:${userId}`, local);

    fetchVenueUpdatedAtForOwner.mockRejectedValue(new Error("Failed to fetch"));
    saveVenueToDatabase.mockRejectedValue(new Error("network"));

    const outcome = await pullVenueFromCloudDetailed(userId, true);
    expect(outcome.pullFailed).toBe(true);
    expect(outcome.venue.menuSettings.logoImage).toBe("");
    expect(outcome.venue.menuSettings.headerImage).toBe("data:image/png;base64,HEADER");
  });
});

describe("kiosk stamp sync", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
    fetchVenueUpdatedAtForDevice.mockReset();
    fetchVenueForDeviceFromDatabase.mockReset();
  });

  it("does not call get_kiosk_venue when stamp is unchanged and cache is valid", async () => {
    const { syncVenueForDeviceIfStale } = await import("@/lib/venue-store");

    const code = "QM-TEST";
    const stamp = "2026-12-05T14:00:00.000Z";
    const venue = baseVenue({ updatedAt: stamp });
    setLocalJson(`${STORAGE_KEYS.DEVICE_VENUE_PREFIX}${code}`, {
      ownerUserId: "owner-kiosk",
      venue,
      syncedAt: stamp,
      remoteUpdatedAt: stamp,
    });
    setLocalJson(`${VENUE_REMOTE_UPDATED_PREFIX}device:${code}`, stamp);

    fetchVenueUpdatedAtForDevice.mockResolvedValue(stamp);

    const first = await syncVenueForDeviceIfStale(code, false);
    const second = await syncVenueForDeviceIfStale(code, false);

    expect(first.changed).toBe(false);
    expect(second.changed).toBe(false);
    expect(fetchVenueForDeviceFromDatabase).not.toHaveBeenCalled();
    expect(fetchVenueUpdatedAtForDevice).toHaveBeenCalledTimes(2);
  });

  it("fetches full venue when stamp changes after a price edit", async () => {
    const { syncVenueForDeviceIfStale } = await import("@/lib/venue-store");

    const code = "QM-PRICE";
    const oldStamp = "2026-12-05T14:00:00.000Z";
    const newStamp = "2026-12-05T15:00:00.000Z";
    const local = baseVenue({ updatedAt: oldStamp });
    const remote = baseVenue({
      updatedAt: newStamp,
      products: [{ ...local.products[0], price: 22 }],
    });

    setLocalJson(`${STORAGE_KEYS.DEVICE_VENUE_PREFIX}${code}`, {
      ownerUserId: "owner-kiosk",
      venue: local,
      syncedAt: oldStamp,
      remoteUpdatedAt: oldStamp,
    });
    setLocalJson(`${VENUE_REMOTE_UPDATED_PREFIX}device:${code}`, oldStamp);

    fetchVenueUpdatedAtForDevice.mockResolvedValue(newStamp);
    fetchVenueForDeviceFromDatabase.mockResolvedValue(remote);

    const result = await syncVenueForDeviceIfStale(code, false);
    expect(fetchVenueForDeviceFromDatabase).toHaveBeenCalledTimes(1);
    expect(result.changed).toBe(true);
    expect(result.venue.products[0]?.price).toBe(22);
  });
});
