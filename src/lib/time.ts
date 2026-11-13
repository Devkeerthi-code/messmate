export type DayOfWeekString =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

export type MealTypeString = "BREAKFAST" | "LUNCH" | "SNACKS" | "DINNER";

export interface MealTiming {
  start: string; // "07:30"
  end: string; // "09:30"
  ratingStart: string; // "07:30"
  ratingEnd: string; // "10:30"
}

export interface HostelMealTimings {
  breakfast: MealTiming;
  lunch: MealTiming;
  snacks: MealTiming;
  dinner: MealTiming;
}

export const DEFAULT_MEAL_TIMINGS: HostelMealTimings = {
  breakfast: {
    start: "07:30",
    end: "09:30",
    ratingStart: "07:30",
    ratingEnd: "10:30",
  },
  lunch: {
    start: "12:30",
    end: "14:30",
    ratingStart: "12:30",
    ratingEnd: "15:30",
  },
  snacks: {
    start: "17:00",
    end: "18:30",
    ratingStart: "17:00",
    ratingEnd: "19:30",
  },
  dinner: {
    start: "19:30",
    end: "21:30",
    ratingStart: "19:30",
    ratingEnd: "22:30",
  },
};

/**
 * Returns the current date, time, and day of week in Indian Standard Time (IST, UTC+5:30).
 */
export function getISTNow(): {
  date: string; // "YYYY-MM-DD"
  time: string; // "HH:mm"
  dayOfWeek: DayOfWeekString;
  timestamp: number;
} {
  const now = new Date();
  // IST offset is UTC+5.5 hours = 330 minutes
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istDate = new Date(now.getTime() + istOffset);

  const year = istDate.getUTCFullYear();
  const month = String(istDate.getUTCMonth() + 1).padStart(2, "0");
  const day = String(istDate.getUTCDate()).padStart(2, "0");
  const hours = String(istDate.getUTCHours()).padStart(2, "0");
  const minutes = String(istDate.getUTCMinutes()).padStart(2, "0");

  const days: DayOfWeekString[] = [
    "SUNDAY",
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
  ];
  const dayOfWeek = days[istDate.getUTCDay()];

  return {
    date: `${year}-${month}-${day}`,
    time: `${hours}:${minutes}`,
    dayOfWeek,
    timestamp: now.getTime(),
  };
}

/**
 * Validates whether the current IST time is inside the meal's rating window.
 */
export function isRatingWindowOpen(
  mealType: MealTypeString,
  timings: HostelMealTimings = DEFAULT_MEAL_TIMINGS,
  currentTimeStr?: string
): {
  isOpen: boolean;
  message: string;
  ratingStart: string;
  ratingEnd: string;
} {
  const { time: istTime } = getISTNow();
  const currentTime = currentTimeStr || istTime;
  const timing = timings[mealType.toLowerCase() as keyof HostelMealTimings] || DEFAULT_MEAL_TIMINGS[mealType.toLowerCase() as keyof HostelMealTimings];

  const { ratingStart, ratingEnd } = timing;

  // Comparison in HH:mm
  const isOpen = currentTime >= ratingStart && currentTime <= ratingEnd;

  let message = "";
  if (currentTime < ratingStart) {
    message = `Rating window opens at ${ratingStart} IST.`;
  } else if (currentTime > ratingEnd) {
    message = `Rating window closed at ${ratingEnd} IST.`;
  } else {
    message = `Rating window open until ${ratingEnd} IST.`;
  }

  return {
    isOpen,
    message,
    ratingStart,
    ratingEnd,
  };
}

/**
 * Checks if a rating is still within the 2-hour edit window.
 */
export function isRatingEditable(createdAt: Date): boolean {
  const twoHoursMs = 2 * 60 * 60 * 1000;
  return Date.now() - new Date(createdAt).getTime() <= twoHoursMs;
}

