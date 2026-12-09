import { useEffect, useState } from "react";
import { getUpdateStatusDetails, type UpdateStatusDetails } from "../lib/updateStatus";

/** Reads public/data/update_status.json. A missing file or a not-yet-run placeholder returns null. */
export function useUpdateStatus(): UpdateStatusDetails | null {
  const [status, setStatus] = useState<UpdateStatusDetails | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const rawBase = import.meta.env.BASE_URL || "/";
    const basePrefix = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
    fetch(`${basePrefix}data/update_status.json`, { cache: "no-cache", signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((json: unknown) => {
        if (!controller.signal.aborted) setStatus(getUpdateStatusDetails(json));
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus(null);
      });
    return () => controller.abort();
  }, []);
  return status;
}
