import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/**
 * Prevent spreadsheet formula injection (CSV/XLSX) when exporting user-supplied text.
 */
export function sanitizeSpreadsheetCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function escapeCsvCell(value: unknown): string {
  const safe = sanitizeSpreadsheetCell(value);
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function computeLevelFromXp(xp: number): {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  // Progressive thresholds: level L starts at 250 * (L - 1) * L / 2
  let level = 1;
  while (250 * level * (level + 1) / 2 <= safeXp) {
    level++;
  }
  const currentLevelXp = (250 * (level - 1) * level) / 2;
  const nextLevelXp = (250 * level * (level + 1)) / 2;
  const span = Math.max(1, nextLevelXp - currentLevelXp);
  const progressPercent = Math.min(100, Math.round(((safeXp - currentLevelXp) / span) * 100));

  const titles = [
    "Newcomer",
    "Learner",
    "Explorer",
    "Scholar",
    "Analyst",
    "Strategist",
    "Specialist",
    "Master",
    "Grandmaster",
    "Luminary",
  ];
  const title = titles[Math.min(titles.length - 1, Math.floor((level - 1) / 2))] ?? "Learner";

  return { level, title, currentLevelXp, nextLevelXp, progressPercent };
}

export function generateShortCode(prefix: string, length = 6): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < length; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${code}`;
}

const LABEL_OVERRIDES: Record<string, string> = {
  TRUE_FALSE: "True / False",
  FILL_BLANK: "Fill in the Blank",
  CODE_BASED: "Code-Based",
  IMAGE_BASED: "Image-Based",
  SINGLE_CHOICE: "Single Choice",
  MULTIPLE_CHOICE: "Multiple Choice",
  SHORT_ANSWER: "Short Answer",
  REVIEW_MISTAKES: "Review Mistakes",
  DAILY_CHALLENGE: "Daily Challenge",
  RESULTS_PUBLISHED: "Results Published",
  PENDING_GRADING: "Pending Grading",
  PENDING_REVIEW: "Pending Review",
  NEEDS_REVISION: "Needs Revision",
  IN_PROGRESS: "In Progress",
  NOT_STARTED: "Not Started",
  UNDER_REVIEW: "Under Review",
  EXAM_SCHEDULED: "Exam Scheduled",
  EXAM_RESULT: "Exam Result",
  ASSIGNMENT_NEW: "New Assignment",
  ASSIGNMENT_GRADED: "Assignment Graded",
  CLASSROOM_ANNOUNCEMENT: "Classroom Notice",
  CERTIFICATE_ISSUED: "Certificate Issued",
  PERSONAL_BEST: "Personal Best",
  registration_enabled: "Public User Registration",
  guest_mode_enabled: "Guest Practice Mode",
  leaderboard_enabled: "Global Leaderboard",
  community_quizzes_enabled: "Community Quizzes",
  certificates_enabled: "Completion Certificates",
  default_passing_percent: "Default Passing Score (%)",
  maintenance_mode: "Maintenance Mode",
};

/**
 * Converts internal enum or snake_case keys into clean human-readable UI labels.
 */
export function formatLabel(raw: string | null | undefined): string {
  if (!raw) return "";
  if (LABEL_OVERRIDES[raw]) return LABEL_OVERRIDES[raw]!;
  return raw
    .replace(/[._-]+/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Formats a stored answer value cleanly for learners (resolves option text when available).
 */
export function formatAnswerValue(
  value: unknown,
  options?: Array<{ id: string; text: string }> | null
): string {
  if (value === null || value === undefined || value === "") return "Unanswered";

  const lookup = (id: string): string => {
    const opt = options?.find((o) => o.id === id);
    if (opt) return `${opt.id}. ${opt.text}`;
    if (id === "true") return "True";
    if (id === "false") return "False";
    return id;
  };

  if (Array.isArray(value)) {
    return value.map((v) => lookup(String(v))).join(", ");
  }
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([k, v]) => `${k} → ${String(v)}`)
      .join("; ");
  }
  return lookup(String(value));
}
