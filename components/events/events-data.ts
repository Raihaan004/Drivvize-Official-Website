export type EventKind = 'internal' | 'external';

export interface DrivvizeEvent {
  id: string;
  title: string;
  kind: EventKind;
  format: 'In person' | 'Online' | 'Hybrid';
  start?: string;
  end?: string;
  time?: string;
  location: string;
  hosts: string[];
  about: string;
  agenda?: string[];
  image: string;
  tags: string[];
}

export interface PastEvent {
  id: string;
  title: string;
  kind: EventKind;
  year: number;
  role: string;
  image: string;
  about?: string;
  location?: string;
  format?: 'In person' | 'Online' | 'Hybrid';
  start?: string;
  end?: string;
  time?: string;
  hosts?: string[];
  agenda?: string[];
  tags?: string[];
}

const fmt = (iso: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...o }).format(new Date(iso));

export const month = (iso: string) => fmt(iso, { month: 'short' });
export const day = (iso: string) => fmt(iso, { day: 'numeric' });
export const weekday = (iso: string) => fmt(iso, { weekday: 'long' });

export const longDate = (e: Pick<DrivvizeEvent, 'start' | 'end'>) => {
  if (!e.start) return 'Date to be announced';
  const a = fmt(e.start, { day: 'numeric', month: 'long', year: 'numeric' });
  if (!e.end) return a;
  const b = fmt(e.end, { day: 'numeric', month: 'long', year: 'numeric' });
  return a === b ? a : `${fmt(e.start, { day: 'numeric', month: 'long' })} – ${b}`;
};

export const dayRange = (e: Pick<DrivvizeEvent, 'start' | 'end'>) => {
  if (!e.start) return 'TBA';
  const a = day(e.start);
  const b = e.end ? day(e.end) : a;
  return a === b ? a : `${a}–${b}`;
};

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function toUtcCompact(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

export function icsFor(e: DrivvizeEvent): string {
  if (!e.start) return '';
  const startUtc = toUtcCompact(e.start);
  const endIso =
    e.end ?? new Date(new Date(e.start).getTime() + 60 * 60 * 1000).toISOString();
  const endUtc = toUtcCompact(endIso);

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Drivvize//Events//EN',
    'BEGIN:VEVENT',
    `UID:${e.id}@drivvize.com`,
    `DTSTAMP:${toUtcCompact(new Date().toISOString())}`,
    `DTSTART:${startUtc}`,
    `DTEND:${endUtc}`,
    `SUMMARY:${escapeIcsText(e.title)}`,
    `DESCRIPTION:${escapeIcsText(e.about)}`,
    `LOCATION:${escapeIcsText(e.location)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function googleCalendarUrlFor(e: DrivvizeEvent): string {
  if (!e.start) return '';
  const startUtc = toUtcCompact(e.start);
  const endIso =
    e.end ?? new Date(new Date(e.start).getTime() + 60 * 60 * 1000).toISOString();
  const endUtc = toUtcCompact(endIso);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: `${startUtc}/${endUtc}`,
    details: e.about,
    location: e.location,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
