// Lecturas de la misa de hoy, guardadas por el backend (colección `daily_readings`).
import { getWhere } from '@/lib/pocketbase';
import { liturgicalSeason } from '@/lib/liturgical-season';

interface Reading {
  title: string;
  citation: string;
  summary: string;
  text: string[];
  /** Otra lectura a elección para el mismo día. */
  alternative?: Reading;
}
interface Psalm { citation: string; response: string; text: string[] }

interface DailyReadings {
  status: 'ok' | 'link';
  source_url: string;
  /** Vacíos si la fuente no los indica. */
  celebration?: string;
  color?: string;
  first_reading: Reading;
  psalm: Psalm;
  second_reading: Reading | null;
  gospel: Reading;
}

export interface ReadingText {
  /** Lema de la lectura o respuesta del salmo. */
  lead: string;
  title: string;
  citation: string;
  text: string[];
}

export interface ReadingPart extends ReadingText {
  /** Ancla dentro de la página. */
  id: 'primera-lectura' | 'salmo' | 'segunda-lectura' | 'evangelio';
  label: string;
  alternative?: ReadingText;
  /** Cierre de la lectura; el salmo no lleva. */
  closing?: string;
}

export interface TodayReadings {
  dateLabel: string;
  /** Tiempo litúrgico: "Tiempo de Adviento". */
  season: string;
  /** Celebración del día, o ''. */
  celebration: string;
  /** Color litúrgico en minúsculas, o ''. */
  color: string;
  sourceUrl: string;
  /** Vacío si hoy no hay lecturas guardadas con certeza: se muestra solo el enlace a la fuente. */
  parts: ReadingPart[];
}

const TIME_ZONE = 'America/Santiago';
// Página oficial que siempre muestra el día en curso.
const SOURCE_TODAY = 'https://www.eucaristiadiaria.cl/compartir.php';

export async function getTodayReadings(now = new Date()): Promise<TodayReadings> {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now); // AAAA-MM-DD
  const dateLabel = new Intl.DateTimeFormat('es-CL', { timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long' }).format(now).replace(',', '');
  const day = await getWhere<DailyReadings>('daily_readings', `date="${date}"`);

  return {
    dateLabel,
    season: liturgicalSeason(date),
    celebration: day?.celebration ?? '',
    color: day?.color ?? '',
    sourceUrl: day?.source_url ?? SOURCE_TODAY,
    parts: day?.status === 'ok' ? toParts(day) : [],
  };
}

function toParts({ first_reading, psalm, second_reading, gospel }: DailyReadings): ReadingPart[] {
  const content = ({ summary: lead, title, citation, text }: Reading): ReadingText => ({ lead, title, citation, text });
  const common = (reading: Reading) => ({
    ...content(reading),
    alternative: reading.alternative && content(reading.alternative),
  });
  // A veces el salmo es un cántico y su cita ya trae el libro ("Lc 1, 46-50").
  const psalmTitle = /^\d+\s*,/.test(psalm.citation) ? 'Salmo' : 'Cántico';

  return [
    { id: 'primera-lectura', label: 'Primera lectura', ...common(first_reading), closing: 'Palabra de Dios.' },
    { id: 'salmo', label: 'Salmo', lead: psalm.response, title: psalmTitle, citation: psalm.citation, text: psalm.text },
    ...(second_reading
      ? [{ id: 'segunda-lectura' as const, label: 'Segunda lectura', ...common(second_reading), closing: 'Palabra de Dios.' }]
      : []),
    { id: 'evangelio', label: 'Evangelio', ...common(gospel), closing: 'Palabra del Señor.' },
  ];
}
