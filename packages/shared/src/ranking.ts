export const WEIGHTS = {
  star: 3,
  votePoint: 1,
  presentation: 10,
  streak: 2,
} as const;

export function score(stars: number, votePoints: number, presentations: number, streak: number) {
  return stars * WEIGHTS.star + votePoints * WEIGHTS.votePoint + presentations * WEIGHTS.presentation + streak * WEIGHTS.streak;
}

export function average(votes: Record<string, number>) {
  const all = Object.values(votes);
  if (!all.length) return null;
  return Math.round((all.reduce((a, b) => a + b, 0) / all.length) * 10) / 10;
}
