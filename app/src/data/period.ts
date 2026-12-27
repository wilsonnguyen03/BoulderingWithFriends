export const periods = { day: 'Today', week: 'Week', month: 'Month' } as const;
export type Period = keyof typeof periods;

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const short = (date: Date) => `${date.getDate()} ${months[date.getMonth()].slice(0, 3)}`;

/** `back` 0 is now, 1 the period before, and so on. Weeks start on Monday. `end` is exclusive. */
export function periodRange(period: Period, back: number, now: Date) {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  if (period === 'month') {
    const start = new Date(y, m - back, 1);
    const year = start.getFullYear() === y ? '' : ` ${start.getFullYear()}`;
    return { start, end: new Date(y, m - back + 1, 1), title: months[start.getMonth()] + year };
  }
  if (period === 'week') {
    const monday = d - ((now.getDay() + 6) % 7) - back * 7;
    const start = new Date(y, m, monday);
    const title =
      back === 0
        ? 'This week'
        : back === 1
          ? 'Last week'
          : `${short(start)} to ${short(new Date(y, m, monday + 6))}`;
    return { start, end: new Date(y, m, monday + 7), title };
  }
  const start = new Date(y, m, d - back);
  const title =
    back === 0
      ? 'Today'
      : back === 1
        ? 'Yesterday'
        : `${weekdays[start.getDay()].slice(0, 3)} ${short(start)}`;
  return { start, end: new Date(y, m, d - back + 1), title };
}

export function timeAgo(date: number, now: number) {
  const minutes = Math.floor((now - date) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return days === 1 ? '1 day ago' : `${days} days ago`;
  return short(new Date(date));
}
