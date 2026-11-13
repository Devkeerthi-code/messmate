import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { computePollVoterHash } from "@/lib/anonymity";
import { trackUsageMetric } from "@/lib/usage";

const createPollSchema = z.object({
  title: z.string().min(5, "Poll title must be at least 5 characters"),
  description: z.string().optional(),
  options: z.array(z.string().min(1)).min(2, "Poll must have at least 2 options"),
  closesAt: z.string(), // ISO date
});

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const hostel = await db.hostel.findUnique({
    where: { slug: slug.toLowerCase() },
  });

  if (!hostel) {
    return NextResponse.json({ error: "Hostel not found" }, { status: 404 });
  }

  const session = await getSession();

  const polls = await db.poll.findMany({
    where: { hostelId: hostel.id },
    orderBy: { createdAt: "desc" },
    include: {
      votes: true,
    },
  });

  const formatted = polls.map((p) => {
    const rawOptions = (p.options as Array<{ id: string; label: string }>) || [];
    const voteCounts: Record<string, number> = {};
    for (const v of p.votes) {
      voteCounts[v.optionId] = (voteCounts[v.optionId] || 0) + 1;
    }

    let userVotedOptionId: string | null = null;
    if (session) {
      const userHash = computePollVoterHash(session.userId, p.id);
      const userVote = p.votes.find((v) => v.voterHash === userHash);
      if (userVote) userVotedOptionId = userVote.optionId;
    }

    const optionsWithCounts = rawOptions.map((opt) => ({
      ...opt,
      votesCount: voteCounts[opt.id] || 0,
    }));

    return {
      id: p.id,
      title: p.title,
      description: p.description,
      options: optionsWithCounts,
      closesAt: p.closesAt.toISOString(),
      isActive: p.isActive && new Date(p.closesAt) > new Date(),
      totalVotes: p.votes.length,
      userVotedOptionId,
    };
  });

  return NextResponse.json({ polls: formatted });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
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
        { error: "Forbidden: Committee or Admin access required to create polls." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = createPollSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const { title, description, options, closesAt } = parsed.data;

    const formattedOptions = options.map((label, idx) => ({
      id: `opt_${idx + 1}`,
      label: label.trim(),
    }));

    const poll = await db.poll.create({
      data: {
        hostelId: hostel.id,
        title,
        description: description || null,
        options: formattedOptions,
        closesAt: new Date(closesAt),
        isActive: true,
      },
    });

    await trackUsageMetric("POLL_CREATED", hostel.id, { title });

    return NextResponse.json({ success: true, poll });
  } catch (error: any) {
    console.error("Poll creation failed:", error);
    return NextResponse.json(
      { error: "Failed to create poll: " + error.message },
      { status: 500 }
    );
  }
}

