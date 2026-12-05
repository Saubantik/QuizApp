import { execSync, spawn } from "child_process";
import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import readline from "readline/promises";
import { stdin as input, stdout as output } from "process";

const ROOT = process.cwd();
const LOG_DIR = path.join(ROOT, "logs");
const PID_FILE = path.join(ROOT, ".quizapp-pids.json");
const VERSION_FILE = path.join(ROOT, ".quizapp-version");
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const REALTIME_URL = "http://localhost:4001/health";
const GITHUB_REPO = "Saubantik/QuizApp";
const LATEST_RELEASE_API = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
const IS_WIN = process.platform === "win32";
const IS_MAC = process.platform === "darwin";

function getLocalVersion() {
  try {
    if (fs.existsSync(VERSION_FILE)) {
      const v = fs.readFileSync(VERSION_FILE, "utf8").trim().replace(/^v/i, "");
      if (v) return v;
    }
  } catch {
    // ignore
  }
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
    if (pkg?.version) return String(pkg.version).trim().replace(/^v/i, "");
  } catch {
    // ignore
  }
  return "1.3.0";
}

function compareSemver(a, b) {
  const pa = String(a || "0.0.0")
    .replace(/^v/i, "")
    .split("-")[0]
    .split(".")
    .map((n) => Number.parseInt(n, 10) || 0);
  const pb = String(b || "0.0.0")
    .replace(/^v/i, "")
    .split("-")[0]
    .split(".")
    .map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da !== db) return da > db ? 1 : -1;
  }
  return 0;
}

const ARGS = new Set(process.argv.slice(2));
const CHECK_ONLY = ARGS.has("--check-only");
const NO_BROWSER = ARGS.has("--no-browser");
const FLAG_START = ARGS.has("--start");
const FLAG_STOP = ARGS.has("--stop");
const FLAG_ADMIN = ARGS.has("--admin");
const FLAG_BACKUP = ARGS.has("--backup");
const FLAG_REBUILD = ARGS.has("--rebuild");
const FLAG_DEMO_SEED = ARGS.has("--demo-seed");
const FLAG_HEALTH = ARGS.has("--health");
const FLAG_ENSURE_SETUP = ARGS.has("--ensure-setup");
const FLAG_CHECK_UPDATE = ARGS.has("--check-update");
const FLAG_UPDATE = ARGS.has("--update");

fs.mkdirSync(LOG_DIR, { recursive: true });

function log(msg) {
  const line = `[${new Date().toISOString().slice(11, 19)}] ${msg}`;
  console.log(line);
  fs.appendFileSync(path.join(LOG_DIR, "launcher.log"), line + "\n");
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function isHealthy(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(1800) });
    return res.ok;
  } catch {
    return false;
  }
}

function openBrowser(url) {
  try {
    if (IS_WIN) {
      spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
    } else if (IS_MAC) {
      spawn("open", [url], { detached: true, stdio: "ignore" }).unref();
    } else {
      spawn("xdg-open", [url], { detached: true, stdio: "ignore" }).unref();
    }
  } catch {
    log(`Open your browser manually at ${url}`);
  }
}

function isDockerReady() {
  try {
    execSync('docker info --format "{{.ServerVersion}}"', { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function isDockerDesktopRegisteredOnWindows() {
  const keys = [
    'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Docker Desktop',
    'HKLM\\SOFTWARE\\Docker Inc.\\Docker Desktop',
    'HKCU\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Docker Desktop',
    'HKCU\\SOFTWARE\\Docker Inc.\\Docker Desktop',
  ];
  for (const key of keys) {
    try {
      execSync(`reg query "${key}"`, { stdio: "ignore" });
      return true;
    } catch {
      // try next key
    }
  }
  return false;
}

async function ensureDocker() {
  if (isDockerReady()) return true;

  if (IS_WIN) {
    const candidates = [
      path.join(process.env.LOCALAPPDATA || "", "Programs", "DockerDesktop", "Docker Desktop.exe"),
      "C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe",
    ];
    const exe = candidates.find((p) => p && fs.existsSync(p));
    if (exe) {
      if (!isDockerDesktopRegisteredOnWindows()) {
        log("[WARN] Incomplete Docker Desktop installation detected (missing Windows registry keys). Run Docker Desktop Installer as Administrator.");
        return false;
      }
      log("Starting Docker Desktop...");
      try {
        const q = `'${exe.replace(/'/g, "''")}'`;
        execSync(`powershell -NoProfile -Command "Start-Process -FilePath ${q}"`, {
          stdio: "ignore",
        });
      } catch {
        spawn(exe, [], { detached: true, stdio: "ignore" }).unref();
      }
      for (let i = 0; i < 45; i++) {
        await sleep(2000);
        if (isDockerReady()) {
          log("Docker Desktop is ready.");
          return true;
        }
      }
    }
    return false;
  }

  if (IS_MAC) {
    const macApps = ["/Applications/Docker.app", path.join(os.homedir(), "Applications", "Docker.app")];
    if (macApps.some((p) => fs.existsSync(p))) {
      log("Starting Docker Desktop for macOS...");
      try {
        spawn("open", ["-a", "Docker"], { detached: true, stdio: "ignore" }).unref();
      } catch {
        // ignore
      }
      for (let i = 0; i < 45; i++) {
        await sleep(2000);
        if (isDockerReady()) {
          log("Docker Desktop is ready.");
          return true;
        }
      }
    }
    return false;
  }

  // Linux: attempt systemd docker service if accessible
  try {
    execSync("systemctl start docker", { stdio: "ignore" });
    await sleep(2000);
    return isDockerReady();
  } catch {
    return false;
  }
}

async function waitForPostgresReady() {
  for (let i = 0; i < 30; i++) {
    try {
      execSync("docker exec quizapp-postgres pg_isready -U quizapp -d quizapp", {
        stdio: "ignore",
      });
      return true;
    } catch {
      await sleep(1000);
    }
  }
  return false;
}

function isDockerPostgresSchemaReady() {
  try {
    const out = execSync(
      'docker exec quizapp-postgres psql -U quizapp -d quizapp -tAc "SELECT to_regclass(\'public.\\"User\\"\');"',
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
    ).trim();
    return Boolean(out) && out.toLowerCase() !== "null";
  } catch {
    return false;
  }
}

function getDockerPostgresQuestionCount() {
  try {
    const out = execSync(
      'docker exec quizapp-postgres psql -U quizapp -d quizapp -tAc "SELECT count(*) FROM \\"Question\\";"',
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
    ).trim();
    const n = Number.parseInt(out, 10);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

async function ensureInfrastructure() {
  const envPath = path.join(ROOT, ".env");
  const envExample = path.join(ROOT, ".env.example");
  if (!fs.existsSync(envPath) && fs.existsSync(envExample)) {
    log("Creating .env from .env.example with a fresh session secret...");
    const freshSecret = crypto.randomBytes(32).toString("hex");
    const content = fs
      .readFileSync(envExample, "utf8")
      .replace('REDIS_URL=""', 'REDIS_URL="redis://localhost:6379"')
      .replace(
        'SESSION_SECRET="dev_only_change_me_to_a_long_random_64_char_secret_in_production"',
        `SESSION_SECRET="${freshSecret}"`
      );
    fs.writeFileSync(envPath, content);
  }

  const dockerOk = await ensureDocker();
  if (dockerOk) {
    log("Ensuring PostgreSQL & Redis containers are running...");
    execSync("docker compose --profile full up -d postgres redis", {
      cwd: ROOT,
      stdio: "inherit",
    });
    log("Waiting for PostgreSQL to accept connections...");
    await waitForPostgresReady();
  } else {
    log("[WARN] Docker Engine is not running. Using existing DATABASE_URL.");
  }

  if (!fs.existsSync(path.join(ROOT, "node_modules"))) {
    log("Installing npm dependencies (first-time setup)...");
    execSync("npm install", { cwd: ROOT, stdio: "inherit" });
  }

  if (!fs.existsSync(path.join(ROOT, "node_modules", ".prisma"))) {
    log("Generating Prisma client...");
    execSync("npx prisma generate", { cwd: ROOT, stdio: "inherit" });
  }

  const seededMarker = path.join(ROOT, ".quizapp-initialized");
  const needsSchemaPush = dockerOk ? !isDockerPostgresSchemaReady() : !fs.existsSync(seededMarker);
  if (needsSchemaPush) {
    log("Syncing PostgreSQL database schema (prisma db push)...");
    execSync("npx prisma db push", { cwd: ROOT, stdio: "inherit" });
  }

  const needsSeed = dockerOk ? getDockerPostgresQuestionCount() === 0 : !fs.existsSync(seededMarker);
  if (needsSeed) {
    log("Seeding independent 1,023-question academic bank...");
    execSync("npm run db:seed", { cwd: ROOT, stdio: "inherit" });
  }

  if (needsSchemaPush || needsSeed || !fs.existsSync(seededMarker)) {
    fs.writeFileSync(seededMarker, new Date().toISOString());
  }
}

function getCurrentBuildId() {
  const buildIdPath = path.join(ROOT, ".next", "BUILD_ID");
  if (!fs.existsSync(buildIdPath)) return null;
  try {
    return fs.readFileSync(buildIdPath, "utf8").trim();
  } catch {
    return null;
  }
}

function killPidCrossPlatform(pid) {
  if (!pid || !Number.isFinite(Number(pid))) return;
  const numPid = Number(pid);
  if (IS_WIN) {
    try {
      execSync(`taskkill /PID ${numPid} /T /F`, { stdio: "ignore" });
    } catch {
      // already exited
    }
    return;
  }

  // POSIX (macOS / Linux): kill detached process group first, then direct PID
  try {
    process.kill(-numPid, "SIGTERM");
  } catch {
    try {
      process.kill(numPid, "SIGTERM");
    } catch {
      // already exited
    }
  }
}

function stopAppProcessesOnly() {
  if (fs.existsSync(PID_FILE)) {
    try {
      const pids = JSON.parse(fs.readFileSync(PID_FILE, "utf8"));
      for (const pid of [pids.webPid, pids.realtimePid]) {
        killPidCrossPlatform(pid);
      }
    } finally {
      try {
        fs.unlinkSync(PID_FILE);
      } catch {
        // ignore
      }
    }
  }

  // Clean up any orphaned QuizApp Next.js/realtime process bound on ports 3000 or 4001
  if (IS_WIN) {
    try {
      const escapedRoot = ROOT.replace(/'/g, "''");
      const ps = `Get-NetTCPConnection -LocalPort 3000,4001 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $p = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $_.OwningProcess) -ErrorAction SilentlyContinue; if ($p -and $p.CommandLine -like '*${escapedRoot}*') { Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue } }`;
      execSync(`powershell -NoProfile -Command "${ps}"`, { stdio: "ignore" });
    } catch {
      // ignore
    }
  } else {
    try {
      const raw = execSync("lsof -ti :3000 -ti :4001 2>/dev/null || true", {
        encoding: "utf8",
      }).trim();
      const seen = new Set();
      for (const line of raw.split(/\r?\n/)) {
        const pid = Number.parseInt(line.trim(), 10);
        if (!Number.isFinite(pid) || seen.has(pid)) continue;
        seen.add(pid);
        try {
          const cmd = execSync(`ps -p ${pid} -o command=`, { encoding: "utf8" });
          if (cmd.includes(ROOT) || cmd.includes("quizapp") || cmd.includes("realtime.ts")) {
            process.kill(pid, "SIGTERM");
          }
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore
    }
  }
}

function spawnDetachedService(exePath, args) {
  if (IS_WIN) {
    const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
    const argArray = args.map((a) => q(a)).join(",");
    const psCmd =
      `$p = Start-Process -FilePath ${q(exePath)} -ArgumentList @(${argArray}) ` +
      `-WorkingDirectory ${q(ROOT)} -WindowStyle Hidden -PassThru; ` +
      `Write-Output $p.Id`;
    const pidStr = execSync(`powershell -NoProfile -Command "${psCmd}"`, {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    const pid = Number(pidStr);
    return Number.isFinite(pid) && pid > 0 ? pid : null;
  }

  const proc = spawn(exePath, args, {
    cwd: ROOT,
    detached: true,
    stdio: "ignore",
  });
  proc.unref();
  return proc.pid ?? null;
}

async function fetchLatestReleaseInfo() {
  const currentVersion = getLocalVersion();
  try {
    const res = await fetch(LATEST_RELEASE_API, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": `QuizApp-Launcher/${currentVersion}`,
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      return { ok: false, currentVersion, reason: `HTTP ${res.status}` };
    }
    const data = await res.json();
    const tagName = String(data?.tag_name || "").trim();
    const latestVersion = tagName.replace(/^v/i, "");
    const updateAvailable = latestVersion ? compareSemver(latestVersion, currentVersion) > 0 : false;
    return {
      ok: true,
      currentVersion,
      latestVersion: latestVersion || currentVersion,
      tagName: tagName || `v${currentVersion}`,
      updateAvailable,
      releaseUrl: data?.html_url || `https://github.com/${GITHUB_REPO}/releases`,
      releaseName: data?.name || tagName,
      publishedAt: data?.published_at || null,
    };
  } catch (err) {
    return {
      ok: false,
      currentVersion,
      reason: err instanceof Error ? err.message : "Network unavailable",
    };
  }
}

async function runCheckUpdate() {
  const info = await fetchLatestReleaseInfo();
  if (!info.ok) {
    console.log(
      JSON.stringify(
        {
          status: "OFFLINE",
          currentVersion: info.currentVersion,
          message: `Unable to reach GitHub Releases (${info.reason}).`,
        },
        null,
        2
      )
    );
    return info;
  }
  console.log(
    JSON.stringify(
      {
        status: info.updateAvailable ? "UPDATE_AVAILABLE" : "UP_TO_DATE",
        currentVersion: info.currentVersion,
        latestVersion: info.latestVersion,
        tagName: info.tagName,
        releaseUrl: info.releaseUrl,
      },
      null,
      2
    )
  );
  return info;
}

async function runAutoUpdate() {
  log("Checking GitHub Releases for QuizApp updates...");
  const info = await fetchLatestReleaseInfo();
  if (!info.ok) {
    log(`[WARN] Could not contact GitHub Releases (${info.reason}).`);
    return false;
  }
  if (!info.updateAvailable) {
    log(`QuizApp v${info.currentVersion} is already up to date (latest: ${info.tagName}).`);
    return true;
  }

  log(`New release detected: ${info.tagName} (current: v${info.currentVersion}). Starting safe auto-update...`);
  log("Stopping QuizApp services (preserving .env and PostgreSQL database volumes)...");
  stopAppProcessesOnly();
  await sleep(600);

  if (fs.existsSync(path.join(ROOT, ".git"))) {
    log("Fetching latest commits and tags from GitHub...");
    execSync("git fetch --tags origin", { cwd: ROOT, stdio: "inherit" });
    execSync("git pull --ff-only origin main", { cwd: ROOT, stdio: "inherit" });
  } else {
    log(
      `[WARN] This folder is not a Git repository. Download the latest installer from ${info.releaseUrl}`
    );
    return false;
  }

  log("Synchronizing Node.js dependencies...");
  execSync("npm install", { cwd: ROOT, stdio: "inherit" });

  log("Regenerating Prisma ORM client...");
  execSync("npx prisma generate", { cwd: ROOT, stdio: "inherit" });

  if (isDockerReady()) {
    log("Applying any database schema updates...");
    try {
      execSync("docker compose --profile full up -d postgres redis", { cwd: ROOT, stdio: "inherit" });
      await waitForPostgresReady();
      execSync("npx prisma db push", { cwd: ROOT, stdio: "inherit" });
    } catch {
      log("[WARN] Skipped live database push (will synchronize automatically on next start).");
    }
  }

  log("Rebuilding optimized Next.js production bundle...");
  execSync("npm run build", { cwd: ROOT, stdio: "inherit" });

  fs.writeFileSync(VERSION_FILE, info.latestVersion + "\n", "utf8");
  log(`QuizApp successfully updated to ${info.tagName}!`);
  return true;
}

async function startQuizApp() {
  const currentBuildId = getCurrentBuildId();
  if (await isHealthy(`${APP_URL}/api/health`)) {
    let runningBuildId = null;
    if (fs.existsSync(PID_FILE)) {
      try {
        runningBuildId = JSON.parse(fs.readFileSync(PID_FILE, "utf8")).buildId ?? null;
      } catch {
        runningBuildId = null;
      }
    }
    if (runningBuildId && currentBuildId && runningBuildId === currentBuildId) {
      log(`QuizApp is already running at ${APP_URL}.`);
      if (!NO_BROWSER) openBrowser(APP_URL);
      return;
    }
    log("Detected stale or rebuilt QuizApp instance — restarting cleanly...");
    stopAppProcessesOnly();
    await sleep(800);
  }

  await ensureInfrastructure();
  if (CHECK_ONLY) {
    log("Check-only mode passed cleanly.");
    return;
  }

  stopAppProcessesOnly();
  await sleep(400);

  const hasBuild = Boolean(currentBuildId);
  const webCmd = hasBuild ? "start" : "dev";
  log(`Starting QuizApp Web Server (next ${webCmd})...`);

  const nextBin = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");
  const webPid = spawnDetachedService(process.execPath, [nextBin, webCmd, "-p", "3000"]);

  log("Starting QuizApp Multiplayer Realtime Server (port 4001)...");
  const tsxBin = path.join(ROOT, "node_modules", "tsx", "dist", "cli.mjs");
  const realtimePid = spawnDetachedService(
    process.execPath,
    [tsxBin, path.join(ROOT, "server", "realtime.ts")]
  );

  fs.writeFileSync(
    PID_FILE,
    JSON.stringify(
      {
        webPid,
        realtimePid,
        buildId: currentBuildId,
        startedAt: new Date().toISOString(),
      },
      null,
      2
    )
  );

  log("Waiting for QuizApp health check...");
  let ready = false;
  for (let i = 0; i < 45; i++) {
    if (await isHealthy(`${APP_URL}/api/health`)) {
      ready = true;
      break;
    }
    await sleep(1000);
  }

  if (ready) {
    log(`QuizApp is ready at ${APP_URL}!`);
    if (!NO_BROWSER) openBrowser(APP_URL);
  } else {
    log(`[WARN] Server did not respond to /api/health within 45s. Check ${path.join("logs", "launcher.log")}.`);
  }
}

async function stopQuizApp() {
  log("Stopping QuizApp processes (leaving unrelated Node processes untouched)...");
  stopAppProcessesOnly();

  if (isDockerReady()) {
    log("Stopping QuizApp Docker containers (database volumes preserved)...");
    try {
      execSync("docker compose --profile full stop postgres redis", {
        cwd: ROOT,
        stdio: "ignore",
      });
    } catch {
      // ignore
    }
  }
  log("QuizApp stopped cleanly.");
}

async function createAdminInteractive() {
  await ensureInfrastructure();
  await sleep(1500);
  const tsxBin = path.join(ROOT, "node_modules", "tsx", "dist", "cli.mjs");
  execSync(`"${process.execPath}" "${tsxBin}" "${path.join(ROOT, "scripts", "admin-create.ts")}"`, {
    cwd: ROOT,
    stdio: "inherit",
  });
}

async function runHealthCheck() {
  try {
    const res = await fetch(`${APP_URL}/api/health`, { signal: AbortSignal.timeout(3000) });
    const json = await res.json();
    console.log("\nWeb App /api/health:\n" + JSON.stringify(json, null, 2));
  } catch {
    console.log("\nWeb App: OFFLINE");
  }
  try {
    const rt = await fetch(REALTIME_URL, { signal: AbortSignal.timeout(2000) });
    const rtJson = await rt.json();
    console.log("Realtime Server (:4001/health):", JSON.stringify(rtJson));
  } catch {
    console.log("Realtime Server: OFFLINE");
  }
}

async function runBackup() {
  await ensureInfrastructure();
  execSync("npm run db:backup", { cwd: ROOT, stdio: "inherit" });
}

async function runDemoSeed() {
  await ensureInfrastructure();
  await sleep(1500);
  let adminPass = (process.env.DEMO_ADMIN_PASSWORD || "").trim();
  let userPass = (process.env.DEMO_USER_PASSWORD || "").trim();
  if (!adminPass || !userPass) {
    const rl = readline.createInterface({ input, output });
    try {
      if (!adminPass) {
        adminPass = (await rl.question("Demo Admin password (e.g. AdminDemo123!): ")).trim();
      }
      if (!userPass) {
        userPass = (await rl.question("Demo Learner password (e.g. StudentDemo123!): ")).trim();
      }
    } finally {
      rl.close();
    }
  }

  const tsxBin = path.join(ROOT, "node_modules", "tsx", "dist", "cli.mjs");
  execSync(`"${process.execPath}" "${tsxBin}" "${path.join(ROOT, "scripts", "demo-seed.ts")}"`, {
    cwd: ROOT,
    stdio: "inherit",
    env: {
      ...process.env,
      ALLOW_DEMO_SEED: "true",
      DEMO_ADMIN_PASSWORD: adminPass,
      DEMO_USER_PASSWORD: userPass,
    },
  });
}

async function runEnsureSetup() {
  await ensureInfrastructure();
  if (!getCurrentBuildId()) {
    log("No production build detected — building QuizApp production bundle...");
    await runRebuild();
  }
  log("All QuizApp project prerequisites are installed and verified.");
}

async function runRebuild() {
  log("Stopping running QuizApp servers before rebuilding...");
  stopAppProcessesOnly();
  await sleep(400);
  log("Rebuilding QuizApp production bundle...");
  execSync("npm run build", { cwd: ROOT, stdio: "inherit" });
  log("Production build completed!");
}

async function interactiveMenu() {
  const ver = getLocalVersion();
  const osLabel = IS_WIN ? "Windows" : IS_MAC ? "macOS" : "Linux";
  while (true) {
    const [webUp, rtUp] = await Promise.all([
      isHealthy(`${APP_URL}/api/health`),
      isHealthy(REALTIME_URL),
    ]);
    const dockerUp = isDockerReady();

    console.log("\n============================================================");
    console.log(`       QuizApp — Cross-Platform Launcher (v${ver} · ${osLabel})`);
    console.log("       Learn. Challenge. Improve.");
    console.log("============================================================");
    console.log(
      `  Status: Web [${webUp ? "RUNNING" : "STOPPED"}] | Realtime [${rtUp ? "RUNNING" : "STOPPED"}] | Docker [${dockerUp ? "ON" : "OFF"}]`
    );
    console.log("------------------------------------------------------------");
    console.log("  [1] Start QuizApp & Open Browser");
    console.log("  [2] Stop QuizApp Cleanly (preserves database)");
    console.log("  [3] Create Administrator Account");
    console.log("  [4] Open QuizApp in Browser");
    console.log("  [5] Check System Health");
    console.log("  [6] Backup Database (PostgreSQL SQL dump)");
    console.log("  [7] Seed University Demo Data (classroom, exam, demo users)");
    console.log("  [8] Rebuild Production App (npm run build)");
    console.log("  [9] Check for Updates & Auto-Update from GitHub Releases");
    console.log("  [0] Exit Launcher");
    console.log("============================================================");

    const rl = readline.createInterface({ input, output });
    const choice = (await rl.question("Select an option [0-9]: ")).trim();
    rl.close();

    try {
      if (choice === "1") {
        await startQuizApp();
      } else if (choice === "2") {
        await stopQuizApp();
      } else if (choice === "3") {
        await createAdminInteractive();
      } else if (choice === "4") {
        openBrowser(APP_URL);
      } else if (choice === "5") {
        await runHealthCheck();
      } else if (choice === "6") {
        await runBackup();
      } else if (choice === "7") {
        await runDemoSeed();
      } else if (choice === "8") {
        await runRebuild();
      } else if (choice === "9") {
        await runAutoUpdate();
      } else if (choice === "0") {
        console.log("Goodbye!");
        break;
      } else {
        console.log("Invalid selection. Choose a number from 0 to 9.");
      }
    } catch (err) {
      log(`[ERROR] Action failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}

async function main() {
  if (FLAG_CHECK_UPDATE) {
    await runCheckUpdate();
    return;
  }
  if (FLAG_UPDATE) {
    await runAutoUpdate();
    return;
  }
  if (FLAG_STOP) {
    await stopQuizApp();
    return;
  }
  if (FLAG_ADMIN) {
    await createAdminInteractive();
    return;
  }
  if (FLAG_BACKUP) {
    await runBackup();
    return;
  }
  if (FLAG_REBUILD) {
    await runRebuild();
    return;
  }
  if (FLAG_DEMO_SEED) {
    await runDemoSeed();
    return;
  }
  if (FLAG_HEALTH) {
    await runHealthCheck();
    return;
  }
  if (FLAG_ENSURE_SETUP) {
    await runEnsureSetup();
    return;
  }
  if (FLAG_START || CHECK_ONLY || NO_BROWSER) {
    await startQuizApp();
    return;
  }
  await interactiveMenu();
}

main().catch((err) => {
  log(`[ERROR] Launcher failed: ${err.message}`);
  process.exit(1);
});
