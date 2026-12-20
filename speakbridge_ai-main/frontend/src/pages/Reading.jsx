import { useState } from "react";
import { READING_TEXTS } from "../data/readingTexts";
import { recordSkillProgress } from "../utils/progressStorage";
import { evaluateObjectiveScore, scoreToLevel } from "../utils/levelScore";
import { useApp } from "../context/AppContext";

const RAW_API =
  import.meta.env.VITE_API_URL ||
  "https://backend-seven-ashen-m7wqkw1hia.vercel.app";
const API_BASE = RAW_API.replace(/\/+$/, "").endsWith("/api")
  ? RAW_API.replace(/\/+$/, "")
  : `${RAW_API.replace(/\/+$/, "")}/api`;

function evaluateOpenAnswersLocally(currentText, openAnswers) {
  let totalPoints = 0;
  const maxPoints = currentText.open.length * 2; // 5 savol * 2 ball = 10 ball

  const details = currentText.open.map((item) => {
    const raw = (openAnswers[item.id] || "").trim();
    if (!raw) {
      return {
        id: item.id,
        q: item.q,
        score: 0,
        max: 2,
        feedback: "Javob yozilmagan.",
      };
    }

    const lower = raw.toLowerCase();
    const words = raw.split(/\s+/).filter(Boolean);
    const matchedKeywords = (item.keywords || []).filter((kw) =>
      lower.includes(kw.toLowerCase())
    );

    let pts = 0.5;
    if (words.length >= 6) pts += 0.5;
    if (matchedKeywords.length >= 1) pts += 0.5;
    if (matchedKeywords.length >= 2) pts += 0.5;

    const finalPts = Math.min(2, Number(pts.toFixed(1)));
    totalPoints += finalPts;

    let feedback = "Yaxshi javob.";
    if (matchedKeywords.length >= 2 && words.length >= 6) {
      feedback = `Matndagi asosiy fikrlar to‘g‘ri qamrab olingan (${matchedKeywords.join(", ")}).`;
    } else if (matchedKeywords.length >= 1) {
      feedback =
        "Asosiy yo‘nalish to‘g‘ri, lekin matndagi tafsilotlarni yana biroz kengaytiring.";
    } else {
      feedback =
        "Javob yozilgan, ammo matndagi asosiy mazmun/kalit fikrlarga yaqinroq yozing.";
    }

    return {
      id: item.id,
      q: item.q,
      score: finalPts,
      max: 2,
      feedback,
    };
  });

  const percent = maxPoints > 0 ? Math.round((totalPoints / maxPoints) * 100) : 0;
  return { totalPoints, maxPoints, percent, details };
}

export default function Reading() {
  const { user } = useApp();
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [mcqAnswers, setMcqAnswers] = useState({});
  const [openAnswers, setOpenAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [aiChecking, setAiChecking] = useState(false);
  const [openReport, setOpenReport] = useState(null);
  const [sentToChart, setSentToChart] = useState(false);

  const resetAttemptState = () => {
    setSubmitted(false);
    setOpenReport(null);
    setSentToChart(false);
  };

  const openStory = (idx) => {
    setSelectedIdx(idx);
    setMcqAnswers({});
    setOpenAnswers({});
    resetAttemptState();
  };

  const backToList = () => {
    setSelectedIdx(null);
    resetAttemptState();
  };

  if (selectedIdx === null) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 sm:p-6 transition-colors">
        <div className="max-w-5xl mx-auto space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
              Reading bo‘limi • 10 ta matn
            </span>
            <h1 className="text-xl font-bold mt-1.5">
              O‘qish uchun matnni tanlang
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Hikoyani tanlang — 10 ta test savolini dastur tekshiradi, 5 ta yozma savolni AI baholaydi va natija grafikaga yuboriladi.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {READING_TEXTS.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-4 hover:border-amber-500/50 dark:hover:border-slate-700 transition"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      {idx + 1}-hikoya
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                      {item.level}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {item.passage}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    10 ta test • 5 ta yozma savol
                  </span>
                  <button
                    type="button"
                    onClick={() => openStory(idx)}
                    className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition"
                  >
                    O‘qish
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const currentText = READING_TEXTS[selectedIdx];

  const correctMcqCount = currentText.mcq.reduce(
    (sum, item) => (mcqAnswers[item.id] === item.answer ? sum + 1 : sum),
    0
  );
  const mcqPercent = Math.round(
    (correctMcqCount / currentText.mcq.length) * 100
  );
  const openPercent = openReport ? openReport.percent : 0;

  const openAnswersList = currentText.open.map(
    (item) => openAnswers[item.id] || ""
  );
  const overallScore = evaluateObjectiveScore({
    correctCount: correctMcqCount,
    totalCount: currentText.mcq.length,
    openAnswers: submitted ? openAnswersList : [],
  });
  const computedLevel = scoreToLevel(overallScore);

  const handleCheckAll = async () => {
    setSubmitted(true);
    setAiChecking(true);
    setSentToChart(false);

    const localEval = evaluateOpenAnswersLocally(currentText, openAnswers);

    try {
      const gradedDetails = await Promise.all(
        currentText.open.map(async (item, idx) => {
          const studentAnswer = (openAnswers[item.id] || "").trim();
          const fallbackDetail = localEval.details[idx];

          if (!studentAnswer) {
            return fallbackDetail;
          }

          const res = await fetch(`${API_BASE}/reading/grade`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              passage: currentText.passage,
              question: item.q,
              answer: studentAnswer,
              sampleAnswer: item.sampleAnswer || "",
              rubric: Array.isArray(item.keywords) ? item.keywords.join(", ") : "",
            }),
          });

          if (!res.ok) {
            return fallbackDetail;
          }

          const data = await res.json().catch(() => ({}));
          if (!data?.ok) {
            return fallbackDetail;
          }

          const maxScore = Number(data.maxScore) || 1;
          const rawScore =
            typeof data.score === "number"
              ? data.score
              : data.isCorrect
              ? maxScore
              : 0;
          const normalizedScore = Math.max(
            0,
            Math.min(2, Number(((rawScore / maxScore) * 2).toFixed(1)))
          );

          return {
            id: item.id,
            q: item.q,
            score: normalizedScore,
            max: 2,
            feedback: data.feedback || fallbackDetail.feedback,
          };
        })
      );

      const totalPts = gradedDetails.reduce(
        (s, d) => s + Number(d.score || 0),
        0
      );
      const maxPts = currentText.open.length * 2;
      const pct = maxPts > 0 ? Math.round((totalPts / maxPts) * 100) : 0;

      setOpenReport({
        totalPoints: Number(totalPts.toFixed(1)),
        maxPoints: maxPts,
        percent: Math.max(0, Math.min(100, pct)),
        details: gradedDetails,
      });
    } catch {
      setOpenReport(localEval);
    } finally {
      setAiChecking(false);
    }
  };

  const handleSendToChart = () => {
    recordSkillProgress({
      user,
      section: "Reading",
      level: computedLevel,
      score: overallScore,
      note: `${selectedIdx + 1}-hikoya: ${currentText.title} (Test ${correctMcqCount}/10, AI yozma ${openPercent}%)`,
    });
    setSentToChart(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 sm:p-6 transition-colors">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
              {selectedIdx + 1}-hikoya • {currentText.level}
            </span>
            <h1 className="text-lg font-bold mt-1">{currentText.title}</h1>
          </div>

          <button
            type="button"
            onClick={backToList}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            ← Hikoyalar ro‘yxatiga qaytish
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
          <h2 className="text-sm font-bold text-amber-600 dark:text-amber-400">
            Matn
          </h2>
          <p className="text-sm leading-relaxed whitespace-pre-line text-slate-700 dark:text-slate-200">
            {currentText.passage}
          </p>
        </div>

        {/* 10 ta test savoli */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Test savollari (1–10) — Dastur avtomatik tekshiradi
          </h3>
          {currentText.mcq.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2"
            >
              <p className="text-xs sm:text-sm font-semibold">{item.q}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {Object.entries(item.options).map(([letter, text]) => {
                  const picked = mcqAnswers[item.id] === letter;
                  const isCorrect = submitted && item.answer === letter;
                  const isWrong = submitted && picked && item.answer !== letter;

                  return (
                    <button
                      key={letter}
                      type="button"
                      onClick={() => {
                        setMcqAnswers((prev) => ({ ...prev, [item.id]: letter }));
                        resetAttemptState();
                      }}
                      className={`px-3 py-2 rounded-lg text-xs text-left border transition ${
                        isCorrect
                          ? "bg-emerald-600/20 border-emerald-500 text-emerald-800 dark:text-emerald-200 font-semibold"
                          : isWrong
                          ? "bg-rose-600/20 border-rose-500 text-rose-800 dark:text-rose-200"
                          : picked
                          ? "bg-blue-600 border-blue-500 text-white font-semibold"
                          : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-700"
                      }`}
                    >
                      <span className="font-bold mr-1.5">{letter}.</span>
                      {text}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* 5 ta yozma savol */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Yozma savollar (11–15) — AI tekshiradi
          </h3>
          {currentText.open.map((item, idx) => {
            const evalItem = openReport?.details?.[idx];
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2"
              >
                <p className="text-xs sm:text-sm font-semibold">{item.q}</p>
                <textarea
                  rows={2}
                  value={openAnswers[item.id] || ""}
                  onChange={(e) => {
                    setOpenAnswers((prev) => ({
                      ...prev,
                      [item.id]: e.target.value,
                    }));
                    resetAttemptState();
                  }}
                  placeholder="Javobingizni yozing..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
                />

                {submitted && evalItem && (
                  <div className="rounded-lg bg-slate-100 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 p-2.5 text-xs space-y-1">
                    <p className="font-semibold text-amber-600 dark:text-amber-400">
                      AI bahosi: {evalItem.score} / {evalItem.max} ball
                    </p>
                    <p className="text-slate-700 dark:text-slate-300">
                      {evalItem.feedback}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Tekshirish va grafikaga ball yuborish */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleCheckAll}
              disabled={aiChecking}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold"
            >
              {aiChecking
                ? "AI tekshirmoqda..."
                : "Test va AI yozmani tekshirish ✓"}
            </button>

            {submitted && !aiChecking && (
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  Test: {correctMcqCount}/10 ({mcqPercent}%) • AI yozma:{" "}
                  {openPercent}% • Umumiy: {overallScore}% ({computedLevel})
                </p>

                <button
                  type="button"
                  onClick={handleSendToChart}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
                >
                  {sentToChart
                    ? "Grafikka yuborildi ✓"
                    : "Ballni grafikaga yuborish"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
