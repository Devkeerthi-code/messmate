import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { generateAggregatedCsv } from "@/lib/export";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const hostel = await db.hostel.findUnique({
    where: { slug: slug.toLowerCase() },
    include: {
      users: { where: { userId: session.userId } },
    },
  });

  if (!hostel) {
    return NextResponse.json({ error: "Hostel not found" }, { status: 404 });
  }

  const membership = hostel.users[0];
  const isAuthorized =
    membership?.role === "ADMIN" ||
    membership?.role === "COMMITTEE" ||
    session.isPlatformAdmin;

  if (!isAuthorized) {
    return NextResponse.json(
      { error: "Forbidden: Committee access required to export data." },
      { status: 403 }
    );
  }

  const csvContent = await generateAggregatedCsv(hostel.id);

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="messmate_${hostel.slug}_aggregated_report.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

