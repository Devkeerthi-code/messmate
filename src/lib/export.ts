import { db } from "./db";
import { applySmallGroupSuppression } from "./anonymity";

/**
 * Generates an aggregated, privacy-compliant CSV report for the mess committee.
 * NEVER exports student identifiers, roll numbers, or individual un-aggregated ratings.
 */
export async function generateAggregatedCsv(hostelId: string): Promise<string> {
  const ratings = await db.mealRating.findMany({
    where: { hostelId },
    orderBy: { createdAt: "desc" },
  });

  // Group by date and mealType
  const sliceMap = new Map<
    string,
    {
      date: string;
      mealType: string;
      ratings: number[];
      dishUps: Record<string, number>;
      dishDowns: Record<string, number>;
      tags: Record<string, number>;
      hygieneCount: number;
    }
  >();

  for (const r of ratings) {
    const key = `${r.date}_${r.mealType}`;
    if (!sliceMap.has(key)) {
      sliceMap.set(key, {
        date: r.date,
        mealType: r.mealType,
        ratings: [],
        dishUps: {},
        dishDowns: {},
        tags: {},
        hygieneCount: 0,
      });
    }

    const slice = sliceMap.get(key)!;
    slice.ratings.push(r.rating);
    if (r.hasHygieneIssue) slice.hygieneCount++;

    for (const tag of r.tags) {
      slice.tags[tag] = (slice.tags[tag] || 0) + 1;
    }

    if (r.dishFeedback && typeof r.dishFeedback === "object") {
      const feedback = r.dishFeedback as Record<string, "UP" | "DOWN">;
      for (const [dish, vote] of Object.entries(feedback)) {
        if (vote === "UP") slice.dishUps[dish] = (slice.dishUps[dish] || 0) + 1;
        if (vote === "DOWN") slice.dishDowns[dish] = (slice.dishDowns[dish] || 0) + 1;
      }
    }
  }

  const rows: string[] = [];
  rows.push(
    "Date,Meal Type,Total Ratings,Average Rating,Hygiene Issues,Top Tags,Small Group Protection"
  );

  for (const slice of sliceMap.values()) {
    const count = slice.ratings.length;
    const avg = count > 0 ? (slice.ratings.reduce((a, b) => a + b, 0) / count).toFixed(2) : "0.00";
    
    // Check small-group suppression (< 5 ratings)
    const suppression = applySmallGroupSuppression(count, slice.tags);

    const sortedTags = Object.entries(slice.tags)
      .sort((a, b) => b[1] - a[1])
      .map(([tag, c]) => `${tag} (${c})`)
      .slice(0, 3)
      .join("; ");

    if (suppression.isSuppressed) {
      rows.push(
        `"${slice.date}","${slice.mealType}",${count},"${avg}",${slice.hygieneCount},"[HIDDEN: <5 ratings]","SUPPRESSED"`
      );
    } else {
      rows.push(
        `"${slice.date}","${slice.mealType}",${count},"${avg}",${slice.hygieneCount},"${sortedTags || "None"}","INCLUDED"`
      );
    }
  }

  return rows.join("\n");
}

