// Páginas de texto con fotos (Historia, Misión y valores), editables desde el admin.
import { getWhere } from '@/lib/pocketbase';
import { cleanHtml } from '@/lib/sections';
import type { Photo } from '@/lib/gallery';

export interface Article {
  title: string;
  /** Foto apaisada que abre la página, a todo el ancho. */
  cover: Photo | null;
  /** Texto y fotos en el orden en que se muestran. */
  blocks: (string | Photo)[];
}

interface ArticleRecord {
  title: string;
  text: string;
  photos: { image?: string; caption?: string; width?: number; height?: number }[] | null;
}

/** La página publicada, o null si todavía no tiene contenido. */
export async function getArticle(slug: string): Promise<Article | null> {
  const record = await getWhere<ArticleRecord>('articles', `slug="${slug}"`);
  const text = splitBlocks(cleanHtml(record?.text)).map(subheading);
  if (!record || !text.length) return null;

  const photos = (record.photos ?? []).filter((p) => p?.image).slice(0, 3).map(toPhoto);
  const cover = photos[0]?.ratio > 1.2 ? photos[0] : null;
  return { title: record.title, cover, blocks: spread(text, cover ? photos.slice(1) : photos, !cover) };
}

function toPhoto({ image = '', caption = '', width, height }: NonNullable<ArticleRecord['photos']>[number]): Photo {
  const ratio = Number(width) / Number(height);
  return { image, alt: caption.trim(), text: caption.trim(), ratio: Number.isFinite(ratio) && ratio > 0 ? ratio : 4 / 3 };
}

/** Separa el HTML, ya limpio, en sus párrafos y listas de primer nivel. */
function splitBlocks(html: string): string[] {
  const blocks: string[] = [];
  let depth = 0;
  let start = 0;
  for (const { 0: tag, index } of html.matchAll(/<\/?(?:p|ul|ol)\b[^>]*>/g)) {
    if (tag[1] !== '/') {
      if (depth++ === 0) start = index;
    } else if (--depth === 0) {
      blocks.push(html.slice(start, index + tag.length));
    }
  }
  return blocks.filter((block) => block.replace(/<[^>]*>|&nbsp;|\s/g, ''));
}

/** Un párrafo corto escrito entero en negrita es un subtítulo. */
function subheading(block: string): string {
  const title = /^<p><strong>([^<]{1,80})<\/strong><\/p>$/.exec(block)?.[1];
  return title ? `<h2>${title}</h2>` : block;
}

/** Reparte las fotos a lo largo del texto, en tramos parecidos. */
function spread(text: string[], photos: Photo[], fromStart: boolean): (string | Photo)[] {
  const total = text.join('').length;
  const parts = photos.length + (fromStart ? 0 : 1);
  const blocks: (string | Photo)[] = [];
  let pending = [...photos];
  let read = 0;

  for (const block of text) {
    const next = (photos.length - pending.length + (fromStart ? 0 : 1)) / parts;
    if (pending.length && read >= total * next) blocks.push(pending.shift()!);
    blocks.push(block);
    read += block.length;
  }
  return [...blocks, ...pending];
}
