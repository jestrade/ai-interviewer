import { getFirestore } from "firebase-admin/firestore";
import { HttpsError } from "firebase-functions/v2/https";
import { COLLECTIONS } from "../constants.js";

/** Calendar month in UTC, e.g. "2026-12". Counts reset when it changes. */
export const currentMonth = (now = new Date()) => now.toISOString().slice(0, 7);

/**
 * Pure decision for one new interview. `usage` is the stored `{ month, interviews }`
 * (or undefined); `limit` 0 means unlimited. Returns the usage to store, or
 * `{ allowed: false }` when the month's interviews are used up.
 */
export const nextMonthlyUsage = (usage, month, limit) => {
  const used = usage?.month === month ? usage.interviews ?? 0 : 0;
  if (limit > 0 && used >= limit) return { allowed: false, used };
  return { allowed: true, usage: { month, interviews: used + 1 } };
};

export const limitReachedMessage = (limit) =>
  `You have used your ${limit} interviews for this month. Your limit resets on the 1st (UTC).`;

/**
 * Counts one interview against the user's monthly limit, atomically, or throws
 * `resource-exhausted` when it is used up. Admins are never limited.
 */
export async function reserveMonthlyInterview({ email, isAdmin, limit, now = new Date() }) {
  if (isAdmin || limit <= 0) return;
  const db = getFirestore();
  const ref = db.collection(COLLECTIONS.users).doc(email);
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const decision = nextMonthlyUsage(snapshot.data()?.monthlyUsage, currentMonth(now), limit);
    if (!decision.allowed) throw new HttpsError("resource-exhausted", limitReachedMessage(limit));
    transaction.set(ref, { email, monthlyUsage: decision.usage }, { merge: true });
  });
}
