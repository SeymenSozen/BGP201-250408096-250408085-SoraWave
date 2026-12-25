export const MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

const DAYS = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
];

const DAY_MS = 24 * 60 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, '0');

export function formatTime(ms: number): string {
  const d = new Date(ms);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function shortMonth(ms: number): string {
  return MONTHS[new Date(ms).getMonth()].slice(0, 3);
}

export function dayName(ms: number): string {
  return DAYS[new Date(ms).getDay()];
}

/** "14 Mart Cumartesi, 20:30"; yıl yalnızca bu yıldan farklıysa yazılır. */
export function formatEventDate(ms: number, now = Date.now()): string {
  const d = new Date(ms);
  const year =
    d.getFullYear() === new Date(now).getFullYear()
      ? ''
      : ` ${d.getFullYear()}`;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${year} ${dayName(
    ms,
  )}, ${formatTime(ms)}`;
}

export function timeAgo(ms: number, now = Date.now()): string {
  const minutes = Math.floor((now - ms) / 60000);
  if (minutes < 1) {
    return 'şimdi';
  }
  if (minutes < 60) {
    return `${minutes} dk`;
  }
  if (minutes < 24 * 60) {
    return `${Math.floor(minutes / 60)} sa`;
  }
  if (now - ms < 7 * DAY_MS) {
    return `${Math.floor((now - ms) / DAY_MS)} g`;
  }
  const d = new Date(ms);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** Seçilen gün ile "20:30" biçimindeki saati birleştirir; geçersizse null. */
export function combineDateTime(day: Date, time: string): number | null {
  const match = /^([01]?\d|2[0-3])[:.]([0-5]\d)$/.exec(time.trim());
  if (!match) {
    return null;
  }
  return new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    Number(match[1]),
    Number(match[2]),
  ).getTime();
}

/** Pazartesi başlayan takvim ızgarası; ay dışı hücreler null. */
export function monthGrid(year: number, month: number): (number | null)[] {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = Array(lead).fill(null);
  for (let day = 1; day <= count; day++) {
    cells.push(day);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

export function isWithinWeek(ms: number, now = Date.now()): boolean {
  return ms < now + 7 * DAY_MS;
}
