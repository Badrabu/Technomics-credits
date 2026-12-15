import { useCallback, useEffect, useState } from 'react';
import { fetchMe, logoutSession, type Me } from '../lib/api';

export function useSession() {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const value = await fetchMe();
      setMe(value);
    } catch {
      setMe(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    fetchMe()
      .then((value) => {
        if (alive) setMe(value);
      })
      .catch(() => {
        if (alive) setMe(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const signOut = useCallback(async () => {
    await logoutSession();
    setMe(null);
  }, []);

  return { me, loading, refresh, signOut };
}
