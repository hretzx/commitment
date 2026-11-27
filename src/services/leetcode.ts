const USERNAME = "hretz";
const TIME_ZONE = "Asia/Kolkata";

export interface LeetCodeData {
  recent: number[]; // unix seconds of the ~20 most recent accepted submissions
  calendar: Record<string, number>; // UTC-day bucket -> submission count (past year)
}

export async function fetchLeetCodeSubmissions(
  username: string = USERNAME
): Promise<LeetCodeData> {
  const response = await fetch(
    `/api/leetcode?user=${encodeURIComponent(username)}`
  );

  const data = await response.json().catch(() => null);

  if (!response.ok || !data) {
    throw new Error(data?.error || `LeetCode request failed: HTTP ${response.status}`);
  }

  return data as LeetCodeData;
}

function istKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function getLeetCodeAcceptedDates(data: LeetCodeData): string[] {
  // 1) Exact timestamps -> exact IST days
  const dates = new Set<string>(data.recent.map((ts) => istKey(new Date(ts * 1000))));
  const oldestRecent = [...dates].sort()[0];

  // 2) Yearly calendar for older history, only for days before the oldest
  //    recent solve (so UTC-vs-IST bucketing can't distort recent days).
  for (const [ts, count] of Object.entries(data.calendar)) {
    if (count <= 0) continue;
    const day = new Date(Number(ts) * 1000).toISOString().slice(0, 10);
    if (!oldestRecent || day < oldestRecent) dates.add(day);
  }

  return [...dates].sort().reverse();
}