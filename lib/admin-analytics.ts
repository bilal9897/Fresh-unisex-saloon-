export const ANALYTICS_PERIODS = [7, 28, 90] as const;
export type AnalyticsPeriod = typeof ANALYTICS_PERIODS[number];
export type ActivityDay = {
  date: string;
  pageViews: number;
  whatsapp: number;
  calls: number;
  directions: number;
  offers: number;
  bookings: number;
};
const DAY_MS = 86_400_000;
const IST_OFFSET = 330 * 60_000;

export function analyticsPeriod(raw: unknown): AnalyticsPeriod {
  const n = Number(raw);
  return n === 7 || n === 28 || n === 90 ? n : 28;
}

export function analyticsWindow(days: AnalyticsPeriod, now = Date.now()) {
  const dayStart = Math.floor((now + IST_OFFSET) / DAY_MS) * DAY_MS;
  const first = dayStart - (days - 1) * DAY_MS;
  const dates = Array.from({ length: days }, (_, i) => new Date(first + i * DAY_MS).toISOString().slice(0, 10));
  const toSql = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
  return { dates, start: toSql(first - IST_OFFSET), end: toSql(dayStart + DAY_MS - IST_OFFSET) };
}

export function makeActivityDays(
  dates: string[],
  events: { day: string; event_name: string; count: number }[],
  bookings: { day: string; count: number }[],
): ActivityDay[] {
  const map = new Map(dates.map(date => [date, { date, pageViews: 0, whatsapp: 0, calls: 0, directions: 0, offers: 0, bookings: 0 }]));
  const eventKeys = { page_view: 'pageViews', whatsapp_click: 'whatsapp', call_click: 'calls', directions_click: 'directions', offer_click: 'offers' } as const;
  for (const event of events) {
    const row = map.get(event.day);
    const key = eventKeys[event.event_name as keyof typeof eventKeys];
    if (row && key) row[key] += Number(event.count) || 0;
  }
  for (const booking of bookings) {
    const row = map.get(booking.day);
    if (row) row.bookings += Number(booking.count) || 0;
  }
  return [...map.values()];
}
