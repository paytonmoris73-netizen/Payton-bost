import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { api, isBackendAvailable } from './api';

interface DataContextType {
  backendAvailable: boolean;
  loading: boolean;
  refresh: () => void;
}

const DataContext = createContext<DataContextType>({
  backendAvailable: false,
  loading: true,
  refresh: () => {},
});

export function DataProvider({ children }: { children: ReactNode }) {
  const [backendAvailable, setBackendAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => setTick(t => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    let retry: ReturnType<typeof setTimeout> | undefined;

    const check = () => {
      isBackendAvailable().then(available => {
        if (cancelled) return;
        setBackendAvailable(available);
        setLoading(false);
        // If the API isn't up yet (for example it starts a few seconds after
        // the frontend), keep checking so the app switches to live data
        // without a manual reload.
        if (!available) retry = setTimeout(check, 5000);
      });
    };
    check();

    return () => {
      cancelled = true;
      if (retry) clearTimeout(retry);
    };
  }, [tick]);

  return (
    <DataContext.Provider value={{ backendAvailable, loading, refresh }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  return useContext(DataContext);
}

export function useApi<T>(fetcher: () => Promise<T>, deps: any[] = []) {
  const { backendAvailable } = useData();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  const refetch = useCallback(() => setTick(t => t + 1), []);

  useEffect(() => {
    if (!backendAvailable) {
      setLoading(false);
      return;
    }
    // Ignore a response that arrives after the page changed or a newer
    // request started, so stale data never overwrites fresh data.
    let current = true;
    setLoading(true);
    setError(null);
    fetcher()
      .then(d => { if (current) { setData(d); setLoading(false); } })
      .catch(e => { if (current) { setError(e.message); setLoading(false); } });
    return () => { current = false; };
  }, [backendAvailable, tick, ...deps]);

  return { data, error, loading, refetch, backendAvailable };
}
