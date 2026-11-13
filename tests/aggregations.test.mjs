import { test, describe } from "node:test";
import assert from "node:assert/strict";

describe("Committee Analytics & Aggregation Queries", () => {
  const sampleRatings = [
    {
      dishFeedback: { "Paneer Butter Masala": "UP", "Phulka Roti": "UP" },
      tags: ["TASTY"],
      hasHygieneIssue: false,
    },
    {
      dishFeedback: { "Paneer Butter Masala": "UP", "Phulka Roti": "DOWN" },
      tags: ["TOO_OILY"],
      hasHygieneIssue: false,
    },
    {
      dishFeedback: { "Paneer Butter Masala": "UP", "Phulka Roti": "DOWN" },
      tags: ["COLD", "HYGIENE_ISSUE"],
      hasHygieneIssue: true,
    },
    {
      dishFeedback: { "Paneer Butter Masala": "DOWN", "Phulka Roti": "UP" },
      tags: ["TOO_OILY"],
      hasHygieneIssue: false,
    },
    {
      dishFeedback: { "Paneer Butter Masala": "UP", "Phulka Roti": "DOWN" },
      tags: ["TASTY"],
      hasHygieneIssue: false,
    },
  ];

  test("Aggregates dish approval rates accurately", () => {
    const dishStats = {};

    for (const r of sampleRatings) {
      for (const [dish, vote] of Object.entries(r.dishFeedback)) {
        if (!dishStats[dish]) dishStats[dish] = { up: 0, down: 0, total: 0 };
        dishStats[dish].total++;
        if (vote === "UP") dishStats[dish].up++;
        if (vote === "DOWN") dishStats[dish].down++;
      }
    }

    assert.equal(dishStats["Paneer Butter Masala"].total, 5);
    assert.equal(dishStats["Paneer Butter Masala"].up, 4);
    assert.equal(dishStats["Paneer Butter Masala"].down, 1);
    const paneerApproval = Math.round(
      (dishStats["Paneer Butter Masala"].up / dishStats["Paneer Butter Masala"].total) * 100
    );
    assert.equal(paneerApproval, 80);

    assert.equal(dishStats["Phulka Roti"].total, 5);
    assert.equal(dishStats["Phulka Roti"].up, 2);
    assert.equal(dishStats["Phulka Roti"].down, 3);
    const rotiApproval = Math.round(
      (dishStats["Phulka Roti"].up / dishStats["Phulka Roti"].total) * 100
    );
    assert.equal(rotiApproval, 40);
  });

  test("Counts tag frequencies and hygiene incidents", () => {
    const tagCounts = {};
    let hygieneTotal = 0;

    for (const r of sampleRatings) {
      if (r.hasHygieneIssue) hygieneTotal++;
      for (const t of r.tags) {
        tagCounts[t] = (tagCounts[t] || 0) + 1;
      }
    }

    assert.equal(hygieneTotal, 1);
    assert.equal(tagCounts["TASTY"], 2);
    assert.equal(tagCounts["TOO_OILY"], 2);
    assert.equal(tagCounts["COLD"], 1);
    assert.equal(tagCounts["HYGIENE_ISSUE"], 1);
  });
});

