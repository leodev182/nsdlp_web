// Página Galería: secciones de fotos creadas en el admin (colección `sections`, página `galeria`).
import { getOrdered } from '@/lib/pocketbase';

export interface Photo {
  image: string;
  alt: string;
  /** Solo en Álbum y Relato. */
  text: string;
  /** Ancho dividido por alto de la foto original. */
  ratio: number;
}

export interface GallerySection {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  photos: Photo[];
}

type Raw = Record<string, unknown> | null;

const str = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

function parsePhoto(raw: Raw): Photo {
  const ratio = Number(raw?.width) / Number(raw?.height);
  return {
    image: str(raw?.image),
    alt: str(raw?.alt),
    text: str(raw?.text),
    ratio: Number.isFinite(ratio) && ratio > 0 ? ratio : 4 / 3,
  };
}

/** Secciones publicadas, en orden y sin las que no tienen fotos. */
export async function getGallery(): Promise<GallerySection[]> {
  const records = await getOrdered<{ id: string; type: string; content: Raw }>('sections', "page.slug='galeria'");
  return records
    .map(({ id, type, content }) => ({
      id,
      type,
      title: str(content?.title),
      subtitle: str(content?.subtitle),
      photos: (Array.isArray(content?.items) ? content.items : []).map(parsePhoto).filter((p: Photo) => p.image),
    }))
    .filter((s) => s.photos.length > 0);
}
