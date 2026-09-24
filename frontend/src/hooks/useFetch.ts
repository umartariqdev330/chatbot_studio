"use client";

import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "@/services/api";

/**
 * Loads data once on mount and exposes loading/error state plus a manual reload.
 * `fetcher` must be stable (a module function or wrapped in useCallback).
 */
export function useFetch<T>(fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /** `showSpinner` is off for the initial load, which starts in the loading state. */
  const load = useCallback(
    async (showSpinner = true) => {
      if (showSpinner) setLoading(true);
      try {
        setData(await fetcher());
        setError(null);
      } catch (caught) {
        setError(errorMessage(caught));
      } finally {
        setLoading(false);
      }
    },
    [fetcher],
  );

  useEffect(() => {
    // Fetching on mount is the intent here; the loading state is set up front.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(false);
  }, [load]);

  return { data, loading, error, setData, setError, reload: load };
}
