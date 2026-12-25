"use client";

import { operatingHours, sessionFor, sessionSpan } from "@/lib/sessions";
import { useAppStore } from "@/lib/store";
import type { SessionType } from "@/lib/types";

/**
 * The public landing page is server-rendered, but the session store lives in
 * the browser. These small client islands keep the advertised courier windows
 * tied to the same config the admin edits in `/admin/pengaturan`; the outlet's
 * own opening hours are fixed in `sessions.ts`.
 */

export function OperatingHoursText({ withWib = true }: { withWib?: boolean }) {
  const hours = operatingHours();
  return <>{withWib ? hours : hours.replace(" WIB", "")}</>;
}

export function SessionWindowText({
  type,
  withWib = false,
}: {
  type: SessionType;
  withWib?: boolean;
}) {
  const sessions = useAppStore((state) => state.sessions);
  const session = sessionFor(type, sessions);
  if (!session) return <>-</>;
  return (
    <>
      {sessionSpan(session)}
      {withWib ? " WIB" : ""}
    </>
  );
}
