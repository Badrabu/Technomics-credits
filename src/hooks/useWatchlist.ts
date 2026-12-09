import { useCallback, useEffect, useState } from 'react';
import { limitFor, normalizePlan } from '../core/entitlements';
import { fetchWatchlist, saveWatchlist, type Me } from '../lib/api';

export function useWatchlist(me: Me | null) {
  const [watchlistIds, setWatchlistIds] = useState<Set<string>>(() => new Set());
  const [watchlistError, setWatchlistError] = useState<string | null>(null);

  useEffect(() => {
    if (!me) {
      setWatchlistIds(new Set());
      setWatchlistError(null);
      return;
    }
    let alive = true;
    fetchWatchlist()
      .then((ids) => {
        if (alive) setWatchlistIds(new Set(ids));
      })
      .catch(() => {
        if (alive) setWatchlistIds(new Set());
      });
    return () => {
      alive = false;
    };
  }, [me?.id]);

  const toggleWatchlist = useCallback(
    async (bondId: string) => {
      if (!me) return;
      setWatchlistError(null);
      const plan = normalizePlan(me.plan);
      const limit = limitFor(plan, 'watchlistItems');

      const prevList = [...watchlistIds];
      const nextSet = new Set(prevList);
      if (nextSet.has(bondId)) {
        nextSet.delete(bondId);
      } else {
        if (nextSet.size >= limit) {
          setWatchlistError(`Watchlist limit reached (${limit} bonds on the ${plan} plan).`);
          return;
        }
        nextSet.add(bondId);
      }

      const nextList = [...nextSet];
      setWatchlistIds(nextSet);

      const res = await saveWatchlist(nextList);
      if (res.ok) {
        setWatchlistIds(new Set(res.bondIds));
      } else {
        setWatchlistIds(new Set(prevList));
        setWatchlistError(
          res.status === 402
            ? `Watchlist limit reached (${limit} bonds on the ${plan} plan).`
            : 'Unable to sync watchlist right now.'
        );
      }
    },
    [me, watchlistIds]
  );

  const clearWatchlistError = useCallback(() => setWatchlistError(null), []);

  return { watchlistIds, toggleWatchlist, watchlistError, clearWatchlistError };
}
