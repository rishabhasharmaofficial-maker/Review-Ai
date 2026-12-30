const DAY = 86400000;
const IST = 330 * 60000;
const dayNumber = (date: Date) => Math.floor((date.getTime() + IST) / DAY);

export const DAILY_CREDITS = 50;
export const CYCLE_DAYS = 30;
export const YEAR_CYCLES = 12;

// A paid year includes 12 credit cycles. Any remaining calendar days
// retain the final cycle balance, without adding more than 18,000 credits.
export function creditCycle(paidFrom: Date | null | undefined, paidUntil: Date | null | undefined, now = new Date()) {
  if (!paidFrom || !paidUntil || !(paidFrom <= now && now < paidUntil)) return null;
  const elapsed = Math.min(dayNumber(now) - dayNumber(paidFrom), YEAR_CYCLES * CYCLE_DAYS - 1);
  if (elapsed < 0 || !Number.isFinite(elapsed)) return null;
  const cycle = Math.floor(elapsed / CYCLE_DAYS);
  const day = elapsed % CYCLE_DAYS + 1;
  return { key: paidFrom.toISOString() + ":" + cycle, cycle: cycle + 1, day, unlocked: day * DAILY_CREDITS };
}
