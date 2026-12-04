import { execSync, spawn } from "child_process";
import fs from "fs";
import path from "path";
import readline from "readline/promises";
import { stdin as input, stdout as output } from "process";

const ROOT = process.cwd();
const LOG_DIR = path.join(ROOT, "logs");
const PID_FILE = path.join(ROOT, ".quizapp-pids.json");
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const REALTIME_URL = "http://localhost:4001/health";

const ARGS = new Set(process.argv.slice(2));
const CHECK_ONLY = ARGS.has("--check-only");
const NO_BROWSER = ARGS.has("--no-browser");
const FLAG_START = ARGS.has("--start");
const FLAG_STOP = ARGS.has("--stop");
const FLAG_ADMIN = ARGS.has("--admin");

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
    spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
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

async function ensureDocker() {
  if (isDockerReady()) return true;

  const candidates = [
    path.join(process.env.LOCALAPPDATA || "", "Programs", "DockerDesktop", "Docker Desktop.exe"),
    "C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe",
  ];
  const exe = candidates.find((p) => p && fs.existsSync(p));
  if (exe) {
    log("Starting Docker Desktop...");
    spawn(exe, [], { detached: true, stdio: "ignore" }).unref();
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

async function ensureInfrastructure() {
  const envPath = path.join(ROOT, ".env");
  const envExample = path.join(ROOT, ".env.example");
  if (!fs.existsSync(envPath) && fs.existsSync(envExample)) {
    log("Creating .env from .env.example...");
    const content = fs
      .readFileSync(envExample, "utf8")
      .replace('REDIS_URL=""', 'REDIS_URL="redis://localhost:6379"');
    fs.writeFileSync(envPath, content);
  }

  const dockerOk = await ensureDocker();
  if (dockerOk) {
    log("Ensuring PostgreSQL & Redis containers are running...");
    execSync("docker compose --profile full up -d postgres redis", {
      cwd: ROOT,
      stdio: "inherit",
    });
  } else {
    log("[WARN] Docker Desktop is not running. Using existing DATABASE_URL.");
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
  if (!fs.existsSync(seededMarker)) {
    log("Syncing database schema and seeding independent question bank...");
    execSync("npx prisma db push", { cwd: ROOT, stdio: "inherit" });
    execSync("npm run db:seed", { cwd: ROOT, stdio: "inherit" });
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

function stopAppProcessesOnly() {
  if (fs.existsSync(PID_FILE)) {
    try {
      const pids = JSON.parse(fs.readFileSync(PID_FILE, "utf8"));
      for (const pid of [pids.webPid, pids.realtimePid]) {
        if (pid) {
          try {
            execSync(`taskkill /PID ${pid} /T /F`, { stdio: "ignore" });
          } catch {
            // Process may already have exited
          }
        }
      }
    } finally {
      try {
        fs.unlinkSync(PID_FILE);
      } catch {
        // ignore
      }
    }
  }

  // Also clean up any orphaned QuizApp Next.js/realtime process bound on ports 3000 or 4001
  try {
    const escapedRoot = ROOT.replace(/'/g, "''");
    const ps = `Get-NetTCPConnection -LocalPort 3000,4001 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { $p = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $_.OwningProcess) -ErrorAction SilentlyContinue; if ($p -and $p.CommandLine -like '*${escapedRoot}*') { Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue } }`;
    execSync(`powershell -NoProfile -Command "${ps}"`, { stdio: "ignore" });
  } catch {
    // ignore
  }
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

  // Ensure no orphaned QuizApp server occupies port 3000/4001 before spawning
  stopAppProcessesOnly();
  await sleep(400);

  const hasBuild = Boolean(currentBuildId);
  const webCmd = hasBuild ? "start" : "dev";
  log(`Starting QuizApp Web Server (next ${webCmd})...`);

  const nextBin = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");
  const webOut = fs.openSync(path.join(LOG_DIR, "web.log"), "a");
  const webProc = spawn(process.execPath, [nextBin, webCmd, "-p", "3000"], {
    cwd: ROOT,
    detached: true,
    windowsHide: true,
    stdio: ["ignore", webOut, webOut],
  });
  webProc.unref();

  log("Starting QuizApp Multiplayer Realtime Server (port 4001)...");
  const tsxBin = path.join(ROOT, "node_modules", "tsx", "dist", "cli.mjs");
  const rtOut = fs.openSync(path.join(LOG_DIR, "realtime.log"), "a");
  const rtProc = spawn(process.execPath, [tsxBin, path.join(ROOT, "server", "realtime.ts")], {
    cwd: ROOT,
    detached: true,
    windowsHide: true,
    stdio: ["ignore", rtOut, rtOut],
  });
  rtProc.unref();

  fs.writeFileSync(
    PID_FILE,
    JSON.stringify(
      {
        webPid: webProc.pid,
        realtimePid: rtProc.pid,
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
    log("[WARN] Server did not respond to /api/health within 45s. Check logs\\web.log.");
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
  // Wait briefly for Postgres to accept connections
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
  const rl = readline.createInterface({ input, output });
  const adminPass =
    process.env.DEMO_ADMIN_PASSWORD ||
    (await rl.question("Demo Admin password (e.g. AdminDemo123!): ")).trim();
  const userPass =
    process.env.DEMO_USER_PASSWORD ||
    (await rl.question("Demo Learner password (e.g. StudentDemo123!): ")).trim();
  rl.close();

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

async function runRebuild() {
  log("Stopping running QuizApp servers before rebuilding...");
  stopAppProcessesOnly();
  await sleep(400);
  log("Rebuilding QuizApp production bundle...");
  execSync("npm run build", { cwd: ROOT, stdio: "inherit" });
  log("Production build completed!");
}

async function interactiveMenu() {
  while (true) {
    const [webUp, rtUp] = await Promise.all([
      isHealthy(`${APP_URL}/api/health`),
      isHealthy(REALTIME_URL),
    ]);
    const dockerUp = isDockerReady();

    console.log("\n============================================================");
    console.log("          QuizApp — Control Launcher (v1.0.0)");
    console.log("          Learn. Challenge. Improve.");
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
    console.log("  [0] Exit Launcher");
    console.log("============================================================");

    const rl = readline.createInterface({ input, output });
    const choice = (await rl.question("Select an option [0-8]: ")).trim();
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
      } else if (choice === "0") {
        console.log("Goodbye!");
        break;
      } else {
        console.log("Invalid selection. Choose a number from 0 to 8.");
      }
    } catch (err) {
      log(`[ERROR] Action failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}

async function main() {
  if (FLAG_STOP) {
    await stopQuizApp();
    return;
  }
  if (FLAG_ADMIN) {
    await createAdminInteractive();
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
