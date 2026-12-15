"use client";

import { useEffect, type ReactNode } from "react";
import { PERSIST_KEY, useAppStore } from "@/lib/store";

/** Data that is shared between tabs. Session identity is deliberately local. */
const SYNCED_KEYS = [
  "users",
  "zones",
  "addresses",
  "orders",
  "sessions",
] as const;

function dataFingerprint(state: object): string {
  const record = state as Record<string, unknown>;
  return JSON.stringify(SYNCED_KEYS.map((key) => record[key] ?? null));
}

/**
 * Rehydrates the persisted demo store after mount, then follows writes made by
 * other tabs. The demo has no backend, so `storage` is the only cross-tab
 * channel; this keeps an open tracking page in step with an admin or driver
 * action without a manual reload.
 *
 * `currentUserId` and `driverOnline` are per-tab on purpose: two tabs may be
 * signed in as different roles, and syncing identity would kick the other tab
 * out or flip its offline mode.
 */
export function StoreProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const result = useAppStore.persist.rehydrate();
    Promise.resolve(result).finally(() => {
      useAppStore.getState().setHydrated(true);
    });

    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== PERSIST_KEY) return;

      const before = useAppStore.getState();
      const userId = before.currentUserId;
      const online = before.driverOnline;

      if (event.key === PERSIST_KEY && event.newValue) {
        try {
          const incoming = JSON.parse(event.newValue)?.state;
          if (
            incoming &&
            dataFingerprint(incoming) === dataFingerprint(before)
          ) {
            return;
          }
        } catch {
          return;
        }
      }

      Promise.resolve(useAppStore.persist.rehydrate()).finally(() => {
        useAppStore.setState({ currentUserId: userId, driverOnline: online });
      });
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return <>{children}</>;
}
