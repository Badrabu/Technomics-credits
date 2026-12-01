import { useEffect, useState } from "react";
import { formatUpdateStatusChip } from "../lib/updateStatus";

/** Reads public/data/update_status.json. A missing file or a not-yet-run placeholder shows nothing. */
export function useUpdateStatus(): string | null {
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const rawBase = import.meta.env.BASE_URL || "/";
    const basePrefix = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
    fetch(`${basePrefix}data/update_status.json`, { cache: "no-cache", signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((json: unknown) => {
        if (!controller.signal.aborted) setLabel(formatUpdateStatusChip(json));
      })
      .catch(() => {
        if (!controller.signal.aborted) setLabel(null);
      });
    return () => controller.abort();
  }, []);
  return label;
}
