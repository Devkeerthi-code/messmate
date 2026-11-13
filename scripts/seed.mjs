import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const prisma = new PrismaClient();

const ANONYMITY_SECRET =
  process.env.ANONYMITY_SECRET || "7f3fa8b41440034e871e9bfb8f991834295da8cb7da9bf6971aeeb125f8cc50a";

function computeMealVoterHash(userId, hostelId, mealType, date) {
  const payload = `${userId}:${hostelId}:${mealType}:${date}`;
  return crypto.createHmac("sha256", ANONYMITY_SECRET).update(payload).digest("hex");
}

function computePollVoterHash(userId, pollId) {
  const payload = `${userId}:${pollId}`;
  return crypto.createHmac("sha256", ANONYMITY_SECRET).update(payload).digest("hex");
}

async function main() {
  console.log("🌱 Seeding MessMate Database...");

  const defaultPasswordHash = await bcrypt.hash("password123", 10);

  // 1. Platform Superadmin
  const platformAdmin = await prisma.user.upsert({
    where: { email: "pdevkeerthi7@gmail.com" },
    create: {
      name: "Platform Superadmin",
      email: "pdevkeerthi7@gmail.com",
      passwordHash: defaultPasswordHash,
      isPlatformAdmin: true,
    },
    update: {
      isPlatformAdmin: true,
    },
  });

  // 2. DEMO HOSTEL #1: Cauvery Hostel
  const cauvery = await prisma.hostel.upsert({
    where: { slug: "cauvery" },
    create: {
      name: "Cauvery Hostel — Tech Campus [DEMO]",
      slug: "cauvery",
      inviteCode: "CAUV-2026",
      status: "ACTIVE",
      mealTimings: {
        breakfast: { start: "07:30", end: "09:30", ratingStart: "07:30", ratingEnd: "10:30" },
        lunch: { start: "12:30", end: "14:30", ratingStart: "12:30", ratingEnd: "15:30" },
        snacks: { start: "17:00", end: "18:30", ratingStart: "17:00", ratingEnd: "19:30" },
        dinner: { start: "19:30", end: "21:30", ratingStart: "19:30", ratingEnd: "22:30" },
      },
    },
    update: {
      name: "Cauvery Hostel — Tech Campus [DEMO]",
      inviteCode: "CAUV-2026",
    },
  });

  // Cauvery Admin & Committee
  const cauveryAdminUser = await prisma.user.upsert({
    where: { email: "admin@cauvery.demo" },
    create: {
      name: "Ramesh Warden",
      email: "admin@cauvery.demo",
      passwordHash: defaultPasswordHash,
    },
    update: {},
  });

  await prisma.userHostel.upsert({
    where: { hostelId_userId: { hostelId: cauvery.id, userId: cauveryAdminUser.id } },
    create: {
      hostelId: cauvery.id,
      userId: cauveryAdminUser.id,
      role: "ADMIN",
      rollNumber: "ADMIN-CAUV-01",
    },
    update: {},
  });

  const cauveryCommitteeUser = await prisma.user.upsert({
    where: { email: "committee@cauvery.demo" },
    create: {
      name: "Ananya Mess Rep",
      email: "committee@cauvery.demo",
      passwordHash: defaultPasswordHash,
    },
    update: {},
  });

  await prisma.userHostel.upsert({
    where: { hostelId_userId: { hostelId: cauvery.id, userId: cauveryCommitteeUser.id } },
    create: {
      hostelId: cauvery.id,
      userId: cauveryCommitteeUser.id,
      role: "COMMITTEE",
      rollNumber: "21BCE042",
      roomNumber: "C-204",
    },
    update: {},
  });

  // Cauvery Students (10 students)
  const cauveryStudents = [];
  for (let i = 1; i <= 10; i++) {
    const studentUser = await prisma.user.upsert({
      where: { email: `student${i}@cauvery.demo` },
      create: {
        name: `Cauvery Student ${i}`,
        email: `student${i}@cauvery.demo`,
        passwordHash: defaultPasswordHash,
      },
      update: {},
    });

    await prisma.userHostel.upsert({
      where: { hostelId_userId: { hostelId: cauvery.id, userId: studentUser.id } },
      create: {
        hostelId: cauvery.id,
        userId: studentUser.id,
        role: "STUDENT",
        rollNumber: `21BCE00${i}`,
        roomNumber: `A-${100 + i}`,
      },
      update: {},
    });

    cauveryStudents.push(studentUser);
  }

  // 3. Cauvery Weekly Menu
  const days = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
  const cauveryMenuData = {
    BREAKFAST: ["Masala Dosa", "Coconut Chutney", "Sambar", "Filter Coffee"],
    LUNCH: ["Paneer Butter Masala", "Dal Tadka", "Steamed Basmati Rice", "Phulka Roti", "Fresh Curd"],
    SNACKS: ["Crispy Samosa", "Green Mint Chutney", "Masala Chai"],
    DINNER: ["Veg Dum Biryani", "Mirchi Ka Salan", "Boondi Raita", "Gulab Jamun"],
  };

  for (const day of days) {
    for (const [meal, items] of Object.entries(cauveryMenuData)) {
      await prisma.menuItem.upsert({
        where: {
          hostelId_dayOfWeek_mealType_weekNumber: {
            hostelId: cauvery.id,
            dayOfWeek: day,
            mealType: meal,
            weekNumber: 1,
          },
        },
        create: {
          hostelId: cauvery.id,
          dayOfWeek: day,
          mealType: meal,
          items,
          weekNumber: 1,
        },
        update: { items },
      });
    }
  }

  // 4. Cauvery Anonymous Ratings (Past 3 days)
  const dates = ["2026-11-11", "2026-11-12", "2026-11-13"];
  const sampleComments = [
    "Paneer was super soft and gravy had the right amount of butter today!",
    "Rotis were cold by 1:45 PM. Please keep them in the warmer.",
    "Dal Tadka was slightly too salty, but jeera rice was great.",
    "Sambar had great aroma and vegetables were well cooked.",
    "Samosas were exceptionally crispy this evening, chai was spot on.",
    "Less quantity left for curd during peak lunch rush.",
    "Gulab jamun was warm and delicious. Sunday special menu was awesome.",
    "Hygiene issue: found hair strand near rice counter ladle. Please inspect.",
  ];

  for (const d of dates) {
    for (const [idx, student] of cauveryStudents.entries()) {
      for (const meal of ["BREAKFAST", "LUNCH", "DINNER"]) {
        const voterHash = computeMealVoterHash(student.id, cauvery.id, meal, d);
        const ratingVal = ((idx + (meal === "LUNCH" ? 2 : 1)) % 5) + 1;
        const hasHygiene = idx === 3 && meal === "LUNCH";
        const tags = [];
        if (ratingVal >= 4) tags.push("TASTY");
        if (ratingVal <= 2) tags.push("COLD");
        if (idx % 2 === 0) tags.push("TOO_OILY");
        if (hasHygiene) tags.push("HYGIENE_ISSUE");

        const comment = hasHygiene
          ? "Found a small hair in the sambar container. Kitchen staff need to wear hairnets."
          : (idx < sampleComments.length ? sampleComments[idx] : null);

        await prisma.mealRating.upsert({
          where: {
            hostelId_mealType_date_voterHash: {
              hostelId: cauvery.id,
              mealType: meal,
              date: d,
              voterHash,
            },
          },
          create: {
            hostelId: cauvery.id,
            mealType: meal,
            date: d,
            voterHash,
            rating: ratingVal,
            dishFeedback: {
              "Paneer Butter Masala": ratingVal >= 3 ? "UP" : "DOWN",
              "Phulka Roti": ratingVal >= 4 ? "UP" : "DOWN",
              "Dal Tadka": ratingVal >= 3 ? "UP" : "DOWN",
            },
            tags,
            comment,
            hasHygieneIssue: hasHygiene,
          },
          update: {},
        });
      }
    }
  }

  // 5. Cauvery Active Sunday Menu Poll
  const sundayPoll = await prisma.poll.upsert({
    where: { id: "cauvery_poll_sunday" },
    create: {
      id: "cauvery_poll_sunday",
      hostelId: cauvery.id,
      title: "Sunday Special: Hyderabadi Dum Biryani vs Chole Bhature with Lassi",
      description: "Vote for what the kitchen should prepare for this Sunday's feast!",
      options: [
        { id: "opt_1", label: "Hyderabadi Veg Dum Biryani with Salan & Raita" },
        { id: "opt_2", label: "Amritsari Chole Bhature with Sweet Punjabi Lassi" },
      ],
      closesAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
    update: {},
  });

  // Cast initial votes
  for (const [idx, student] of cauveryStudents.slice(0, 8).entries()) {
    const voterHash = computePollVoterHash(student.id, sundayPoll.id);
    const chosenOption = idx % 3 === 0 ? "opt_2" : "opt_1";
    await prisma.pollVote.upsert({
      where: {
        pollId_voterHash: {
          pollId: sundayPoll.id,
          voterHash,
        },
      },
      create: {
        pollId: sundayPoll.id,
        optionId: chosenOption,
        voterHash,
      },
      update: {},
    });
  }

  // 6. Cauvery "You Said, We Did" Action Items
  await prisma.actionItem.createMany({
    data: [
      {
        hostelId: cauvery.id,
        studentFeedback: "Rotis were stiff and cold when arriving after 8:30 PM.",
        actionTaken: "Installed two new thermal-insulated dispensers and scheduled a second fresh batch at 8:40 PM.",
        category: "Temperature & Freshness",
        status: "RESOLVED",
      },
      {
        hostelId: cauvery.id,
        studentFeedback: "Chai in evening snacks is excessively sweetened.",
        actionTaken: "Shifted to preparing un-sweetened tea with separate organic sugar and jaggery dispensers on the side.",
        category: "Taste & Recipe",
        status: "RESOLVED",
      },
      {
        hostelId: cauvery.id,
        studentFeedback: "Hair spotted near food preparation counter on Tuesday.",
        actionTaken: "Mandatory hair nets and beard covers enforced for all 6 kitchen cooks; daily inspection log mandated.",
        category: "Hygiene & Sanitation",
        status: "RESOLVED",
      },
    ],
    skipDuplicates: true,
  });

  // 7. DEMO HOSTEL #2: Ganga Hostel (PROVES ISOLATION)
  const ganga = await prisma.hostel.upsert({
    where: { slug: "ganga" },
    create: {
      name: "Ganga Hostel — Science Block [DEMO]",
      slug: "ganga",
      inviteCode: "GANG-2026",
      status: "ACTIVE",
      mealTimings: {
        breakfast: { start: "07:00", end: "09:00", ratingStart: "07:00", ratingEnd: "10:00" },
        lunch: { start: "12:00", end: "14:00", ratingStart: "12:00", ratingEnd: "15:00" },
        snacks: { start: "16:30", end: "18:00", ratingStart: "16:30", ratingEnd: "19:00" },
        dinner: { start: "19:00", end: "21:00", ratingStart: "19:00", ratingEnd: "22:00" },
      },
    },
    update: {
      name: "Ganga Hostel — Science Block [DEMO]",
      inviteCode: "GANG-2026",
    },
  });

  // Ganga Admin
  const gangaAdmin = await prisma.user.upsert({
    where: { email: "admin@ganga.demo" },
    create: {
      name: "Suresh Warden",
      email: "admin@ganga.demo",
      passwordHash: defaultPasswordHash,
    },
    update: {},
  });

  await prisma.userHostel.upsert({
    where: { hostelId_userId: { hostelId: ganga.id, userId: gangaAdmin.id } },
    create: {
      hostelId: ganga.id,
      userId: gangaAdmin.id,
      role: "ADMIN",
      rollNumber: "ADMIN-GANG-01",
    },
    update: {},
  });

  // Ganga Students (5 students)
  for (let i = 1; i <= 5; i++) {
    const studentUser = await prisma.user.upsert({
      where: { email: `student${i}@ganga.demo` },
      create: {
        name: `Ganga Student ${i}`,
        email: `student${i}@ganga.demo`,
        passwordHash: defaultPasswordHash,
      },
      update: {},
    });

    await prisma.userHostel.upsert({
      where: { hostelId_userId: { hostelId: ganga.id, userId: studentUser.id } },
      create: {
        hostelId: ganga.id,
        userId: studentUser.id,
        role: "STUDENT",
        rollNumber: `22BSC00${i}`,
      },
      update: {},
    });

    // Independent ratings for Ganga
    const voterHash = computeMealVoterHash(studentUser.id, ganga.id, "LUNCH", "2026-11-13");
    await prisma.mealRating.upsert({
      where: {
        hostelId_mealType_date_voterHash: {
          hostelId: ganga.id,
          mealType: "LUNCH",
          date: "2026-11-13",
          voterHash,
        },
      },
      create: {
        hostelId: ganga.id,
        mealType: "LUNCH",
        date: "2026-11-13",
        voterHash,
        rating: 4,
        dishFeedback: { "Rajma Chawal": "UP", "Aloo Jeera": "UP" },
        tags: ["TASTY"],
        comment: "Rajma was well seasoned today.",
      },
      update: {},
    });
  }

  // Ganga Menu
  for (const day of days) {
    await prisma.menuItem.upsert({
      where: {
        hostelId_dayOfWeek_mealType_weekNumber: {
          hostelId: ganga.id,
          dayOfWeek: day,
          mealType: "LUNCH",
          weekNumber: 1,
        },
      },
      create: {
        hostelId: ganga.id,
        dayOfWeek: day,
        mealType: "LUNCH",
        items: ["Rajma Chawal", "Aloo Jeera", "Roti", "Boondi Raita"],
        weekNumber: 1,
      },
      update: {},
    });
  }

  console.log("✅ Seed completed successfully!");
  console.log("👉 Demo Hostels:");
  console.log("   - Cauvery: /h/cauvery (Invite: CAUV-2026, Admin: admin@cauvery.demo, Pass: password123)");
  console.log("   - Ganga: /h/ganga (Invite: GANG-2026, Admin: admin@ganga.demo, Pass: password123)");
  console.log("   - Platform Superadmin: pdevkeerthi7@gmail.com, Pass: password123");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

