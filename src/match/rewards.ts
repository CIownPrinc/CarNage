const STREAK_BONUS_PER_KILL = 0.25;
const MAX_STREAK_MULTIPLIER = 2;
/** A victim on at least this many kills in one life carries a bounty. */
const BOUNTY_STREAK = 3;
const BOUNTY_PER_STREAK_KILL = 40;
const PODIUM_PRIZES = [300, 150, 75] as const;

export interface KillPayout {
  /** The victim's kill reward, scaled by the killer's streak. */
  readonly reward: number;
  /** Extra coins for ending the victim's streak. */
  readonly bounty: number;
}

/** `killerStreak` counts this kill, so a first kill has a streak of 1 and no bonus. */
export function killPayout(
  killReward: number,
  killerStreak: number,
  victimStreak: number,
): KillPayout {
  const multiplier = Math.min(
    MAX_STREAK_MULTIPLIER,
    1 + STREAK_BONUS_PER_KILL * (Math.max(1, killerStreak) - 1),
  );
  return {
    reward: Math.round(killReward * multiplier),
    bounty: victimStreak >= BOUNTY_STREAK ? BOUNTY_PER_STREAK_KILL * victimStreak : 0,
  };
}

export function hasBounty(streak: number): boolean {
  return streak >= BOUNTY_STREAK;
}

/** Coins for finishing a round in `rank` (1 is first place). */
export function podiumPrize(rank: number): number {
  return PODIUM_PRIZES[rank - 1] ?? 0;
}

const STREAK_TITLES: Readonly<Record<number, string>> = {
  2: 'Double kill',
  3: 'Triple kill',
  4: 'Rampage',
  5: 'Unstoppable',
};
const TOP_STREAK_TITLE = 'Carnage';

/** The announcement a streak earns, or null for a first kill. */
export function streakTitle(streak: number): string | null {
  if (streak < 2) return null;
  return STREAK_TITLES[streak] ?? TOP_STREAK_TITLE;
}
