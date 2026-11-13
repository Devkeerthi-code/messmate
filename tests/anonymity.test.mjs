import { test, describe } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  computeMealVoterHash,
  computePollVoterHash,
  applySmallGroupSuppression,
  MIN_ANONYMITY_THRESHOLD,
} from "../src/lib/anonymity.ts";

describe("Cryptographic Anonymity & Small Group Suppression", () => {
  test("Meal voter hash is deterministic for same student and meal", () => {
    const userId = "user_student_123";
    const hostelId = "hostel_cauvery";
    const mealType = "LUNCH";
    const date = "2026-11-13";

    const hash1 = computeMealVoterHash(userId, hostelId, mealType, date);
    const hash2 = computeMealVoterHash(userId, hostelId, mealType, date);

    assert.equal(hash1, hash2, "Hashes must match to enforce one vote per student");
    assert.equal(typeof hash1, "string");
    assert.equal(hash1.length, 64, "SHA-256 output must be 64 hex characters");
  });

  test("Meal voter hash does not contain user ID plaintext (one-way)", () => {
    const userId = "secret_student_roll_21BCE042";
    const hash = computeMealVoterHash(userId, "hostel_cauvery", "LUNCH", "2026-11-13");

    assert.equal(hash.includes(userId), false, "Hash must never leak user ID in plaintext");
    assert.equal(hash.includes("21BCE042"), false, "Hash must never leak roll number");
  });

  test("Meal voter hash is unlinkable across different meals (independent hashes)", () => {
    const userId = "user_student_123";
    const lunchHash = computeMealVoterHash(userId, "hostel_cauvery", "LUNCH", "2026-11-13");
    const dinnerHash = computeMealVoterHash(userId, "hostel_cauvery", "DINNER", "2026-11-13");

    assert.notEqual(
      lunchHash,
      dinnerHash,
      "Voter hashes must be uncorrelated across meals to prevent linkage attacks"
    );
  });

  test("Poll voter hash is deterministic per poll and student", () => {
    const userId = "user_student_456";
    const pollId = "poll_sunday_special";

    const hash1 = computePollVoterHash(userId, pollId);
    const hash2 = computePollVoterHash(userId, pollId);

    assert.equal(hash1, hash2);
    assert.equal(hash1.includes(userId), false);
  });

  test("Small group suppression hides breakdown for fewer than 5 ratings", () => {
    assert.equal(MIN_ANONYMITY_THRESHOLD, 5);

    const smallSlice = { avgScore: 4.2, tags: { TOO_OILY: 2 } };
    const result1 = applySmallGroupSuppression(3, smallSlice);

    assert.equal(result1.isSuppressed, true);
    assert.equal(result1.data, null);
    assert.match(result1.message, /requires at least 5 ratings/);

    const zeroSlice = applySmallGroupSuppression(0, smallSlice);
    assert.equal(zeroSlice.isSuppressed, true);
    assert.equal(zeroSlice.data, null);
  });

  test("Small group suppression exposes breakdown when ratings >= 5", () => {
    const validSlice = { avgScore: 4.2, tags: { TOO_OILY: 2, TASTY: 5 } };
    const result = applySmallGroupSuppression(5, validSlice);

    assert.equal(result.isSuppressed, false);
    assert.notEqual(result.data, null);
    assert.equal(result.data.avgScore, 4.2);
  });
});

