import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useApp } from "../context/AppContext";
import ThemeToggle from "../components/ThemeToggle";

const GRADES = [
  "5-sinf",
  "6-sinf",
  "7-sinf",
  "8-sinf",
  "9-sinf",
  "10-sinf",
  "11-sinf",
];

export default function Auth() {
  const { registerUser, loginUser } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialMode = searchParams.get("mode") === "login" ? "login" : "register";
  const [mode, setMode] = useState(initialMode);

  // Ro'yxatdan o'tish maydonlari
  const [fullName, setFullName] = useState("");
  const [grade, setGrade] = useState("7-sinf");
  const [gradeOpen, setGradeOpen] = useState(false);

  // Umumiy login / parol
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [canCreateAccount, setCanCreateAccount] = useState(false);

  const dropdownRef = useRef(null);

  useEffect(() => {
    const queryMode = searchParams.get("mode") === "login" ? "login" : "register";
    setMode(queryMode);
    setError("");
    setCanCreateAccount(false);
  }, [searchParams]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setGradeOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setCanCreateAccount(false);
    setSearchParams(nextMode === "login" ? { mode: "login" } : {});
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setCanCreateAccount(false);

    setLoading(true);
    try {
      const res = await registerUser({
        name: fullName.trim(),
        grade,
        username: username.trim(),
        password,
      });

      if (!res?.ok) {
        setError(res?.message || "Ro‘yxatdan o‘tishda xatolik yuz berdi.");
        setLoading(false);
        return;
      }

      navigate("/listening");
    } catch (err) {
      setError(err?.message || "Xatolik yuz berdi.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setCanCreateAccount(false);

    setLoading(true);
    try {
      const res = await loginUser({
        username: username.trim(),
        password,
      });

      if (!res?.ok) {
        setError(res?.message || "Login yoki parol xato.");
        setCanCreateAccount(true);
        setLoading(false);
        return;
      }

      if (res.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/listening");
      }
    } catch (err) {
      setError(err?.message || "Kirishda xatolik yuz berdi.");
      setCanCreateAccount(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-100 via-blue-50/60 to-indigo-100/60 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-6 transition-colors">
      <div className="w-full max-w-md rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur border border-slate-200/90 dark:border-slate-800 shadow-xl shadow-slate-900/5 dark:shadow-black/40 p-6 sm:p-8 space-y-6">
        {/* Sarlavha va tema tugmasi */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">
              SpeakBridge AI
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {mode === "register"
                ? "Yangi o‘quvchi akkaunti yaratish"
                : "Mavjud akkauntga login va parol bilan kirish"}
            </p>
          </div>

          <ThemeToggle compact />
        </div>

        {/* 2 ta asosiy tugma: Ro'yxatdan o'tish va Kirish */}
        <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70">
          <button
            type="button"
            onClick={() => switchMode("register")}
            className={`py-2.5 px-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
              mode === "register"
                ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Ro‘yxatdan o‘tish
          </button>

          <button
            type="button"
            onClick={() => switchMode("login")}
            className={`py-2.5 px-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
              mode === "login"
                ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Kirish
          </button>
        </div>

        {mode === "register" ? (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="reg-fullname"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Ism va familiya
              </label>
              <input
                id="reg-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Masalan: Azizbek Karimov"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 transition"
              />
            </div>

            <div ref={dropdownRef} className="space-y-1.5 relative">
              <label
                htmlFor="reg-grade-btn"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Sinf (5–11)
              </label>
              <button
                id="reg-grade-btn"
                type="button"
                onClick={() => setGradeOpen((prev) => !prev)}
                className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl border text-sm font-medium transition cursor-pointer ${
                  gradeOpen
                    ? "bg-white dark:bg-slate-800 border-blue-500 ring-4 ring-blue-500/15"
                    : "bg-slate-50/90 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                }`}
              >
                <span>{grade}</span>
                <svg
                  className={`w-4 h-4 text-slate-500 transition-transform ${
                    gradeOpen ? "rotate-180 text-blue-600" : ""
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {gradeOpen && (
                <ul className="absolute left-0 right-0 mt-1.5 z-30 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl py-1.5 max-h-56 overflow-y-auto">
                  {GRADES.map((item) => {
                    const active = item === grade;
                    return (
                      <li key={item}>
                        <button
                          type="button"
                          onClick={() => {
                            setGrade(item);
                            setGradeOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-4 py-2 text-sm transition cursor-pointer ${
                            active
                              ? "bg-blue-600 text-white font-semibold"
                              : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70"
                          }`}
                        >
                          <span>{item}</span>
                          {active && <span className="text-xs font-bold">✓</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-username"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Login
              </label>
              <input
                id="reg-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masalan: azizbek_7a"
                autoComplete="username"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-password"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Parol
              </label>
              <input
                id="reg-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Parol yarating"
                autoComplete="new-password"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 transition"
              />
            </div>

            {error && (
              <div className="px-4 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs sm:text-sm font-medium text-red-600 dark:text-red-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 text-white text-sm font-semibold shadow-md shadow-blue-600/25 transition cursor-pointer"
            >
              {loading ? "Yaratilmoqda..." : "Akkaunt yaratish va kirish"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="login-username"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Login
              </label>
              <input
                id="login-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Loginingizni kiriting"
                autoComplete="username"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Parol
              </label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Parolingizni kiriting"
                autoComplete="current-password"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 transition"
              />
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 space-y-2.5">
                <p className="text-xs sm:text-sm font-medium text-red-600 dark:text-red-400">
                  {error}
                </p>
                {canCreateAccount && (
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
                  >
                    Yangi akkaunt ochish (Ro‘yxatdan o‘tish)
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 text-white text-sm font-semibold shadow-md shadow-blue-600/25 transition cursor-pointer"
            >
              {loading ? "Tekshirilmoqda..." : "Kirish"}
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
          {mode === "login" ? (
            <button
              type="button"
              onClick={() => switchMode("register")}
              className="text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Akkauntingiz yo‘qmi? Yangi akkaunt ochish
            </button>
          ) : (
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Hisobingiz bormi? Kirish bo‘limiga o‘tish
            </button>
          )}
        </div>
      </div>
    </div>
  );
}