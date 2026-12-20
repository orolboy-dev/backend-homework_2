export function scoreToLevel(score = 0) {
  const s = Math.min(100, Math.max(0, Number(score) || 0));

  if (s >= 89) return "C2";
  if (s >= 75) return "C1";
  if (s >= 60) return "B2";
  if (s >= 40) return "B1";
  if (s >= 21) return "A2";
  return "A1"; // A1 dan past daraja yo'q
}

function isGibberishWord(rawWord = "") {
  const clean = String(rawWord).replace(/[^a-zA-Zа-яА-ЯёЁўғқҳ]/g, "");
  if (!clean) return true;
  if (/(.)\1{2,}/i.test(clean)) return true;
  if (/^[a-zA-Z]+$/.test(clean) && clean.length >= 3 && !/[aeiouy]/i.test(clean)) {
    return true;
  }
  if (clean.length <= 2 && /^(na|an|as|ad|sa|da|ka|la)$/i.test(clean)) {
    return true;
  }
  return false;
}

function analyzeLanguageAndClarity(text = "") {
  const trimmed = String(text || "").trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  if (wordCount === 0) {
    return {
      wordCount: 0,
      englishRatio: 0,
      cyrillicOrUzbekRatio: 0,
      gibberishRatio: 1,
      isLowQuality: true,
    };
  }

  let englishWords = 0;
  let nonEnglishWords = 0;
  let gibberishWords = 0;

  for (const w of words) {
    const lettersOnly = w.replace(/[^a-zA-Zа-яА-ЯёЁўғқҳ]/g, "");
    const hasCyrillic = /[а-яА-ЯёЁўғқҳ]/.test(lettersOnly);
    const hasLatin = /[a-zA-Z]/.test(lettersOnly);

    if (isGibberishWord(w)) {
      gibberishWords += 1;
    }

    if (hasCyrillic) {
      nonEnglishWords += 1;
    } else if (hasLatin && !isGibberishWord(w)) {
      englishWords += 1;
    }
  }

  const englishRatio = englishWords / wordCount;
  const cyrillicOrUzbekRatio = nonEnglishWords / wordCount;
  const gibberishRatio = gibberishWords / wordCount;

  const isLowQuality =
    (wordCount >= 10 && wordCount <= 20 && englishRatio < 0.4) ||
    englishRatio < 0.25 ||
    cyrillicOrUzbekRatio >= 0.25 ||
    gibberishRatio >= 0.25;

  return {
    wordCount,
    englishRatio,
    cyrillicOrUzbekRatio,
    gibberishRatio,
    isLowQuality,
  };
}

// 1) Listening va Reading (MCQ + ixtiyoriy ochiq javoblar) uchun aniq ball
export function evaluateObjectiveScore({
  correctCount = 0,
  totalCount = 1,
  openAnswers = [],
}) {
  const total = Math.max(1, Number(totalCount) || 1);
  const correct = Math.max(0, Math.min(total, Number(correctCount) || 0));

  // Agar birorta ham to'g'ri javob bo'lmasa -> 0 ball
  if (correct === 0 && (!Array.isArray(openAnswers) || openAnswers.length === 0)) {
    return 0;
  }

  // Test savollarining aniqligi asosiy o'rinni egallaydi (masalan 10/10 = 100, 0/10 = 0)
  let basePct = (correct / total) * 100;

  // Agar ochiq javoblar ham kiritilgan bo'lsa, faqat mazmunli javoblarga kichik ulush beriladi
  if (Array.isArray(openAnswers) && openAnswers.length > 0) {
    const meaningfulOpen = openAnswers.filter((ans) => {
      const info = analyzeLanguageAndClarity(ans);
      return info.wordCount >= 4 && !info.isLowQuality;
    }).length;
    const openRatio = meaningfulOpen / openAnswers.length;
    basePct = basePct * 0.8 + openRatio * 20;
  }

  return Math.min(100, Math.max(0, Math.round(basePct)));
}

// 2) Speaking (javob matni / transkripti va xatolar soniga qarab) uchun ball
export function evaluateSpeakingScore({
  transcript = "",
  errorsCount = 0,
  aiScore,
}) {
  const info = analyzeLanguageAndClarity(transcript);
  const errs = Math.max(0, Number(errorsCount) || 0);

  if (info.wordCount === 0 || info.isLowQuality) {
    return Math.min(9, Math.max(0, 7 - errs * 2));
  }

  if (typeof aiScore === "number" && Number.isFinite(aiScore)) {
    const clamped = Math.min(100, Math.max(0, Math.round(aiScore)));
    return info.gibberishRatio > 0.15 ? Math.min(9, clamped) : clamped;
  }

  const lengthScore = Math.min(60, info.wordCount * 2);
  const accuracyScore = Math.max(0, 40 - errs * 8);
  return Math.min(100, Math.max(0, Math.round(lengthScore + accuracyScore)));
}

// 3) Writing uchun ball
export function evaluateEssayScore({
  essay = "",
  minWords = 120,
  errorsCount = 0,
  aiScore,
}) {
  const info = analyzeLanguageAndClarity(essay);
  const errs = Math.max(0, Number(errorsCount) || 0);

  if (info.isLowQuality) {
    const rawLow = 8 - Math.round(info.gibberishRatio * 6) - Math.min(4, errs);
    return Math.min(9, Math.max(0, rawLow));
  }

  if (typeof aiScore === "number" && Number.isFinite(aiScore)) {
    const clamped = Math.min(100, Math.max(0, Math.round(aiScore)));
    if (info.gibberishRatio > 0.15) {
      return Math.min(9, clamped);
    }
    return clamped;
  }

  const wordRatio = Math.min(1, info.wordCount / Math.max(1, Number(minWords) || 120));
  let calculated = wordRatio * 75;

  if (info.wordCount >= minWords && info.gibberishRatio < 0.1) {
    calculated += 15;
  }

  const penalty = Math.min(40, errs * 6);
  return Math.min(100, Math.max(0, Math.round(calculated - penalty)));
}

export function levelToScore(
  levelText = "",
  fallbackScore = 0,
  errorsCount = 0
) {
  if (typeof fallbackScore === "number" && Number.isFinite(fallbackScore)) {
    return Math.min(100, Math.max(0, Math.round(fallbackScore)));
  }

  const text = String(levelText || "").toUpperCase();
  if (text.includes("C2")) return 92;
  if (text.includes("C1")) return 80;
  if (text.includes("B2")) return 67;
  if (text.includes("B1")) return 48;
  if (text.includes("A2")) return 30;
  return Math.max(0, Math.min(9, 8 - Math.min(8, Number(errorsCount) || 0)));
}