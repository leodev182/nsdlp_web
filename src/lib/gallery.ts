// Página Galería: secciones de fotos creadas en el admin (colección `sections`, página `galeria`).
import { getOrdered, getWhere } from '@/lib/pocketbase';

export interface GalleryLayout {
  /** Medidas del recorte, en píxeles. */
  width: number;
  height: number;
  /** Columnas en computador; en el celular son siempre dos. El carrusel no lleva. */
  columns?: number;
}

const LAYOUTS: Record<string, GalleryLayout> = {
  galeria_carrusel: { width: 1600, height: 900 },
  galeria_cuadricula: { width: 1200, height: 900, columns: 3 },
  galeria_cuadrada: { width: 1080, height: 1080, columns: 4 },
  // La primera foto ocupa dos columnas y dos filas.
  galeria_mosaico: { width: 1600, height: 1200, columns: 4 },
  galeria_retratos: { width: 900, height: 1200, columns: 4 },
};

export interface Photo {
  image: string;
  alt: string;
}

export interface GallerySection {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  photos: Photo[];
  layout: GalleryLayout;
}

const FILTER = "page.slug='galeria'";
const str = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/** Secciones publicadas, en orden. Se omiten las de tipo desconocido y las que no tienen fotos. */
export async function getGallery(): Promise<GallerySection[]> {
  const records = await getOrdered<{ id: string; type: string; content: Record<string, unknown> | null }>('sections', FILTER);
  return records.flatMap(({ id, type, content }) => {
    const layout = LAYOUTS[type];
    const items = Array.isArray(content?.items) ? content.items : [];
    const photos = items.map((i) => ({ image: str(i?.image), alt: str(i?.alt) })).filter((p) => p.image);
    if (!layout || !photos.length) return [];
    return [{ id, type, title: str(content?.title), subtitle: str(content?.subtitle), photos, layout }];
  });
}

export async function hasGallery(): Promise<boolean> {
  return (await getWhere('sections', FILTER)) !== null;
}
