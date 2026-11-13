import webpush from "web-push";
import { db } from "./db";
import { getISTNow, MealTypeString, HostelMealTimings, DEFAULT_MEAL_TIMINGS } from "./time";

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || "";
const vapidSubject = process.env.VAPID_SUBJECT || "mailto:support@messmate.local";

if (vapidPublicKey && vapidPrivateKey) {
  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
}

export interface ReminderPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  data?: {
    url: string;
    mealType: string;
    hostelSlug: string;
  };
}

export async function sendPushNotification(
  subscription: { endpoint: string; p256dh: string; auth: string },
  payload: ReminderPayload
): Promise<boolean> {
  if (!vapidPublicKey || !vapidPrivateKey) {
    console.warn("VAPID keys not configured, skipping push delivery.");
    return false;
  }

  try {
    await webpush.sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: subscription.p256dh,
          auth: subscription.auth,
        },
      },
      JSON.stringify(payload)
    );
    return true;
  } catch (error: any) {
    if (error.statusCode === 404 || error.statusCode === 410) {
      // Subscription expired or unsubscribed, remove from DB
      await db.pushSubscription.deleteMany({
        where: { endpoint: subscription.endpoint },
      });
    }
    console.error("Failed to send push notification:", error);
    return false;
  }
}

/**
 * Idempotent cron processor called every 5 minutes by cron-job.org.
 * Only sends one notification per student per meal per day.
 */
export async function processMealRemindersCron() {
  const { date: todayDate, time: currentTime, dayOfWeek } = getISTNow();

  const activeHostels = await db.hostel.findMany({
    where: { status: "ACTIVE" },
    include: {
      pushSubscriptions: {
        include: { user: true },
      },
    },
  });

  const mealTypes: MealTypeString[] = ["BREAKFAST", "LUNCH", "SNACKS", "DINNER"];
  let sentCount = 0;
  let skippedCount = 0;

  for (const hostel of activeHostels) {
    const timings: HostelMealTimings =
      (hostel.mealTimings as unknown as HostelMealTimings) || DEFAULT_MEAL_TIMINGS;

    for (const mealType of mealTypes) {
      const mealTiming = timings[mealType.toLowerCase() as keyof HostelMealTimings];
      if (!mealTiming) continue;

      // Check if current time is within [mealStart - 10m, mealStart + 45m]
      const [startHour, startMin] = mealTiming.start.split(":").map(Number);
      const startMinutes = startHour * 60 + startMin;

      const [curHour, curMin] = currentTime.split(":").map(Number);
      const currentMinutes = curHour * 60 + curMin;

      // Window to notify: 10 mins before meal starts up to 45 mins after meal starts
      const isMealReminderWindow =
        currentMinutes >= startMinutes - 10 && currentMinutes <= startMinutes + 45;

      if (!isMealReminderWindow) continue;

      // Fetch today's menu for this meal
      const menuItem = await db.menuItem.findFirst({
        where: {
          hostelId: hostel.id,
          dayOfWeek: dayOfWeek as any,
          mealType: mealType as any,
        },
      });

      const dishList = menuItem?.items?.join(", ") || "Today's special spread";

      for (const sub of hostel.pushSubscriptions) {
        // IDEMPOTENCY CHECK: Ensure we have never notified this user for this meal today
        const existingLog = await db.notificationLog.findUnique({
          where: {
            hostelId_mealType_date_userId: {
              hostelId: hostel.id,
              mealType: mealType as any,
              date: todayDate,
              userId: sub.userId,
            },
          },
        });

        if (existingLog) {
          skippedCount++;
          continue;
        }

        // Atomically create log before sending to ensure no race conditions
        try {
          await db.notificationLog.create({
            data: {
              hostelId: hostel.id,
              mealType: mealType as any,
              date: todayDate,
              userId: sub.userId,
            },
          });

          const payload: ReminderPayload = {
            title: `🍽️ ${mealType} is live at ${hostel.name}!`,
            body: `Serving: ${dishList}. Tap to rate in under 10 seconds!`,
            data: {
              url: `/h/${hostel.slug}/rate?meal=${mealType}`,
              mealType,
              hostelSlug: hostel.slug,
            },
          };

          const sent = await sendPushNotification(
            { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
            payload
          );

          if (sent) sentCount++;
        } catch (err) {
          // Unique constraint violation means another runner already sent it
          skippedCount++;
        }
      }
    }
  }

  return {
    success: true,
    currentTime,
    todayDate,
    sentCount,
    skippedCount,
  };
}

