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
    isBackendAvailable().then(available => {
      setBackendAvailable(available);
      setLoading(false);
    });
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
    setLoading(true);
    setError(null);
    fetcher()
      .then(d => { setData(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [backendAvailable, tick, ...deps]);

  return { data, error, loading, refetch, backendAvailable };
}
