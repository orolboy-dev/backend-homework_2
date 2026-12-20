export default function ResultCard({ title, score, total, feedback, errors = [] }) {
  const percentage = total ? Math.round((score / total) * 100) : null;

  return (
    <div className="mt-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h3>
        {score !== undefined && (
          <div className="text-right">
            <span className="text-2xl font-bold text-blue-700 dark:text-blue-400">
              {total ? `${score} / ${total}` : score}
            </span>
            {percentage !== null && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {percentage}% to‘g‘ri
              </p>
            )}
          </div>
        )}
      </div>

      {feedback && (
        <div className="mt-4">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
            AI xulosasi:
          </p>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 whitespace-pre-line">
            {feedback}
          </p>
        </div>
      )}

      {errors.length > 0 && (
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mb-2">
            Tuzatish tavsiya etilgan joylar:
          </p>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
            {errors.map((err, idx) => (
              <li
                key={idx}
                className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 p-3"
              >
                {err}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}