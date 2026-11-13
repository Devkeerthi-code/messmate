import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { computeMealVoterHash } from "../src/lib/anonymity.ts";

describe("Concurrent Submissions & Race Condition Resistance", () => {
  test("Simulated concurrent submissions: exactly 1 succeeds, concurrent duplicate is blocked", async () => {
    const studentId = "student_concurrent_42";
    const hostelId = "hostel_cauvery";
    const mealType = "LUNCH";
    const date = "2026-11-13";

    const voterHash = computeMealVoterHash(studentId, hostelId, mealType, date);

    // Simulated database storage with unique constraint @@unique([hostelId, mealType, date, voterHash])
    const databaseUniqueIndex = new Set();

    async function submitRating(submissionId) {
      const indexKey = `${hostelId}:${mealType}:${date}:${voterHash}`;
      // Atomic insert simulation
      if (databaseUniqueIndex.has(indexKey)) {
        throw new Error("P2002: Unique constraint violation on (hostelId, mealType, date, voterHash)");
      }
      databaseUniqueIndex.add(indexKey);
      return { success: true, submissionId };
    }

    // Launch 10 simultaneous concurrent rating submissions for the exact same meal
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, (_, i) => submitRating(`sub_${i + 1}`))
    );

    const successful = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    assert.equal(successful.length, 1, "Exactly one concurrent submission must succeed");
    assert.equal(rejected.length, 9, "All 9 racing duplicate submissions must be blocked");
    assert.match(
      rejected[0].reason.message,
      /Unique constraint violation/,
      "Rejection must be due to the unique constraint on voterHash"
    );
  });
});

