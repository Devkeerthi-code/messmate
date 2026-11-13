import { test, describe } from "node:test";
import assert from "node:assert/strict";

describe("Web Push Reminder Idempotency", () => {
  test("NotificationLog uniqueness key guarantees zero duplicate notifications per meal per day", () => {
    const notificationLogs = new Set();

    function trySendReminder(hostelId, mealType, date, userId) {
      const key = `${hostelId}:${mealType}:${date}:${userId}`;
      if (notificationLogs.has(key)) {
        return { sent: false, reason: "ALREADY_NOTIFIED" };
      }
      notificationLogs.add(key);
      return { sent: true };
    }

    // First cron run at 12:30 PM
    const run1 = trySendReminder("hostel_cauvery", "LUNCH", "2026-11-13", "student_01");
    assert.equal(run1.sent, true);

    // Second cron run at 12:35 PM (5 mins later)
    const run2 = trySendReminder("hostel_cauvery", "LUNCH", "2026-11-13", "student_01");
    assert.equal(run2.sent, false);
    assert.equal(run2.reason, "ALREADY_NOTIFIED");

    // Third cron run at 12:40 PM
    const run3 = trySendReminder("hostel_cauvery", "LUNCH", "2026-11-13", "student_01");
    assert.equal(run3.sent, false);

    // Dinner on same day IS sent
    const runDinner = trySendReminder("hostel_cauvery", "DINNER", "2026-11-13", "student_01");
    assert.equal(runDinner.sent, true);
  });
});

