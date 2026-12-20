import { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext";
import { DEFAULT_LISTENING_TESTS } from "../data/listeningTests";
import { recordSkillProgress } from "../utils/progressStorage";
import { evaluateObjectiveScore, scoreToLevel } from "../utils/levelScore";

export default function Listening() {

  const { user, customListeningTests } = useApp();
  const allTests = [...customListeningTests, ...DEFAULT_LISTENING_TESTS];

  const [activeTestId, setActiveTestId] = useState(null);
  const [playsLeft, setPlaysLeft] = useState(2);
  const [isPlaying, setIsPlaying] = useState(false);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const audioRef = useRef(null);

  const activeTest = allTests.find((t) => t.id === activeTestId) || null;

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  useEffect(() => {
    if (!activeTest || !audioRef.current) return;
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
    if (activeTest.audioUrl) {
      audioRef.current.src = activeTest.audioUrl;
      audioRef.current.load();
    } else {
      audioRef.current.removeAttribute("src");
    }
    setIsPlaying(false);
  }, [activeTest]);

  const startAudioPlayback = (testObj) => {
    if (!testObj) return;

    if (testObj.audioUrl && audioRef.current) {
      audioRef.current.pause();
      if (audioRef.current.src !== testObj.audioUrl) {
        audioRef.current.src = testObj.audioUrl;
        audioRef.current.load();
      }
      audioRef.current.currentTime = 0;
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      setIsPlaying(true);
      window.setTimeout(() => setIsPlaying(false), 3000);
    }
  };

  const handleStartTest = (testObj) => {
    const maxPlays = testObj.maxPlays || 2;
    setActiveTestId(testObj.id);
    setAnswers({});
    setSubmitted(false);
    setIsPlaying(false);
    setPlaysLeft(maxPlays);
  };

  const handlePlayAgain = () => {
    if (!activeTest || playsLeft <= 0 || isPlaying) return;
    setPlaysLeft((prev) => Math.max(0, prev - 1));
    startAudioPlayback(activeTest);
  };

  const handleBackToList = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setActiveTestId(null);
    setAnswers({});
    setSubmitted(false);
  };

  const handleSelectOption = (qId, option) => {
    setAnswers((prev) => ({ ...prev, [qId]: option }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!activeTest) return;
    setSubmitted(true);

    const totalQ = activeTest.questions?.length || 0;
    const correctQ = (activeTest.questions || []).filter(
      (q) => answers[q.id] === q.correctAnswer
    ).length;

    const pct = evaluateObjectiveScore({
      correctCount: correctQ,
      totalCount: totalQ,
    });
    const computedLevel = scoreToLevel(pct);

    recordSkillProgress({
      user,
      section: "Listening",
      level: computedLevel,
      score: pct,
      note: `${activeTest.title}: ${correctQ}/${totalQ} to‘g‘ri`,
    });
  };

  if (!activeTest) {
    return (
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Listening — Audiolar
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Kerakli audioni tanlang va «Boshlash» tugmasini bosib test oynasiga o‘ting.
          </p>
        </div>

        <div className="space-y-3.5">
          {allTests.map((test, idx) => (
            <div
              key={test.id}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-blue-500/50 transition"
            >
              <div className="flex items-start sm:items-center gap-4 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 font-bold">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 18v-6a9 9 0 0118 0v6" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3v5zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3v5z" />
                  </svg>
                </div>

                <div className="min-w-0">
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                    {idx + 1}. {test.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {test.level || "CEFR B1 / IELTS Band 5.5"} • {test.questions?.length || 0} ta savol • Limit: {test.maxPlays || 2} marta
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleStartTest(test)}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition shrink-0"
              >
                Boshlash
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const maxPlaysCount = activeTest.maxPlays || 2;
  const correctCount = activeTest.questions.filter(
    (q) => answers[q.id] === q.correctAnswer
  ).length;
  const currentPct = evaluateObjectiveScore({
    correctCount,
    totalCount: activeTest.questions.length,
  });

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <audio
        ref={audioRef}
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        preload="auto"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleBackToList}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <span>← Audiolar ro‘yxatiga qaytish</span>
        </button>

        <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
          Qolgan eshitish: {playsLeft} / {maxPlaysCount}
        </span>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          {activeTest.title}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          {activeTest.level || "CEFR B1 / IELTS Band 5.5"} • Savollar: {activeTest.questions.length} ta
        </p>
      </div>

      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isPlaying
              ? "Audio ijro etilmoqda — savollarni hoziroq ishlashingiz mumkin."
              : playsLeft > 0
              ? `Eshitish uchun tugmani bosing (${playsLeft} marta imkoniyat bor).`
              : `${maxPlaysCount} martalik eshitish limiti yakunlandi. Savollarni ishlashingiz mumkin.`}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {activeTest.audioName ? `Fayl: ${activeTest.audioName}` : "Audio test"}
          </p>
        </div>

        <button
          type="button"
          onClick={handlePlayAgain}
          disabled={playsLeft <= 0 || isPlaying}
          className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white transition shrink-0"
        >
          {isPlaying
            ? "Eshitilmoqda..."
            : playsLeft > 0
            ? `Yana eshitish (${playsLeft} qoldi)`
            : `Eshitish tugadi (0 / ${maxPlaysCount})`}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {activeTest.questions.map((q, idx) => {
          const selected = answers[q.id];
          const isCorrect = submitted && selected === q.correctAnswer;
          const isWrong = submitted && selected && selected !== q.correctAnswer;

          return (
            <div
              key={q.id}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                {idx + 1}. {q.question}
              </p>

              {q.image && (
                <img
                  src={q.image}
                  alt={`Savol ${idx + 1}`}
                  className="max-h-64 rounded-xl border border-slate-200 dark:border-slate-700 object-contain bg-slate-50 dark:bg-slate-950"
                />
              )}

              <div className="space-y-2">
                {q.options.map((opt, optIdx) => {
                  const active = selected === opt;
                  const rightOption = submitted && opt === q.correctAnswer;

                  return (
                    <label
                      key={optIdx}
                      onClick={() => handleSelectOption(q.id, opt)}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer text-sm transition ${
                        rightOption
                          ? "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200"
                          : active && isWrong
                          ? "border-red-500 bg-red-50/70 dark:bg-red-950/30 text-red-900 dark:text-red-200"
                          : active
                          ? "border-blue-600 bg-blue-50/60 dark:bg-blue-950/30"
                          : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${activeTest.id}-${q.id}`}
                        checked={active}
                        onChange={() => handleSelectOption(q.id, opt)}
                        className="accent-blue-600"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>

              {submitted && (
                <p
                  className={`text-xs font-medium ${
                    isCorrect
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {isCorrect
                    ? "To‘g‘ri javob!"
                    : `To‘g‘ri javob: ${q.correctAnswer}`}
                </p>
              )}
            </div>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition"
          >
            {submitted ? "Qayta tekshirish" : "Javoblarni tekshirish"}
          </button>

          {submitted && (
            <div className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold">
              Natija: {correctCount} / {activeTest.questions.length} ta to‘g‘ri ({currentPct}% • {scoreToLevel(currentPct)})
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
