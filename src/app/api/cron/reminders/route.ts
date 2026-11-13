import { NextResponse } from "next/server";
import { processMealRemindersCron } from "@/lib/push";

export async function GET(req: Request) {
  return handleCron(req);
}

export async function POST(req: Request) {
  return handleCron(req);
}

async function handleCron(req: Request) {
  const authHeader = req.headers.get("authorization");
  const cronSecretHeader = req.headers.get("x-cron-secret");
  const expectedSecret = process.env.CRON_SECRET;

  const token = authHeader?.replace(/^Bearer\s+/i, "") || cronSecretHeader;

  // Protect route using CRON_SECRET
  if (!expectedSecret || token !== expectedSecret) {
    return NextResponse.json(
      { error: "Unauthorized: Invalid or missing CRON_SECRET." },
      { status: 401 }
    );
  }

  try {
    const result = await processMealRemindersCron();
    return NextResponse.json({
      success: true,
      message: "Meal reminders processed idempotently.",
      ...result,
    });
  } catch (error: any) {
    console.error("Cron processing failed:", error);
    return NextResponse.json(
      { error: "Cron execution failed: " + error.message },
      { status: 500 }
    );
  }
}

