/**
 * Łączy równoległe wywołania z tym samym kluczem (np. podwójny useEffect w React Strict Mode)
 * w jedną obietnicę / jeden request sieciowy.
 */
const pools = new Map<string, Map<string, Promise<unknown>>>();

export function runDeduped<T>(poolName: string, key: string, run: () => Promise<T>): Promise<T> {
  let pool = pools.get(poolName);
  if (!pool) {
    pool = new Map();
    pools.set(poolName, pool);
  }
  let p = pool.get(key) as Promise<T> | undefined;
  if (!p) {
    p = run().finally(() => {
      queueMicrotask(() => pool!.delete(key));
    }) as Promise<T>;
    pool.set(key, p);
  }
  return p;
}
