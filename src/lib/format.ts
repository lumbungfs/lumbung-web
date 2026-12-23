/** 1536 → "1.5 KB" */
export function formatSize(bytes: number) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  while (bytes >= 1024 && i < units.length - 1) {
    bytes /= 1024;
    i++;
  }
  return `${i && bytes < 100 ? bytes.toFixed(1) : Math.round(bytes)} ${units[i]}`;
}

const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const full = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** "Today, 14:02", "Yesterday", "3 Dec" or "3 Dec 2025" */
export function formatDate(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (d.getTime() >= midnight && d <= now) return `Today, ${time.format(d)}`;
  if (d.getTime() >= midnight - 86_400_000 && d.getTime() < midnight) return 'Yesterday';
  return (d.getFullYear() === now.getFullYear() ? day : full).format(d);
}
