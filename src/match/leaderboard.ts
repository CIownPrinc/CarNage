export interface LeaderboardEntry {
  readonly id: string;
  readonly name: string;
  readonly score: number;
}

export interface LeaderboardRow extends LeaderboardEntry {
  readonly rank: number;
  readonly isSelf: boolean;
}

/**
 * Ranks entries by score, highest first, with tied scores sharing a rank. Shows the top `maxRows`,
 * except that the last row is given to `selfId` when they would otherwise be off the board.
 */
export function leaderboardRows(
  entries: readonly LeaderboardEntry[],
  selfId: string,
  maxRows: number,
): LeaderboardRow[] {
  const ranked = rankByScore(entries, selfId);
  const visible = ranked.slice(0, maxRows);
  const self = ranked.find((row) => row.isSelf);
  if (self && !visible.includes(self) && maxRows > 0) visible[maxRows - 1] = self;
  return visible;
}

function rankByScore(entries: readonly LeaderboardEntry[], selfId: string): LeaderboardRow[] {
  const sorted = [...entries].sort((a, b) => b.score - a.score);
  return sorted.map((entry) => ({
    ...entry,
    rank: 1 + sorted.filter((other) => other.score > entry.score).length,
    isSelf: entry.id === selfId,
  }));
}
