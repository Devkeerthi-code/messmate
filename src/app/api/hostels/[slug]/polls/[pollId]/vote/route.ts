import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { computePollVoterHash } from "@/lib/anonymity";
import { trackUsageMetric } from "@/lib/usage";

const voteSchema = z.object({
  optionId: z.string().min(1, "Option ID is required"),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string; pollId: string }> }
) {
  try {
    const { slug, pollId } = await params;
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: "You must be signed in to vote." },
        { status: 401 }
      );
    }

    const poll = await db.poll.findUnique({
      where: { id: pollId },
      include: {
        hostel: {
          include: {
            users: { where: { userId: session.userId } },
          },
        },
      },
    });

    if (!poll || poll.hostel.slug.toLowerCase() !== slug.toLowerCase()) {
      return NextResponse.json({ error: "Poll not found" }, { status: 404 });
    }

    if (!poll.isActive || new Date(poll.closesAt) <= new Date()) {
      return NextResponse.json(
        { error: "This poll is now closed for voting." },
        { status: 400 }
      );
    }

    if (poll.hostel.users.length === 0 && !session.isPlatformAdmin) {
      return NextResponse.json(
        { error: "You must be a member of this hostel to vote." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = voteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const { optionId } = parsed.data;

    // Validate option exists
    const options = (poll.options as Array<{ id: string; label: string }>) || [];
    if (!options.some((opt) => opt.id === optionId)) {
      return NextResponse.json({ error: "Invalid poll option" }, { status: 400 });
    }

    // Cryptographic 1-way voter hash: HMAC(ANONYMITY_SECRET, userId + ":" + pollId)
    const voterHash = computePollVoterHash(session.userId, poll.id);

    // Save vote (Unique constraint on [pollId, voterHash] guarantees exactly one vote per student)
    try {
      await db.pollVote.create({
        data: {
          pollId: poll.id,
          optionId,
          voterHash,
        },
      });
    } catch (err: any) {
      if (err.code === "P2002") {
        return NextResponse.json(
          { error: "You have already cast your vote in this poll." },
          { status: 400 }
        );
      }
      throw err;
    }

    await trackUsageMetric("POLL_VOTED", poll.hostelId);

    // Fetch updated tallies
    const updatedVotes = await db.pollVote.findMany({
      where: { pollId: poll.id },
    });

    const voteCounts: Record<string, number> = {};
    for (const v of updatedVotes) {
      voteCounts[v.optionId] = (voteCounts[v.optionId] || 0) + 1;
    }

    const optionsWithCounts = options.map((opt) => ({
      ...opt,
      votesCount: voteCounts[opt.id] || 0,
    }));

    return NextResponse.json({
      success: true,
      options: optionsWithCounts,
      totalVotes: updatedVotes.length,
      userVotedOptionId: optionId,
    });
  } catch (error: any) {
    console.error("Poll vote failed:", error);
    return NextResponse.json(
      { error: "Failed to record vote." },
      { status: 500 }
    );
  }
}

