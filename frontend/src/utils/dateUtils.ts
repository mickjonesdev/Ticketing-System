export type Period = 'today' | 'week' | 'month' | 'year' | 'custom' | 'all';

export interface PeriodRange {
  startDate: Date | null;
  endDate: Date | null;
}

function parseLocalDate(dateValue: string, endOfDay = false): Date {
  const [year, month, day] = dateValue.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setHours(endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0, endOfDay ? 999 : 0);
  return date;
}

export function getPeriodRange(period: Period): PeriodRange {
  const now = new Date();

  switch (period) {
    case 'today': {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      return { startDate: start, endDate: end };
    }
    case 'week': {
      const start = new Date(now);
      start.setDate(now.getDate() - now.getDay());
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      return { startDate: start, endDate: end };
    }
    case 'month': {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      return { startDate: start, endDate: end };
    }
    case 'year': {
      const start = new Date(now.getFullYear(), 0, 1);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      return { startDate: start, endDate: end };
    }
    default:
      return { startDate: null, endDate: null };
  }
}

export function filterTicketsByPeriod<T extends { createdAt: string }>(
  tickets: T[],
  period: Period,
  customStart?: string,
  customEnd?: string
): T[] {
  if (period === 'all') return tickets;

  if (period === 'custom') {
    return tickets.filter(t => {
      const created = new Date(t.createdAt).getTime();
      const start = customStart ? parseLocalDate(customStart).getTime() : null;
      const end = customEnd ? parseLocalDate(customEnd, true).getTime() : null;
      if (start && created < start) return false;
      if (end && created > end) return false;
      return true;
    });
  }

  const { startDate, endDate } = getPeriodRange(period);
  if (!startDate || !endDate) return tickets;

  return tickets.filter(t => {
    const created = new Date(t.createdAt).getTime();
    return created >= startDate.getTime() && created <= endDate.getTime();
  });
}
