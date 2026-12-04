import { PrismaClient, Prisma, QuizMode, PublicationStatus, Difficulty } from "@prisma/client";
import { SEED_CATEGORIES } from "./seed-data/categories";
import { SEED_ACHIEVEMENTS } from "./seed-data/achievements";
import { buildAllSeedQuestions } from "./seed-data/questions";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding QuizApp database (idempotent)...");

  // 1. Categories
  const categoryMap = new Map<string, string>();
  for (const cat of SEED_CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        icon: cat.icon,
        displayOrder: cat.displayOrder,
      },
      create: cat,
    });
    categoryMap.set(record.slug, record.id);
  }
  console.log(`Categories ready: ${categoryMap.size}`);

  // 2. Achievements
  for (const ach of SEED_ACHIEVEMENTS) {
    await prisma.achievement.upsert({
      where: { code: ach.code },
      update: {
        name: ach.name,
        description: ach.description,
        icon: ach.icon,
        category: ach.category,
        xpReward: ach.xpReward,
        conditionType: ach.conditionType,
        conditionValue: ach.conditionValue,
      },
      create: ach,
    });
  }
  console.log(`Achievements ready: ${SEED_ACHIEVEMENTS.length}`);

  // 3. Default Certificate Template
  await prisma.certificateTemplate.upsert({
    where: { name: "Standard Achievement Certificate" },
    update: {},
    create: {
      name: "Standard Achievement Certificate",
      title: "Certificate of Achievement",
      description: "Awarded for demonstrating verified proficiency on QuizApp.",
      minPercentage: 70,
      isActive: true,
    },
  });

  // 4. Default Platform Settings
  const defaultSettings: Array<{ key: string; valueJson: Prisma.InputJsonValue; description: string }> = [
    { key: "registration_enabled", valueJson: true, description: "Allow new public learner registrations" },
    { key: "guest_mode_enabled", valueJson: true, description: "Allow guests to try selected public practice quizzes" },
    { key: "leaderboard_enabled", valueJson: true, description: "Display competitive leaderboards" },
    { key: "community_quizzes_enabled", valueJson: true, description: "Allow users to submit community quizzes for moderation" },
    { key: "certificates_enabled", valueJson: true, description: "Issue verifiable PDF certificates for eligible assessments" },
    { key: "default_passing_percent", valueJson: 60, description: "Default passing score percentage for quizzes" },
    { key: "maintenance_mode", valueJson: false, description: "Temporarily restrict non-admin access during maintenance" },
  ];

  for (const s of defaultSettings) {
    await prisma.platformSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  // 5. Independent Question Bank (idempotent by unique `code`)
  const allQuestions = buildAllSeedQuestions();
  let createdCount = 0;
  let skippedExisting = 0;

  // Fetch existing codes in one query to make repeated seeding fast
  const existingCodes = new Set(
    (await prisma.question.findMany({ select: { code: true } })).map((q) => q.code)
  );

  const toCreate: Prisma.QuestionCreateManyInput[] = [];
  for (const q of allQuestions) {
    if (existingCodes.has(q.code)) {
      skippedExisting++;
      continue;
    }
    const categoryId = categoryMap.get(q.categorySlug);
    if (!categoryId) continue;

    toCreate.push({
      code: q.code,
      categoryId,
      difficulty: q.difficulty,
      questionType: q.questionType,
      questionText: q.questionText,
      optionsJson: q.options ? (q.options as Prisma.InputJsonValue) : Prisma.JsonNull,
      correctAnswerJson: q.correctAnswer as Prisma.InputJsonValue,
      acceptedAliasesJson: q.acceptedAliases
        ? (q.acceptedAliases as Prisma.InputJsonValue)
        : Prisma.JsonNull,
      numericalTolerance: q.numericalTolerance ?? null,
      explanation: q.explanation,
      hint: q.hint ?? null,
      maxMarks: q.maxMarks ?? 1,
      negativeMarks: q.negativeMarks ?? 0,
      codeSnippet: q.codeSnippet ?? null,
      codeLanguage: q.codeLanguage ?? null,
      mathNotation: q.mathNotation ?? null,
      reviewStatus: q.reviewStatus,
      publicationStatus: q.publicationStatus,
      isDemo: q.isDemo,
    });
  }

  if (toCreate.length > 0) {
    const batchSize = 200;
    for (let i = 0; i < toCreate.length; i += batchSize) {
      const batch = toCreate.slice(i, i + batchSize);
      const res = await prisma.question.createMany({ data: batch, skipDuplicates: true });
      createdCount += res.count;
    }
  }

  // 6. Seed Official Featured Quizzes (idempotent by slug)
  const csCatId = categoryMap.get("computer-science") ?? null;
  const secCatId = categoryMap.get("cybersecurity") ?? null;
  const mathCatId = categoryMap.get("mathematics") ?? null;
  const netCatId = categoryMap.get("computer-networking") ?? null;

  const officialQuizzes = [
    {
      slug: "cs-fundamentals-essentials",
      title: "Computer Science Fundamentals",
      description: "Core architecture, binary representation, and theory of computation.",
      categoryId: csCatId,
      difficulty: Difficulty.EASY,
      mode: QuizMode.CLASSIC,
      questionCount: 10,
      timeLimitSec: 600,
    },
    {
      slug: "cybersecurity-essentials",
      title: "Cybersecurity & Web Defense Essentials",
      description: "SQL injection prevention, cookie security, cryptography, and hex encoding.",
      categoryId: secCatId,
      difficulty: Difficulty.MEDIUM,
      mode: QuizMode.CLASSIC,
      questionCount: 10,
      timeLimitSec: 600,
    },
    {
      slug: "networking-cidr-challenge",
      title: "Computer Networking & IPv4 Subnetting",
      description: "OSI layers and CIDR subnet host capacity calculations.",
      categoryId: netCatId,
      difficulty: Difficulty.MEDIUM,
      mode: QuizMode.SPEED,
      questionCount: 10,
      timeLimitSec: 480,
    },
    {
      slug: "mathematics-algebra-practice",
      title: "Mathematics & Linear Algebra Practice",
      description: "Practice solving linear equations and calculus derivatives with immediate explanations.",
      categoryId: mathCatId,
      difficulty: Difficulty.EASY,
      mode: QuizMode.PRACTICE,
      questionCount: 10,
      timeLimitSec: 0,
      rankedEligible: false,
    },
  ];

  for (const qz of officialQuizzes) {
    await prisma.quiz.upsert({
      where: { slug: qz.slug },
      update: {},
      create: {
        ...qz,
        isOfficial: true,
        isPublic: true,
        publicationStatus: PublicationStatus.PUBLISHED,
      },
    });
  }

  const [totalQuestions, publishedCount, awaitingReviewCount] = await Promise.all([
    prisma.question.count(),
    prisma.question.count({ where: { publicationStatus: "PUBLISHED" } }),
    prisma.question.count({ where: { reviewStatus: "PENDING_REVIEW" } }),
  ]);

  console.log("Seed Summary:");
  console.log(`  Created new questions : ${createdCount}`);
  console.log(`  Existing skipped      : ${skippedExisting}`);
  console.log(`  Total in question bank: ${totalQuestions}`);
  console.log(`  Published questions   : ${publishedCount}`);
  console.log(`  Awaiting review       : ${awaitingReviewCount}`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
