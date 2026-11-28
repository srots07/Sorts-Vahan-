/**
 * Damerau-Levenshtein distance for typo-tolerant search ("nexun" -> "nexon").
 */
export function editDistance(a: string, b: string): number {
  const s1 = a.toLowerCase();
  const s2 = b.toLowerCase();
  const m = s1.length;
  const n = s2.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && s1[i - 1] === s2[j - 2] && s1[i - 2] === s2[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + cost);
      }
    }
  }
  return dp[m][n];
}

/**
 * Computes a fuzzy relevance score (0 = no match, higher = better match).
 */
export function fuzzyScore(query: string, target: string): number {
  const q = query.trim().toLowerCase();
  const t = target.trim().toLowerCase();
  if (!q || !t) return 0;
  if (t === q) return 100;
  if (t.startsWith(q)) return 90;
  if (t.includes(q)) return 75;

  const qTokens = q.split(/\s+/);
  const tTokens = t.split(/\s+/);
  let best = 0;

  for (const qt of qTokens) {
    if (qt.length < 2) continue;
    for (const tt of tTokens) {
      if (tt.startsWith(qt)) {
        best = Math.max(best, 70);
        continue;
      }
      const dist = editDistance(qt, tt);
      const maxAllowed = qt.length <= 4 ? 1 : 2;
      if (dist <= maxAllowed) {
        best = Math.max(best, 60 - dist * 15);
      }
    }
  }

  // Full string distance fallback for single-word typos like "nexun" vs "nexon"
  if (best === 0 && q.length >= 3) {
    const dist = editDistance(q, t);
    const maxAllowed = q.length <= 5 ? 2 : 3;
    if (dist <= maxAllowed) {
      best = Math.max(best, 55 - dist * 12);
    }
  }

  return best;
}

