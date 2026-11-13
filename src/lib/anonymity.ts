import crypto from "crypto";

const ANONYMITY_SECRET =
  process.env.ANONYMITY_SECRET || "messmate-anonymity-cryptographic-salt-min-32-chars";

/**
 * Computes a one-way cryptographic voter hash for a meal rating.
 * voter_hash = HMAC_SHA256(server_secret, user_id + ":" + meal_identifier)
 * 
 * Cryptographic properties:
 * 1. One-way: Knowing voter_hash and server_secret does not reveal userId without brute force.
 * 2. Deterministic per (user, meal): Ensures the unique constraint (meal, voter_hash)
 *    strictly enforces one vote per student.
 * 3. Unlinkable across meals: Since meal_identifier is concatenated, the voter_hash for Breakfast
 *    cannot be correlated with the voter_hash for Lunch.
 */
export function computeMealVoterHash(
  userId: string,
  hostelId: string,
  mealType: string,
  date: string
): string {
  const payload = `${userId}:${hostelId}:${mealType}:${date}`;
  return crypto.createHmac("sha256", ANONYMITY_SECRET).update(payload).digest("hex");
}

/**
 * Computes a one-way cryptographic voter hash for a menu poll.
 */
export function computePollVoterHash(userId: string, pollId: string): string {
  const payload = `${userId}:${pollId}`;
  return crypto.createHmac("sha256", ANONYMITY_SECRET).update(payload).digest("hex");
}

export const MIN_ANONYMITY_THRESHOLD = 5;

/**
 * Differential privacy / Small-group suppression.
 * Prevents de-anonymization in small sample sizes:
 * If fewer than 5 students rate a specific meal, dish, or category,
 * individual score breakdowns are suppressed so committee members
 * cannot deduce who submitted a particular negative or positive rating.
 */
export function applySmallGroupSuppression<T>(
  count: number,
  data: T
): { isSuppressed: boolean; count: number; data: T | null; message?: string } {
  if (count < MIN_ANONYMITY_THRESHOLD) {
    return {
      isSuppressed: true,
      count,
      data: null,
      message: `Breakdown hidden to protect student anonymity (requires at least ${MIN_ANONYMITY_THRESHOLD} ratings, currently ${count}).`,
    };
  }
  return {
    isSuppressed: false,
    count,
    data,
  };
}

