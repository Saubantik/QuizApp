import { PrismaClient, Role, AccountStatus, ExaminationStatus } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production" || process.env.ALLOW_DEMO_SEED !== "true") {
    console.error("Demo seeding is disabled in production (set ALLOW_DEMO_SEED=true in local development).");
    process.exit(1);
  }

  const adminPass = process.env.DEMO_ADMIN_PASSWORD;
  const userPass = process.env.DEMO_USER_PASSWORD;

  if (!adminPass || !userPass) {
    console.error(
      "Set DEMO_ADMIN_PASSWORD and DEMO_USER_PASSWORD in your local .env before running demo:seed."
    );
    process.exit(1);
  }

  console.log("Seeding University Demonstration dataset...");

  const adminEmail = (process.env.DEMO_ADMIN_EMAIL ?? "admin@quizapp.local").toLowerCase();
  const adminUsername = process.env.DEMO_ADMIN_USERNAME ?? "admin";
  const userEmail = (process.env.DEMO_USER_EMAIL ?? "student@quizapp.local").toLowerCase();
  const userUsername = process.env.DEMO_USER_USERNAME ?? "student";

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      fullName: "QuizApp Administrator",
      username: adminUsername,
      email: adminEmail,
      passwordHash: await hashPassword(adminPass),
      role: Role.ADMIN,
      status: AccountStatus.ACTIVE,
      emailVerifiedAt: new Date(),
    },
  });

  const student = await prisma.user.upsert({
    where: { email: userEmail },
    update: {},
    create: {
      fullName: "Demo Learner",
      username: userUsername,
      email: userEmail,
      passwordHash: await hashPassword(userPass),
      role: Role.USER,
      status: AccountStatus.ACTIVE,
      emailVerifiedAt: new Date(),
      xp: 280,
      level: 2,
      rankingPoints: 140,
      currentStreak: 3,
      longestStreak: 5,
    },
  });

  // Demo classroom
  const classroom = await prisma.classroom.upsert({
    where: { joinCode: "CS-DEMO-2026" },
    update: {},
    create: {
      name: "B.Tech Computer Science — Batch A",
      subject: "Computer Science & Engineering",
      description: "Demonstration classroom for quizzes, assignments, and scheduled examinations.",
      joinCode: "CS-DEMO-2026",
      creatorId: admin.id,
    },
  });

  await prisma.classroomMember.upsert({
    where: { classroomId_userId: { classroomId: classroom.id, userId: student.id } },
    update: {},
    create: { classroomId: classroom.id, userId: student.id, role: "STUDENT" },
  });

  await prisma.classroomAnnouncement.create({
    data: {
      classroomId: classroom.id,
      authorId: admin.id,
      title: "Welcome to QuizApp Demonstration Classroom",
      content: "Complete the Computer Science Fundamentals quiz and review the upcoming Midterm Examination.",
    },
  });

  // Demo Examination
  const demoQuestions = await prisma.question.findMany({
    where: { isDemo: true, publicationStatus: "PUBLISHED" },
    take: 8,
    orderBy: { code: "asc" },
  });

  if (demoQuestions.length > 0) {
    const now = new Date();
    const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const totalMarks = demoQuestions.reduce((acc, q) => acc + Number(q.maxMarks), 0);

    const exam = await prisma.examination.upsert({
      where: { code: "EXAM-CS-MIDTERM" },
      update: { status: ExaminationStatus.ACTIVE, scheduledEnd: end },
      create: {
        code: "EXAM-CS-MIDTERM",
        title: "CS & Software Engineering Midterm Examination",
        description: "Formal timed examination including objective questions and a manually graded descriptive question.",
        subject: "Computer Science",
        instructions: "Answer all questions within 30 minutes. Descriptive responses will be graded by the administrator before results are published.",
        status: ExaminationStatus.ACTIVE,
        scheduledStart: new Date(now.getTime() - 60 * 60 * 1000),
        scheduledEnd: end,
        durationSec: 1800,
        totalMarks,
        passingMarks: Math.round(totalMarks * 0.5),
        maxAttempts: 2,
        assignToAll: true,
        classroomId: classroom.id,
        creatorId: admin.id,
      },
    });

    for (let i = 0; i < demoQuestions.length; i++) {
      const q = demoQuestions[i]!;
      await prisma.examinationQuestion.upsert({
        where: { examinationId_questionId: { examinationId: exam.id, questionId: q.id } },
        update: {},
        create: {
          examinationId: exam.id,
          questionId: q.id,
          sectionName: q.questionType === "DESCRIPTIVE" ? "Section B — Descriptive" : "Section A — Objective",
          orderIndex: i,
          maxMarks: q.maxMarks,
          negativeMarks: q.negativeMarks,
        },
      });
    }
  }

  console.log("Demo seed completed:");
  console.log(`  Admin account   : ${admin.email} (login at /login/admin)`);
  console.log(`  Learner account : ${student.email} (login at /login/user)`);
  console.log(`  Classroom code  : CS-DEMO-2026`);
  console.log(`  Active Exam     : EXAM-CS-MIDTERM`);
}

main()
  .catch((err) => {
    console.error("Demo seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
