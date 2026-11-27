// Vercel Serverless Function  ->  GET /api/leetcode?user=hretz
// Calls LeetCode server-side (no CORS, proper headers) and returns only what the app needs.

const QUERY = `
  query streak($u: String!) {
    recentAcSubmissionList(username: $u, limit: 20) { timestamp }
    matchedUser(username: $u) { userCalendar { submissionCalendar } }
  }
`;

export default async function handler(req, res) {
  const user = String(req.query.user || "");

  // basic validation so this can't be abused as an open proxy
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(user)) {
    return res.status(400).json({ error: "Invalid username" });
  }

  try {
    const lc = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Referer: `https://leetcode.com/u/${user}/`,
        Origin: "https://leetcode.com",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      },
      body: JSON.stringify({ query: QUERY, variables: { u: user } }),
    });

    if (!lc.ok) {
      return res.status(502).json({ error: `LeetCode responded ${lc.status}` });
    }

    const json = await lc.json();
    if (json.errors?.length) {
      return res.status(502).json({ error: json.errors[0].message });
    }

    const recent = (json.data?.recentAcSubmissionList ?? []).map((s) =>
      Number(s.timestamp)
    );
    const calRaw = json.data?.matchedUser?.userCalendar?.submissionCalendar;
    if (!recent.length && !calRaw) {
      return res.status(404).json({ error: "LeetCode user not found" });
    }

    // cache at Vercel's edge for 5 min so refresh spam doesn't hit LeetCode
    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
    return res.status(200).json({
      recent, // unix seconds of recent accepted submissions
      calendar: JSON.parse(calRaw || "{}"), // { "<utc-midnight-unix>": count }
    });
  } catch (e) {
    return res.status(500).json({ error: String(e?.message || e) });
  }
}