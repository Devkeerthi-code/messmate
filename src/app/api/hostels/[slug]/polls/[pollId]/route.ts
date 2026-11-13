import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { computePollVoterHash } from "@/lib/anonymity";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string; pollId: string }> }
) {
  const { slug, pollId } = await params;
  const poll = await db.poll.findUnique({
    where: { id: pollId },
    include: {
      votes: true,
      hostel: true,
    },
  });

  if (!poll || poll.hostel.slug.toLowerCase() !== slug.toLowerCase()) {
    return NextResponse.json({ error: "Poll not found" }, { status: 404 });
  }

  const session = await getSession();
  const rawOptions = (poll.options as Array<{ id: string; label: string }>) || [];
  const voteCounts: Record<string, number> = {};
  for (const v of poll.votes) {
    voteCounts[v.optionId] = (voteCounts[v.optionId] || 0) + 1;
  }

  let userVotedOptionId: string | null = null;
  if (session) {
    const userHash = computePollVoterHash(session.userId, poll.id);
    const userVote = poll.votes.find((v) => v.voterHash === userHash);
    if (userVote) userVotedOptionId = userVote.optionId;
  }

  const optionsWithCounts = rawOptions.map((opt) => ({
    ...opt,
    votesCount: voteCounts[opt.id] || 0,
  }));

  return NextResponse.json({
    id: poll.id,
    title: poll.title,
    description: poll.description,
    options: optionsWithCounts,
    closesAt: poll.closesAt.toISOString(),
    isActive: poll.isActive && new Date(poll.closesAt) > new Date(),
    totalVotes: poll.votes.length,
    userVotedOptionId,
  });
}

