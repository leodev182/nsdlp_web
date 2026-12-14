// Lectura del contenido público desde PocketBase (sin SDK, solo fetch).
// Si el backend no responde a tiempo (p. ej. el nodo está apagado), devuelve null
// y cada componente usa su contenido de respaldo: la web nunca se cae por el backend.

const PB_URL = (import.meta.env.PUBLIC_PB_URL ?? 'https://fedora-node.tailb64f41.ts.net').replace(/\/$/, '');
const TIMEOUT_MS = 2500;

/** Primer registro de una colección (para colecciones de un único registro, como `hero`). */
export async function getFirst<T>(collection: string): Promise<T | null> {
  return (await fetchRecords<T>(collection, 'perPage=1'))?.[0] ?? null;
}

/** Registros visibles para el público, ordenados por su puesto. Lista vacía si el backend no responde. */
export async function getOrdered<T>(collection: string, filter = ''): Promise<T[]> {
  return (await fetchRecords<T>(collection, `perPage=100&sort=order&filter=${encodeURIComponent(filter)}`)) ?? [];
}

/** Primer registro que cumple un filtro de PocketBase. */
export async function getWhere<T>(collection: string, filter: string): Promise<T | null> {
  return (await fetchRecords<T>(collection, `perPage=1&filter=${encodeURIComponent(filter)}`))?.[0] ?? null;
}

async function fetchRecords<T>(collection: string, query: string): Promise<T[] | null> {
  try {
    const res = await fetch(`${PB_URL}/api/collections/${collection}/records?skipTotal=1&${query}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data.items as T[]) ?? null;
  } catch {
    return null;
  }
}
