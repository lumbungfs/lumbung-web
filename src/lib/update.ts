const RELEASE = 'https://api.github.com/repos/lumbungfs/lumbung-api/releases/latest';
const DAY = 24 * 60 * 60 * 1000;

const numbers = (version: string) => /^v?(\d+)\.(\d+)\.(\d+)/.exec(version)?.slice(1).map(Number);

/** `1.2.0+3` is three commits after 1.2.0, so not older. A version without numbers, like `dev`, never is. */
export function isOlder(version: string, than: string): boolean {
  const a = numbers(version);
  const b = numbers(than);
  if (!a || !b) return false;
  const i = a.findIndex((n, i) => n !== b[i]);
  return i >= 0 && a[i]! < b[i]!;
}

/** The newest release if [version] is older, otherwise null. Asks GitHub at most once a day. */
export async function findUpdate(version: string): Promise<string | null> {
  if (!numbers(version)) return null;
  try {
    let kept = JSON.parse(localStorage.getItem('release') ?? 'null') as { version: string; at: number } | null;
    if (!kept || Date.now() - kept.at > DAY) {
      const res = await fetch(RELEASE, { referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(10_000) });
      if (!res.ok) return null;
      kept = { version: ((await res.json()) as { tag_name: string }).tag_name.replace(/^v/, ''), at: Date.now() };
      localStorage.setItem('release', JSON.stringify(kept));
    }
    return isOlder(version, kept.version) ? kept.version : null;
  } catch {
    return null; // no internet: Lumbung itself works without it
  }
}
