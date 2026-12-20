import { levelToScore } from "./levelScore";

const STORAGE_PREFIX = "sb_progress_history_v2";

function resolveUserKey(userOrKey) {
  if (!userOrKey) return "guest";
  if (typeof userOrKey === "string") {
    const clean = userOrKey.trim().toLowerCase();
    return clean || "guest";
  }
  const raw =
    userOrKey.id ||
    userOrKey.email ||
    userOrKey.username ||
    userOrKey.name ||
    "guest";
  return (
    String(raw)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "_") || "guest"
  );
}

function getStorageKey(userOrKey) {
  return `${STORAGE_PREFIX}:${resolveUserKey(userOrKey)}`;
}

function formatDayKey(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getProgressHistory(userOrKey) {
  try {
    const raw = localStorage.getItem(getStorageKey(userOrKey));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addProgressEntry(
  { section, score, level = "B1", note = "" },
  userOrKey
) {
  const current = getProgressHistory(userOrKey);
  const now = new Date();
  const dayKey = formatDayKey(now);
  const cleanSection = String(section || "General");

  const numericScore = Number(score);
  const safeScore = Number.isFinite(numericScore)
    ? Math.min(100, Math.max(0, Math.round(numericScore)))
    : 0;

  const entry = {
    id: `${dayKey}-${cleanSection.toLowerCase().replace(/\s+/g, "-")}`,
    dayKey,
    timestamp: now.getTime(),
    isoDate: now.toISOString(),
    date: now.toLocaleDateString("uz-UZ", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }),
    section: cleanSection,
    score: safeScore,
    level: String(level || "B1"),
    note: String(note || ""),
  };

  // Bir xil kunda (dayKey) ayni shu bo'lim (section) bo'yicha oldingi natijani olib tashlab,
  // faqat eng oxirgi (masalan 2-safar olgan 65%) natijani o'sha kunning o'zida qoldiramiz
  const filtered = current.filter(
    (item) =>
      !(
        (item.dayKey || formatDayKey(new Date(item.timestamp || item.date))) ===
          dayKey &&
        String(item.section || "").toLowerCase() === cleanSection.toLowerCase()
      )
  );

  const updated = [entry, ...filtered].slice(0, 100);

  try {
    localStorage.setItem(getStorageKey(userOrKey), JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }

  return updated;
}

export function recordSkillProgress({
  user,
  section,
  level = "B1",
  score,
  errorsCount = 0,
  note = "",
}) {
  const finalScore = levelToScore(level, score, errorsCount);

  return addProgressEntry(
    {
      section,
      score: finalScore,
      level: level || "B1",
      note,
    },
    user
  );
}

export function clearProgressHistory(userOrKey) {
  try {
    localStorage.removeItem(getStorageKey(userOrKey));
  } catch {
    // ignore
  }
}