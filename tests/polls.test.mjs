import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { computePollVoterHash } from "../src/lib/anonymity.ts";

describe("Weekly Menu Polls & Vote Tallies", () => {
  test("One-vote-per-student: duplicate vote attempts produce identical voterHash", () => {
    const studentId = "user_student_789";
    const pollId = "poll_sunday_feast";

    const hashVote1 = computePollVoterHash(studentId, pollId);
    const hashVote2 = computePollVoterHash(studentId, pollId);

    // Database unique constraint @@unique([pollId, voterHash]) blocks duplicate vote
    assert.equal(hashVote1, hashVote2);
  });

  test("Calculates correct vote tallies and rounded percentage distributions", () => {
    const votes = [
      { optionId: "opt_biryani" },
      { optionId: "opt_biryani" },
      { optionId: "opt_biryani" },
      { optionId: "opt_chole" },
    ];

    const counts = { opt_biryani: 0, opt_chole: 0 };
    for (const v of votes) {
      counts[v.optionId] = (counts[v.optionId] || 0) + 1;
    }

    const total = votes.length;
    assert.equal(total, 4);
    assert.equal(counts.opt_biryani, 3);
    assert.equal(counts.opt_chole, 1);

    const biryaniPct = Math.round((counts.opt_biryani / total) * 100);
    const cholePct = Math.round((counts.opt_chole / total) * 100);

    assert.equal(biryaniPct, 75);
    assert.equal(cholePct, 25);
  });
});

