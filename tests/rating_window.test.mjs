import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  isRatingWindowOpen,
  isRatingEditable,
  DEFAULT_MEAL_TIMINGS,
} from "../src/lib/time.ts";

describe("IST Meal Rating Window & 2-Hour Edit Window", () => {
  test("Rating window is OPEN when current time is inside ratingStart and ratingEnd", () => {
    // Breakfast window: 07:30 to 10:30
    const status = isRatingWindowOpen("BREAKFAST", DEFAULT_MEAL_TIMINGS, "08:15");
    assert.equal(status.isOpen, true);
    assert.match(status.message, /window open until 10:30 IST/);
  });

  test("Rating window is CLOSED before ratingStart", () => {
    // Breakfast window: 07:30 to 10:30; checking at 06:45
    const status = isRatingWindowOpen("BREAKFAST", DEFAULT_MEAL_TIMINGS, "06:45");
    assert.equal(status.isOpen, false);
    assert.match(status.message, /opens at 07:30 IST/);
  });

  test("Rating window is CLOSED after ratingEnd", () => {
    // Lunch window: 12:30 to 15:30; checking at 16:00
    const status = isRatingWindowOpen("LUNCH", DEFAULT_MEAL_TIMINGS, "16:00");
    assert.equal(status.isOpen, false);
    assert.match(status.message, /closed at 15:30 IST/);
  });

  test("Rating is editable within 2 hours of creation", () => {
    const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000);
    assert.equal(isRatingEditable(thirtyMinsAgo), true);

    const oneHourFiftyMinsAgo = new Date(Date.now() - 110 * 60 * 1000);
    assert.equal(isRatingEditable(oneHourFiftyMinsAgo), true);
  });

  test("Rating is NOT editable after 2 hours from submission", () => {
    const twoHoursFiveMinsAgo = new Date(Date.now() - 125 * 60 * 1000);
    assert.equal(isRatingEditable(twoHoursFiveMinsAgo), false);

    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    assert.equal(isRatingEditable(yesterday), false);
  });
});

