const MINUTE = 60_000;

/** "now", "5m", "3h", "yesterday", "4d", then a date. */
export function ago(iso: string, now = Date.now()): string {
  const then = new Date(iso);
  const minutes = Math.floor((now - then.getTime()) / MINUTE);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  const days = daysAgo(iso, now);
  if (days <= 0) return `${Math.floor(minutes / 60)}h`;
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days}d`;
  return `${then.getDate()}/${then.getMonth() + 1}/${then.getFullYear()}`;
}

/** Calendar days on this phone: 0 is today. */
export function daysAgo(iso: string, now = Date.now()): number {
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((midnight(new Date(now)) - midnight(new Date(iso))) / (24 * 60 * MINUTE));
}
