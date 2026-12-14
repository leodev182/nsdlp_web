// Tiempo litúrgico de una fecha. Es calendario puro, así que no depende de la fuente de las lecturas.
// Sigue el uso de Chile: la Epifanía se celebra el domingo entre el 2 y el 8 de enero.

const DAY = 24 * 60 * 60 * 1000;
const utc = (year: number, month: number, day: number) => Date.UTC(year, month - 1, day);
const weekday = (time: number) => new Date(time).getUTCDay();

/** Domingo de Pascua (algoritmo gregoriano anónimo). */
function easter(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - (c % 4)) % 7;
  const f = d + e - 7 * Math.floor((a + 11 * d + 22 * e) / 451) + 114;
  return utc(year, Math.floor(f / 31), (f % 31) + 1);
}

/** Primer domingo de Adviento: el cuarto antes de Navidad. */
function advent(year: number): number {
  const christmas = utc(year, 12, 25);
  return christmas - ((weekday(christmas) || 7) + 21) * DAY;
}

/** Bautismo del Señor, último día de Navidad: domingo después de la Epifanía, o el lunes si esta cae 7 u 8. */
function baptism(year: number): number {
  const jan2 = utc(year, 1, 2);
  const epiphany = jan2 + ((7 - weekday(jan2)) % 7) * DAY;
  return epiphany + (new Date(epiphany).getUTCDate() >= 7 ? 1 : 7) * DAY;
}

/** `date` es "AAAA-MM-DD". */
export function liturgicalSeason(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const time = utc(year, month, day);
  const sunday = easter(year);

  if (time <= baptism(year) || time >= utc(year, 12, 25)) return 'Tiempo de Navidad';
  if (time >= advent(year)) return 'Tiempo de Adviento';
  if (time >= sunday - 46 * DAY && time < sunday - 7 * DAY) return 'Tiempo de Cuaresma';
  if (time >= sunday - 7 * DAY && time < sunday) return 'Semana Santa';
  if (time >= sunday && time <= sunday + 49 * DAY) return 'Tiempo de Pascua';
  return 'Tiempo Ordinario';
}
