// Lectura del contenido público desde PocketBase (sin SDK, solo fetch).
// Si el backend no responde a tiempo (p. ej. el nodo está apagado), devuelve null
// y cada componente usa su contenido de respaldo: la web nunca se cae por el backend.

const PB_URL = (import.meta.env.PUBLIC_PB_URL ?? 'https://fedora-node.tailb64f41.ts.net').replace(/\/$/, '');
const TIMEOUT_MS = 2500;

/** Primer registro de una colección (para colecciones de un único registro, como `hero`). */
export async function getFirst<T>(collection: string): Promise<T | null> {
  try {
    const res = await fetch(`${PB_URL}/api/collections/${collection}/records?perPage=1&skipTotal=1`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data.items?.[0] as T) ?? null;
  } catch {
    return null;
  }
}
