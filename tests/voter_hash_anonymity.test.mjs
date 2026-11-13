import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("Schema Verification: No User ID Stored in Ratings or Votes", () => {
  const schemaPath = path.resolve(process.cwd(), "prisma/schema.prisma");
  const schemaContent = fs.readFileSync(schemaPath, "utf8");

  test("MealRating model does NOT have userId field or User relation", () => {
    const mealRatingModel = schemaContent.match(/model MealRating \{[\s\S]*?\n\}/)?.[0];
    assert.ok(mealRatingModel, "MealRating model must exist in schema.prisma");

    // Check that neither userId nor user relation exists
    assert.equal(
      mealRatingModel.includes("userId"),
      false,
      "CRITICAL SECURITY: MealRating must NEVER contain a userId field"
    );
    assert.equal(
      mealRatingModel.includes("User"),
      false,
      "CRITICAL SECURITY: MealRating must NEVER have a relation to the User table"
    );

    // Verify voterHash is present and indexed
    assert.ok(
      mealRatingModel.includes("voterHash"),
      "MealRating must use cryptographic voterHash"
    );
    assert.ok(
      mealRatingModel.includes("@@unique([hostelId, mealType, date, voterHash])"),
      "MealRating must enforce unique constraint on voterHash"
    );
  });

  test("PollVote model does NOT have userId field or User relation", () => {
    const pollVoteModel = schemaContent.match(/model PollVote \{[\s\S]*?\n\}/)?.[0];
    assert.ok(pollVoteModel, "PollVote model must exist in schema.prisma");

    assert.equal(
      pollVoteModel.includes("userId"),
      false,
      "CRITICAL SECURITY: PollVote must NEVER contain a userId field"
    );
    assert.equal(
      pollVoteModel.includes("User"),
      false,
      "CRITICAL SECURITY: PollVote must NEVER have a relation to the User table"
    );

    assert.ok(
      pollVoteModel.includes("@@unique([pollId, voterHash])"),
      "PollVote must enforce unique constraint on pollId and voterHash"
    );
  });
});

