import { execSync } from "child_process";
import fs from "fs";
import path from "path";

const backupDir = path.resolve(process.cwd(), "backups");
fs.mkdirSync(backupDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const outFile = path.join(backupDir, `quizapp-backup-${stamp}.sql`);

console.log(`Creating PostgreSQL backup at ${outFile}...`);
try {
  execSync(
    `docker exec quizapp-postgres pg_dump -U quizapp -d quizapp > "${outFile}"`,
    { stdio: "inherit", shell: true }
  );
  const stats = fs.statSync(outFile);
  console.log(`Backup completed (${stats.size} bytes).`);
} catch (err) {
  console.error("Backup failed. Ensure quizapp-postgres Docker container is running.", err.message);
  process.exit(1);
}
