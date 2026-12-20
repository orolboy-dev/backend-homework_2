import { useApp } from "../context/AppContext";

export default function ThemeToggle({ collapsed = false, compact = false }) {
  const { darkMode, toggleDarkMode } = useApp();

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleDarkMode}
        title={darkMode ? "Kunduzgi rejim (Quyosh)" : "Tungi rejim (Oy)"}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 text-slate-800 dark:text-slate-100 shadow-sm hover:border-amber-400/70 dark:hover:border-indigo-400/60 transition-all"
      >
        {darkMode ? (
          <>
            <span className="w-5 h-5 rounded-full bg-amber-400/20 text-amber-400 flex items-center justify-center">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </span>
            <span>Light</span>
          </>
        ) : (
          <>
            <span className="w-5 h-5 rounded-full bg-indigo-500/15 text-indigo-600 flex items-center justify-center">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            </span>
            <span>Dark</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleDarkMode}
      title={collapsed ? (darkMode ? "Kunduzgi rejim (Light)" : "Tungi rejim (Dark)") : ""}
      className={`w-full flex items-center ${
        collapsed ? "justify-center px-2" : "justify-between px-3.5"
      } py-2.5 rounded-2xl border transition-all ${
        darkMode
          ? "bg-slate-800/90 border-slate-700 text-amber-300 hover:border-amber-400/50"
          : "bg-gradient-to-r from-amber-50/90 to-slate-50 border-slate-200 text-slate-800 hover:border-indigo-300"
      }`}
    >
      <span className="flex items-center gap-2.5 min-w-0">
        <span
          className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
            darkMode
              ? "bg-amber-400/15 text-amber-400"
              : "bg-indigo-500/10 text-indigo-600"
          }`}
        >
          {darkMode ? (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          )}
        </span>
        {!collapsed && (
          <span className="text-xs font-semibold truncate">
            {darkMode ? "Kunduzgi rejim" : "Tungi rejim"}
          </span>
        )}
      </span>

      {!collapsed && (
        <span
          className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center ${
            darkMode ? "bg-amber-400/80 justify-end" : "bg-slate-300 justify-start"
          }`}
        >
          <span className="w-4 h-4 rounded-full bg-white shadow-sm block" />
        </span>
      )}
    </button>
  );
}