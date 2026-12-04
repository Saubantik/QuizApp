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
