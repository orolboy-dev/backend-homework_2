import { useState } from "react";
import { mockTests } from "../data/mockTests";
import { api } from "../services/api";
import ResultCard from "../components/ResultCard";
import { recordSkillProgress } from "../utils/progressStorage";
import { evaluateEssayScore, scoreToLevel } from "../utils/levelScore";
import { useApp } from "../context/AppContext";

function countWords(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function findLocalEssayErrors(essay, minWords) {
  const trimmed = essay.trim();
  const wordCount = countWords(trimmed);
  const errors = [];

  if (wordCount < minWords) {
    errors.push(
      `So‘zlar soni yetarli emas: hozir ${wordCount} ta, talab kamida ${minWords} ta (yana ${minWords - wordCount} ta so‘z kerak).`
    );
  }

  if (/\bi\b/.test(essay)) {
    errors.push(
      "Kichik 'i' olmoshi ishlatilgan — ingliz tilida har doim bosh 'I' yoziladi."
    );
  }

  const sentences = trimmed
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  sentences.forEach((sentence, idx) => {
    if (/^[a-z]/.test(sentence)) {
      errors.push(
        `${idx + 1}-gap kichik harf bilan boshlangan: "${sentence.slice(0, 35)}..."`
      );
    }
  });

  if (trimmed.length > 0 && !/[.!?]["')\]]*$/.test(trimmed)) {
    errors.push(
      "Matn oxirida yakunlovchi tinish belgisi (., ! yoki ?) qo‘yilmagan."
    );
  }

  if (/\s{2,}/.test(trimmed)) {
    errors.push(
      "Matnda ortiqcha bo‘sh joylar (ikki yoki undan ortiq probel) uchradi."
    );
  }

  if (/\binformations\b/i.test(essay)) {
    errors.push(
      "'informations' noto‘g‘ri shakli ishlatilgan — 'information' (sanalmaydigan ot, -s qo‘shilmaydi) bo‘lishi kerak."
    );
  }

  if (/\b(technology|book|student|people)\s+make\b/i.test(essay)) {
    errors.push(
      "Ega va kesim mosligi (subject-verb agreement) xatosi: birlik ot bilan 'makes' ishlatilishi kerak."
    );
  }

  return errors;
}

export default function Writing() {
  const { user } = useApp();
  const { prompt, minWords } = mockTests.writing;

  const [essay, setEssay] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const wordCount = countWords(essay);

  const handleAnalyze = async () => {
    setError("");

    if (wordCount < 10) {
      setError("Kamida 10 ta so‘z yozib, keyin tekshirishni bosing.");
      return;
    }

    setLoading(true);
    const localErrors = findLocalEssayErrors(essay, minWords);

    try {
      const data = await api.checkWriting(essay, prompt);
      const combinedErrors =
        Array.isArray(data?.errors) && data.errors.length > 0
          ? data.errors
          : localErrors;

      const finalScore = evaluateEssayScore({
        essay,
        minWords,
        errorsCount: combinedErrors.length,
        aiScore: typeof data?.score === "number" ? data.score : undefined,
      });

      const computedLevel = scoreToLevel(finalScore);

      setResult({
        title: "Writing AI tahlili",
        score: `${finalScore} / 100 (${computedLevel})`,
        feedback:
          finalScore < 10
            ? "Matn talabga javob bermaydi (10–20 so‘z, inglizcha emas, o‘zbekcha javob yoki noaniq so‘zlar uchragan). Ball 10 dan past qo‘yildi va qo‘shimcha ball berilmadi."
            : data?.feedback ||
              (combinedErrors.length === 0
                ? `So‘zlar soni (${wordCount}/${minWords}) mos, asosiy xatolar topilmadi.`
                : `${combinedErrors.length} ta aniq kamchilik/xato aniqlandi. Quyida ko‘rsatilgan joylarni tuzating.`),
        errors: combinedErrors,
      });

      recordSkillProgress({
        user,
        section: "Writing",
        level: computedLevel,
        score: finalScore,
        errorsCount: combinedErrors.length,
        note: `${wordCount}/${minWords} so‘z • ${combinedErrors.length} ta xato`,
      });
    } catch {
      const finalScore = evaluateEssayScore({
        essay,
        minWords,
        errorsCount: localErrors.length,
      });

      const computedLevel = scoreToLevel(finalScore);

      setResult({
        title: "Writing tahlili (aniq xatolar tekshiruvi)",
        score: `${finalScore} / 100 (${computedLevel})`,
        feedback:
          finalScore < 10
            ? "Matn talabga javob bermaydi (10–20 so‘z, inglizcha emas, o‘zbekcha javob yoki noaniq so‘zlar uchragan). Ball 10 dan past qo‘yildi va qo‘shimcha ball berilmadi."
            : localErrors.length === 0
            ? `So‘zlar soni (${wordCount}/${minWords}) talabga mos. Asosiy texnik va grammatik xatolar ko‘rinmadi.`
            : `So‘zlar: ${wordCount}/${minWords}. ${localErrors.length} ta aniq xato/kamchilik topildi:`,
        errors: localErrors,
      });

      recordSkillProgress({
        user,
        section: "Writing",
        level: computedLevel,
        score: finalScore,
        errorsCount: localErrors.length,
        note: `${wordCount}/${minWords} so‘z • ${localErrors.length} ta xato`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setEssay("");
    setResult(null);
    setError("");
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Writing — Insho mashqi
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Topshiriqni o‘qing va ingliz tilida javob yozing.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-2">
          Topshiriq
        </p>
        <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
          {prompt}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>Insho matni</span>
          <span
            className={
              wordCount >= minWords
                ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                : "text-amber-700 dark:text-amber-400 font-medium"
            }
          >
            So‘zlar: {wordCount} / {minWords}
          </span>
        </div>

        <textarea
          rows={9}
          value={essay}
          onChange={(e) => setEssay(e.target.value)}
          placeholder="Write your essay here in English..."
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3.5 text-sm leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        )}

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading}
            className="rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white px-5 py-2.5 text-sm font-semibold transition-colors"
          >
            {loading ? "Tekshirilmoqda..." : "Matnni tekshirish"}
          </button>

          <button
            type="button"
            onClick={handleClear}
            className="rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 px-4 py-2.5 text-sm font-medium transition-colors"
          >
            Tozalash
          </button>
        </div>
      </div>

      {result && (
        <ResultCard
          title={result.title}
          score={result.score}
          feedback={result.feedback}
          errors={result.errors}
        />
      )}
    </div>
  );
}
