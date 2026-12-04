import { beforeEach, describe, expect, it, vi } from "vitest";
import type { VenueData } from "@/types/venue";
import { defaultMenuSettings } from "@/lib/mockData";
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
    menuSettings: { ...defaultMenuSettings },
    subscription: { ...TRIAL_SUBSCRIPTION },
    ...overrides,
  };
}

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
