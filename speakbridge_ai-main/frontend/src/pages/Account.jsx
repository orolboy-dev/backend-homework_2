import { useEffect, useState } from "react";
import { useApp } from "../context/AppContext";
import {
  getProgressHistory,
  clearProgressHistory,
} from "../utils/progressStorage";
import GrowthChart from "../components/GrowthChart";

const SECTION_COLORS = {
  Listening: "bg-blue-500",
  Reading: "bg-indigo-500",
  Writing: "bg-emerald-500",
  Speaking: "bg-amber-500",
  "Mock Exam": "bg-violet-500",
};

export default function Account() {
  const { user } = useApp();
  const [history, setHistory] = useState([]);
  const [mounted, setMounted] = useState(false);

  const displayName = user?.name || user?.username || "O'rolboy";
  const displayGrade =
    user?.role === "admin" ? "Administrator" : user?.grade || "9-sinf";

  useEffect(() => {
    setHistory(getProgressHistory(user));
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, [user]);

  const totalTests = history.length;
  const avgScore =
    totalTests > 0
      ? Math.round(
          history.reduce((sum, item) => sum + (Number(item.score) || 0), 0) /
            totalTests
        )
      : 0;
  const bestScore =
    totalTests > 0
      ? Math.max(...history.map((item) => Number(item.score) || 0))
      : 0;

  const handleClear = () => {
    clearProgressHistory(user);
    setHistory([]);
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div
        className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 transition-all duration-500 ${
          mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
        }`}
      >
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center text-2xl font-bold shadow-lg shadow-blue-500/20">
            {displayName.trim().charAt(0).toUpperCase() || "O"}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {displayName}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {displayGrade} • SpeakBridge AI o‘quvchisi
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {history.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 px-3 py-2 text-xs font-medium transition-all"
            >
              Tozalash
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: "Jami topshirilgan",
            value: `${totalTests} ta`,
            sub: "Mashq va Mock Exam",
          },
          {
            label: "O‘rtacha natija",
            value: `${avgScore}%`,
            sub: "Barcha bo‘limlar bo‘yicha",
          },
          {
            label: "Eng yuqori ball",
            value: `${bestScore}%`,
            sub: "Shaxsiy rekord",
          },
        ].map((card, i) => (
          <div
            key={card.label}
            style={{ transitionDelay: `${(i + 1) * 80}ms` }}
            className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 transition-all duration-500 hover:-translate-y-1 hover:shadow-md ${
              mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {card.label}
            </p>
            <p className="text-3xl font-bold text-slate-900 dark:text-slate-100 mt-2">
              {card.value}
            </p>
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
              {card.sub}
            </p>
          </div>
        ))}
      </div>

      <div
        style={{ transitionDelay: "250ms" }}
        className={`transition-all duration-500 ${
          mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
        }`}
      >
        <GrowthChart results={history} />
      </div>

      <div
        style={{ transitionDelay: "320ms" }}
        className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 transition-all duration-500 ${
          mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
        }`}
      >
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-4">
          Natijalar tarixi
        </h3>

        {history.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Hali birorta ham imtihon yoki mashq natijasi saqlanmagan.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {history.map((item) => (
              <div
                key={item.id}
                className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 rounded-lg transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      SECTION_COLORS[item.section] || "bg-blue-500"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.section}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.date} {item.note ? `• ${item.note}` : ""}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-block rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-800 dark:text-slate-200">
                    {item.score}%
                  </span>
                  <p className="text-[11px] text-blue-600 dark:text-blue-400 mt-0.5">
                    {item.level}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}