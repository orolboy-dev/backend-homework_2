import { useEffect, useMemo, useState } from "react";
import { useApp } from "../context/AppContext";

const DEFAULT_WRITING_TOPIC = {
  id: "default-writing-topic",
  title: "Standart mavzu",
  prompt:
    "Many students use smartphones and AI tools while studying. Do the advantages of using these tools outweigh the disadvantages? Write at least 120 words.",
  level: "CEFR B1 / IELTS Band 5.5",
  minWords: 120,
};

const API_URL =
  import.meta.env.VITE_API_URL || "https://backend-seven-ashen-m7wqkw1hia.vercel.app";

export default function Writing_2() {
  const appContext = useApp();
  const contextTopics = Array.isArray(appContext?.customWritingTopics)
    ? appContext.customWritingTopics
    : [];

  const [storageTopics, setStorageTopics] = useState([]);
  const [selectedTopicId, setSelectedTopicId] = useState(
    DEFAULT_WRITING_TOPIC.id
  );
  const [essay, setEssay] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("sb_writing_topics") || "[]"
      );
      if (Array.isArray(saved)) {
        setStorageTopics(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const topics = useMemo(() => {
    const merged = [...contextTopics, ...storageTopics];
    const seen = new Set();
    const uniqueCustom = [];

    for (const item of merged) {
      if (!item || !item.prompt) continue;
      const key = item.id || item.prompt;
      if (seen.has(key)) continue;
      seen.add(key);
      uniqueCustom.push({
        id: item.id || `topic-${uniqueCustom.length + 1}`,
        title: item.title || `Mavzu #${uniqueCustom.length + 1}`,
        prompt: item.prompt,
        level: item.level || "CEFR B1 / IELTS Band 5.5",
        minWords: item.minWords,
      });
    }

    return [DEFAULT_WRITING_TOPIC, ...uniqueCustom];
  }, [contextTopics, storageTopics]);

  const activeTopic =
    topics.find((t) => t.id === selectedTopicId) || DEFAULT_WRITING_TOPIC;

  const wordCount = essay.trim()
    ? essay.trim().split(/\s+/).length
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFeedback(null);

    if (!essay.trim()) {
      setError("Iltimos, avval matn yozing.");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/writing/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: activeTopic.prompt,
          topicTitle: activeTopic.title,
          level: activeTopic.level,
          minWords: activeTopic.minWords || null,
          essay: essay.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Baholashda xatolik yuz berdi.");
      }

      setFeedback(data);
    } catch (err) {
      setError(err.message || "Server bilan bog‘lanishda xatolik.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Writing mashqi
          </h1>
          <span className="text-xs font-medium px-3 py-1 rounded-full bg-purple-500/15 text-purple-600 dark:text-purple-400">
            {activeTopic.level}
          </span>
        </div>

        {topics.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {topics.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSelectedTopicId(t.id);
                  setFeedback(null);
                  setError("");
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activeTopic.id === t.id
                    ? "bg-purple-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {t.title}
              </button>
            ))}
          </div>
        )}

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Mavzu
          </p>
          <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
            {activeTopic.prompt}
          </p>
          {activeTopic.minWords && (
            <p className="text-xs text-purple-600 dark:text-purple-400 font-medium pt-1">
              Tavsiya etilgan minimal so‘zlar: {activeTopic.minWords} ta
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <textarea
            rows={8}
            value={essay}
            onChange={(e) => setEssay(e.target.value)}
            placeholder="Javobingizni shu yerga yozing..."
            className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              So‘zlar soni: <strong>{wordCount}</strong>
            </span>

            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white text-sm font-semibold transition cursor-pointer"
            >
              {loading ? "Tekshirilmoqda..." : "Tekshirishga yuborish"}
            </button>
          </div>
        </form>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 text-sm">
            {error}
          </div>
        )}

        {feedback && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2 text-sm">
            <p className="font-semibold text-emerald-800 dark:text-emerald-300">
              Tahlil natijasi
            </p>
            <pre className="whitespace-pre-wrap font-sans text-slate-800 dark:text-slate-200">
              {typeof feedback === "string"
                ? feedback
                : feedback.feedback || feedback.result || JSON.stringify(feedback, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}