export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toIsoDate(d);
}

export function hoursFromNowIso(hours: number): string {
  return new Date(Date.now() + hours * 3_600_000).toISOString();
}

export function isOverdue(dueDateIso?: string | null, completed = false): boolean {
  if (!dueDateIso || completed) return false;
  const parsed = new Date(dueDateIso).getTime();
  if (Number.isNaN(parsed)) return false;
  return parsed < Date.now();
}

export function formatRelativeDeadline(dueDateIso?: string | null): string {
  if (!dueDateIso) return 'No deadline';
  const target = new Date(dueDateIso);
  if (Number.isNaN(target.getTime())) return 'Invalid date';

  const now = new Date();
  const diffMs = target.getTime() - now.getTime();
  const diffHours = Math.round(diffMs / 3_600_000);
  const diffDays = Math.round(diffMs / 86_400_000);

  if (diffMs < 0) {
    const overdueDays = Math.abs(diffDays);
    if (overdueDays === 0) return 'Overdue today';
    return overdueDays === 1 ? 'Overdue by 1d' : `Overdue by ${overdueDays}d`;
  }
  if (diffHours < 24) {
    if (diffHours <= 1) return 'Due in <1h';
    return `Due in ${diffHours}h`;
  }
  if (diffDays === 1) return 'Due tomorrow';
  if (diffDays <= 7) return `Due in ${diffDays}d`;

  return target.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
