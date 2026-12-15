// Contenido de las secciones creadas en el admin. Todo lo que llega se trata como no confiable:
// el HTML se limpia y los enlaces se validan antes de mostrarse.
import sanitizeHtml from 'sanitize-html';
import { getOrdered } from '@/lib/pocketbase';

export interface SectionItem {
  image: string;
  alt: string;
  title: string;
  /** HTML ya limpio. */
  text: string;
  button: { label: string; href: string } | null;
}

export interface Section extends SectionItem {
  id: string;
  type: string;
  imageSide: 'left' | 'right';
  items: SectionItem[];
}

type Raw = Record<string, unknown>;

const str = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

export function cleanHtml(value: unknown): string {
  const html = sanitizeHtml(str(value), {
    allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'ul', 'ol', 'li', 'a'],
    allowedAttributes: { a: ['href'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowProtocolRelative: false,
  });
  // Si solo quedaron etiquetas vacías, no hay texto que mostrar.
  return html.replace(/<[^>]*>|&nbsp;|\s/g, '') ? html : '';
}

function parseButton(raw: Raw): SectionItem['button'] {
  const label = str(raw.button_label);
  const href = str(raw.button_href);
  const safe = /^(https?:\/\/|mailto:|tel:|#|\/(?![/\\]))/i.test(href);
  return label && safe ? { label, href } : null;
}

function parseItem(raw: Raw): SectionItem {
  return {
    image: str(raw.image),
    alt: str(raw.alt),
    title: str(raw.title),
    text: cleanHtml(raw.text),
    button: parseButton(raw),
  };
}

const hasContent = (i: SectionItem) => Boolean(i.image || i.title || i.text || i.button);

/** Secciones visibles de la portada, en orden y sin las que aún están vacías. */
export async function getSections(): Promise<Section[]> {
  const records = await getOrdered<{ id: string; type: string; content: Raw | null }>('sections', "page.slug='home'");
  return records
    .map(({ id, type, content }): Section => {
      const raw = content ?? {};
      const items = Array.isArray(raw.items) ? raw.items : [];
      return {
        ...parseItem(raw),
        id,
        type,
        imageSide: raw.image_side === 'left' ? 'left' : 'right',
        items: items.map((i) => parseItem((i ?? {}) as Raw)).filter(hasContent),
      };
    })
    .filter((s) => ['texto', 'texto_imagen'].includes(s.type) ? hasContent(s) : s.items.length > 0);
}
