import readline from "readline/promises";
import { stdin as input, stdout as output } from "process";
import { PrismaClient, Role, AccountStatus } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";

const prisma = new PrismaClient();

async function main() {
  const rl = readline.createInterface({ input, output });

  try {
    console.log("\n=== QuizApp — Secure Administrator Creation ===\n");

    const fullName =
      process.env.ADMIN_FULL_NAME?.trim() ||
      (await rl.question("Full Name: ")).trim();
    const username =
      process.env.ADMIN_USERNAME?.trim() ||
      (await rl.question("Username (min 3 chars): ")).trim();
    const email = (
      process.env.ADMIN_EMAIL?.trim() ||
      (await rl.question("Email address: ")).trim()
    ).toLowerCase();
    const password =
      process.env.ADMIN_PASSWORD ||
      (await rl.question("Password (min 8 chars, upper+lower+digit): "));

    if (fullName.length < 2) throw new Error("Full name must be at least 2 characters.");
    if (username.length < 3) throw new Error("Username must be at least 3 characters.");
    if (!email.includes("@")) throw new Error("A valid email address is required.");
    if (password.length < 8) throw new Error("Password must be at least 8 characters.");

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
      select: { id: true, email: true, username: true },
    });

    if (existing) {
      throw new Error(
        `An account with email "${existing.email}" or username "${existing.username}" already exists.`
      );
    }

    const passwordHash = await hashPassword(password);
    const admin = await prisma.user.create({
      data: {
        fullName,
        username,
        email,
        passwordHash,
        role: Role.ADMIN,
        status: AccountStatus.ACTIVE,
        emailVerifiedAt: new Date(),
      },
      select: { id: true, fullName: true, username: true, email: true, role: true },
    });

    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        actorRole: "CLI_SETUP",
        action: "ADMIN_CREATED_VIA_CLI",
        resource: "User",
        resourceId: admin.id,
        newJson: { username: admin.username, email: admin.email, role: admin.role },
        reason: "Created via npm run admin:create",
      },
    });

    console.log("\nAdministrator created successfully:");
    console.log(`  ID      : ${admin.id}`);
    console.log(`  Username: ${admin.username}`);
    console.log(`  Email   : ${admin.email}`);
    console.log(`  Portal  : /login/admin\n`);
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("\nFailed to create administrator:", err.message);
  process.exit(1);
});
