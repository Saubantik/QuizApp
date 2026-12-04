import { execSync } from "child_process";
import fs from "fs";
import readline from "readline/promises";
import { stdin as input, stdout as output } from "process";

const filePath = process.argv[2];
if (!filePath || !fs.existsSync(filePath)) {
  console.error("Usage: npm run db:restore -- <path-to-backup.sql>");
  process.exit(1);
}

const rl = readline.createInterface({ input, output });
const confirm = await rl.question(
  `WARNING: This will overwrite data in the target PostgreSQL database using ${filePath}.\nType RESTORE to confirm: `
);
rl.close();

if (confirm.trim() !== "RESTORE") {
  console.log("Restore cancelled.");
  process.exit(0);
}

try {
  execSync(
    `docker exec -i quizapp-postgres psql -U quizapp -d quizapp < "${filePath}"`,
    { stdio: "inherit", shell: true }
  );
  console.log("Database restored successfully.");
} catch (err) {
  console.error("Restore failed:", err.message);
  process.exit(1);
}
