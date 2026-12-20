import { useEffect, useMemo, useState } from "react";

const API_URL =
  import.meta.env.VITE_API_URL || "https://backend-seven-ashen-m7wqkw1hia.vercel.app";

const DEFAULT_READING_TEST = {
  id: "default-reading-1",
  title: "Reading Practice — Smart Cities & Daily Energy",
  level: "CEFR B1 / IELTS Band 5.5",
  passage:
    "Many towns and cities are adopting smart sensors and energy-saving lighting to reduce electricity waste. Streetlights can dim automatically when no pedestrians or vehicles are nearby, while public buildings monitor room temperature and air quality in real time. Educators note that students who study how local energy systems work often become more attentive to everyday habits at home and school.",
  questions: [
    {
      id: "def-1",
      number: 1,
      gradedBy: "system",
      type: "multiple-choice",
      question: "What do streetlights do when nobody is nearby?",
      options: [
        "They turn off permanently",
        "They dim automatically",
        "They flash red lights",
        "They increase voltage",
      ],
      correctAnswer: "They dim automatically",
    },
    {
      id: "def-2",
      number: 2,
      gradedBy: "system",
      type: "multiple-choice",
      question: "What do public buildings monitor in real time?",
      options: [
        "Bus ticket prices",
        "Room temperature and air quality",
        "Exam schedules",
        "Library book fines",
      ],
      correctAnswer: "Room temperature and air quality",
    },
    {
      id: "def-3",
      number: 3,
      gradedBy: "ai",
      type: "open-text",
      question:
        "According to the passage, how can learning about local energy systems affect students?",
      sampleAnswer:
        "It can help students pay more attention to everyday habits at home and school.",
      rubric: "everyday habits, home and school, local energy systems",
    },
  ],
};

export default function Reading() {
  const [storedTests, setStoredTests] = useState([]);
  const [selectedTestId, setSelectedTestId] = useState("");
  const [mcqAnswers, setMcqAnswers] = useState({});
  const [aiAnswers, setAiAnswers] = useState({});
  const [aiResults, setAiResults] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [scoreSummary, setScoreSummary] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("speakbridge_reading_tests") || "[]"
      );
      if (Array.isArray(saved) && saved.length > 0) {
        setStoredTests(saved);
        setSelectedTestId(saved[0].id);
      } else {
        setSelectedTestId(DEFAULT_READING_TEST.id);
      }
    } catch {
      setSelectedTestId(DEFAULT_READING_TEST.id);
    }
  }, []);

  const tests = useMemo(() => {
    return storedTests.length > 0 ? storedTests : [DEFAULT_READING_TEST];
  }, [storedTests]);

  const activeTest =
    tests.find((t) => t.id === selectedTestId) || tests[0] || DEFAULT_READING_TEST;

  const questions = Array.isArray(activeTest.questions)
    ? activeTest.questions
    : [];

  const handleSelectTest = (id) => {
    setSelectedTestId(id);
    setMcqAnswers({});
    setAiAnswers({});
    setAiResults({});
    setScoreSummary(null);
    setError("");
  };

  const handleCheckAnswers = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const autoQs = questions.filter((q) => q.gradedBy !== "ai");
      const openQs = questions.filter((q) => q.gradedBy === "ai");

      let correctAutoCount = 0;
      autoQs.forEach((q) => {
        const chosen = mcqAnswers[q.id];
        if (chosen && chosen === q.correctAnswer) {
          correctAutoCount += 1;
        }
      });

      const nextAiResults = {};
      for (const q of openQs) {
        const studentAnswer = (aiAnswers[q.id] || "").trim();
        if (!studentAnswer) {
          nextAiResults[q.id] = {
            score: 0,
            feedback: "Javob yozilmagan.",
          };
          continue;
        }

        try {
          const res = await fetch(q.aiEndpoint || `${API_URL}/api/reading/grade`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              passage: activeTest.passage,
              question: q.question,
              sampleAnswer: q.sampleAnswer || "",
              rubric: q.rubric || "",
              studentAnswer,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok) {
            nextAiResults[q.id] = {
              score: data.score ?? null,
              feedback:
                data.feedback ||
                data.result ||
                "AI javobni tekshirdi.",
            };
          } else {
            nextAiResults[q.id] = {
              score: null,
              feedback: data.message || "AI tekshirishda xatolik yuz berdi.",
            };
          }
        } catch {
          nextAiResults[q.id] = {
            score: null,
            feedback: "AI server bilan bog‘lanib bo‘lmadi.",
          };
        }
      }

      setAiResults(nextAiResults);
      setScoreSummary({
        autoCorrect: correctAutoCount,
        autoTotal: autoQs.length,
        aiTotal: openQs.length,
      });
    } catch (err) {
      setError(err.message || "Natijalarni tekshirishda xatolik.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {activeTest.title}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeTest.level}
            </p>
          </div>

          {tests.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {tests.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTest(t.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    activeTest.id === t.id
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {t.title}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
            Matn
          </p>
          <p className="text-sm leading-relaxed whitespace-pre-line text-slate-800 dark:text-slate-200">
            {activeTest.passage}
          </p>
        </div>

        <form onSubmit={handleCheckAnswers} className="space-y-5">
          {questions.map((q, idx) => {
            const isAi = q.gradedBy === "ai";
            return (
              <div
                key={q.id || idx}
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/25 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {idx + 1}. {q.question}
                  </span>
                  <span
                    className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium ${
                      isAi
                        ? "bg-purple-500/15 text-purple-600 dark:text-purple-400"
                        : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    {isAi ? "AI tekshiradi" : "Dastur tekshiradi"}
                  </span>
                </div>

                {!isAi ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(q.options || []).map((opt, optIdx) => (
                      <label
                        key={optIdx}
                        className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm cursor-pointer"
                      >
                        <input
                          type="radio"
                          name={`q-${q.id || idx}`}
                          checked={mcqAnswers[q.id] === opt}
                          onChange={() =>
                            setMcqAnswers((prev) => ({ ...prev, [q.id]: opt }))
                          }
                          className="accent-blue-600"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={aiAnswers[q.id] || ""}
                      onChange={(e) =>
                        setAiAnswers((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                      placeholder="Javobingizni yozing..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    {aiResults[q.id] && (
                      <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 text-xs space-y-1">
                        {aiResults[q.id].score !== null &&
                          aiResults[q.id].score !== undefined && (
                            <p className="font-semibold text-purple-700 dark:text-purple-300">
                              Ball: {aiResults[q.id].score}
                            </p>
                          )}
                        <p className="text-slate-700 dark:text-slate-200">
                          {aiResults[q.id].feedback}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 text-sm">
              {error}
            </div>
          )}

          {scoreSummary && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-sm font-medium text-emerald-800 dark:text-emerald-300">
              Dastur tekshirgan testlar: {scoreSummary.autoCorrect} /{" "}
              {scoreSummary.autoTotal} ta to‘g‘ri. AI matnli savollar:{" "}
              {scoreSummary.aiTotal} ta.
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold transition cursor-pointer"
          >
            {submitting ? "Tekshirilmoqda..." : "Javoblarni tekshirish"}
          </button>
        </form>
      </div>
    </div>
  );
}