import { useCallback, useEffect, useState } from "react";

const PREFIX = "levyous-list:";
const MAX_PER_ITEM = 9999;

type Quantities = Record<string, number>;

function read(scope: string): Quantities {
  try {
    const raw = window.localStorage.getItem(PREFIX + scope);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== "object") return {};
    const result: Quantities = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "number" && value > 0)
        result[key] = Math.min(Math.floor(value), MAX_PER_ITEM);
    }
    return result;
  } catch {
    return {};
  }
}

/**
 * A customer's list for one page: item id -> how many. It starts empty on the server and the first
 * paint (so the page matches), then fills in from this phone, so the list survives a refresh.
 */
export function useSavedList(scope: string) {
  const [quantities, setQuantities] = useState<Quantities>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setQuantities(read(scope));
    setLoaded(true);
  }, [scope]);

  useEffect(() => {
    if (!loaded) return;
    try {
      if (Object.keys(quantities).length === 0) window.localStorage.removeItem(PREFIX + scope);
      else window.localStorage.setItem(PREFIX + scope, JSON.stringify(quantities));
    } catch {
      // Storage can be blocked; the list still works until the page is closed.
    }
  }, [quantities, loaded, scope]);

  const setQuantity = useCallback((id: string, quantity: number) => {
    setQuantities((current) => {
      const next = { ...current };
      if (!Number.isFinite(quantity) || quantity <= 0) delete next[id];
      else next[id] = Math.min(Math.floor(quantity), MAX_PER_ITEM);
      return next;
    });
  }, []);

  const clear = useCallback(() => setQuantities({}), []);

  return { quantities, setQuantity, clear };
}
