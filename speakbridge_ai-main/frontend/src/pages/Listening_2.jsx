import { useEffect, useMemo, useState } from "react";
import { useApp } from "../context/AppContext";
import { DEFAULT_LISTENING_TESTS } from "../data/listeningTests";

export default function Listening_2() {
  const appContext = useApp();
  const contextTests = Array.isArray(appContext?.customListeningTests)
    ? appContext.customListeningTests
    : [];

  const [storageTests, setStorageTests] = useState([]);
  const [selectedTestId, setSelectedTestId] = useState(null);
  const [answers, setAnswers] = useState({});
  const [playCount, setPlayCount] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("sb_listening_tests") || "[]"
      );
      if (Array.isArray(saved)) {
        setStorageTests(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const tests = useMemo(() => {
    const merged = [
      ...contextTests,
      ...storageTests,
      ...DEFAULT_LISTENING_TESTS,
    ];
    const seen = new Set();
    const list = [];

    for (const item of merged) {
      if (!item || !item.title) continue;
      const key = item.id || item.title;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(item);
    }

    return list;
  }, [contextTests, storageTests]);

  const activeTest = selectedTestId
    ? tests.find((t) => t.id === selectedTestId) || null
    : null;

  const handleOpenTest = (id) => {
    setSelectedTestId(id);
    setAnswers({});
    setPlayCount(0);
    setResult(null);
    setError("");
  };

  const handleBackToList = () => {
    setSelectedTestId(null);
    setAnswers({});
    setPlayCount(0);
    setResult(null);
    setError("");
  };

  // 1) Ro'yxat (qator) ko'rinishi — bittasini tanlab kirish uchun
  if (!activeTest) {
    return (
      <div className="max-w-4xl mx-auto p-6 space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Listening Testlar
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ro‘yxatdan bitta testni tanlab kiring ({tests.length} ta test)
          </p>
        </div>

        <div className="space-y-3">
          {tests.map((test, index) => {
            const qCount = Array.isArray(test.questions)
              ? test.questions.length
              : 0;
            return (
              <div
                key={test.id}
                onClick={() => handleOpenTest(test.id)}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500/70 shadow-sm transition cursor-pointer"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400">
                      #{index + 1}
                    </span>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                      {test.title}
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {test.level || "CEFR B1"} • {qCount} ta savol
                    {test.audioName ? ` • ${test.audioName}` : ""}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenTest(test.id);
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold shrink-0 transition cursor-pointer"
                >
                  Kirish
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 2) Tanlangan bitta testning ichki ko'rinishi
  const questions = Array.isArray(activeTest.questions)
    ? activeTest.questions
    : [];
  const maxPlays = Number(activeTest.maxPlays) || 2;

  const handleAudioPlay = (e) => {
    if (playCount >= maxPlays) {
      e.preventDefault();
      e.currentTarget.pause();
      setError(`Audio tinglash limiti (${maxPlays} marta) tugadi.`);
      return;
    }
    setError("");
    setPlayCount((prev) => prev + 1);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    let correct = 0;
    questions.forEach((q, idx) => {
      const key = q.id || idx;
      if (answers[key] && answers[key] === q.correctAnswer) {
        correct += 1;
      }
    });

    setResult({
      correct,
      total: questions.length,
    });
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={handleBackToList}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              ← Barcha testlar ro‘yxatiga qaytish
            </button>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {activeTest.title}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeTest.level} • {questions.length} ta savol
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/70 dark:border-blue-900/40 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-blue-900 dark:text-blue-200">
              Audio {activeTest.audioName ? `(${activeTest.audioName})` : ""}
            </span>
            <span>
              Tinglangan: <strong>{playCount}</strong> / {maxPlays} marta
            </span>
          </div>

          {activeTest.audioUrl ? (
            <audio
              key={activeTest.id}
              controls
              src={activeTest.audioUrl}
              onPlay={handleAudioPlay}
              className="w-full mt-1"
            />
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bu test uchun audio fayl biriktirilmagan.
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {questions.map((q, idx) => {
            const qKey = q.id || idx;
            return (
              <div
                key={qKey}
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/25 space-y-3"
              >
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {idx + 1}. {q.question}
                </p>

                {q.image && (
                  <img
                    src={q.image}
                    alt={`Savol ${idx + 1}`}
                    className="max-h-48 rounded-xl border border-slate-200 dark:border-slate-700 object-contain"
                  />
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(q.options || []).map((opt, optIdx) => (
                    <label
                      key={optIdx}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm cursor-pointer"
                    >
                      <input
                        type="radio"
                        name={`list-q-${qKey}`}
                        checked={answers[qKey] === opt}
                        onChange={() =>
                          setAnswers((prev) => ({ ...prev, [qKey]: opt }))
                        }
                        className="accent-blue-600"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 text-sm">
              {error}
            </div>
          )}

          {result && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-sm font-medium text-emerald-800 dark:text-emerald-300">
              Natija: {result.correct} / {result.total} ta savol to‘g‘ri.
            </div>
          )}

          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition cursor-pointer"
          >
            Javoblarni tekshirish
          </button>
        </form>
      </div>
    </div>
  );
}