import { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useApp } from "../context/AppContext";
import ThemeToggle from "./ThemeToggle";
import logoImg from "../../logo.png";

const navItems = [
  {
    to: "/listening",
    label: "Listening",
    icon: (
      <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 18v-6a9 9 0 0118 0v6" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3v5zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3v5z" />
      </svg>
    ),
  },
  {
    to: "/reading",
    label: "Reading",
    icon: (
      <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
  },
  {
    to: "/writing",
    label: "Writing",
    icon: (
      <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    ),
  },
  {
    to: "/speaking",
    label: "Speaking",
    icon: (
      <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
      </svg>
    ),
  },
  {
    to: "/mock-exam",
    label: "Mock Exam",
    icon: (
      <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    ),
  },
];

function MenuHamburgerIcon({ className = "w-4 h-4" }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

export default function Sidebar() {
  const { user, logout } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const showLabels = mobileOpen || !collapsed;
  const displayName = user?.name || user?.username || "O'rolboy";
  const displaySub =
    user?.role === "admin" ? "Administrator" : user?.grade || "9-sinf";
  const initial = displayName.trim().charAt(0).toUpperCase() || "O";
  const isAccountActive = location.pathname === "/account";

  const handleOpenAccount = (e) => {
    e.stopPropagation();
    setMobileOpen(false);
    navigate("/account");
  };

  const handleLogout = (e) => {
    e.stopPropagation();
    setMobileOpen(false);
    logout();
    navigate("/auth");
  };

  const handleEmptySpaceToggle = (e) => {
    if (window.innerWidth < 768) return;
    if (e.target.closest("a, button, input, select, textarea, label")) return;
    setCollapsed((prev) => !prev);
  };

  const renderLogo = () => {
    if (!imgFailed && logoImg) {
      return (
        <div className="w-9 h-9 rounded-[10px] overflow-hidden shrink-0 bg-white shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-700/80 flex items-center justify-center">
          <img
            src={logoImg}
            alt="SpeakBridge AI Logo"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain scale-115"
          />
        </div>
      );
    }

    return (
      <div className="w-9 h-9 rounded-xl bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
        SB
      </div>
    );
  };

  return (
    <>
      <div className="md:hidden sticky top-0 z-30 w-full flex items-center justify-between gap-2 px-3 py-2.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Menyuni ochish"
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0"
          >
            <MenuHamburgerIcon className="w-5 h-5" />
          </button>
          {renderLogo()}
          <span className="text-sm font-bold text-blue-500 dark:text-blue-400 whitespace-nowrap">
            SpeakBridge AI
          </span>
        </div>
      </div>

      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
        />
      )}

      <aside
        onClick={handleEmptySpaceToggle}
        className={`fixed md:sticky top-0 left-0 z-50 md:z-auto ${
          collapsed ? "md:w-20 md:cursor-pointer" : "md:w-64"
        } w-64 max-w-[82vw] shrink-0 h-screen flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 select-none transition-transform duration-200 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div
          className={`p-3.5 border-b border-slate-100 dark:border-slate-800 flex ${
            !showLabels
              ? "md:flex-col md:items-center md:gap-2.5 items-center justify-between"
              : "items-center justify-between gap-2"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {renderLogo()}
            {showLabels && (
              <div className="min-w-0">
                <h1 className="text-base font-bold text-blue-500 dark:text-blue-400 whitespace-nowrap leading-tight">
                  SpeakBridge AI
                </h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  IELTS / CEFR Platforma
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCollapsed((prev) => !prev);
            }}
            title={collapsed ? "Menyuni ochish" : "Menyuni yig‘ish"}
            aria-label={collapsed ? "Menyuni ochish" : "Menyuni yig‘ish"}
            className="hidden md:flex p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100 transition shrink-0"
          >
            <MenuHamburgerIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Menyuni yopish"
            className="md:hidden p-2 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 p-3 flex flex-col overflow-y-auto">
          <div className="space-y-1.5">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={(e) => {
                  e.stopPropagation();
                  setMobileOpen(false);
                }}
                title={!showLabels ? item.label : ""}
                className={({ isActive }) =>
                  `flex items-center ${
                    !showLabels ? "md:justify-center md:px-2" : ""
                  } gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition ${
                    isActive
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`
                }
              >
                {item.icon}
                {showLabels && <span className="whitespace-nowrap">{item.label}</span>}
              </NavLink>
            ))}
          </div>

          <div
            onClick={(e) => {
              if (window.innerWidth >= 768) {
                e.stopPropagation();
                setCollapsed((prev) => !prev);
              }
            }}
            className="flex-1 min-h-[40px] w-full rounded-xl mt-2"
          />
        </nav>

        <div
          onClick={(e) => {
            if (e.target.closest("button")) return;
            if (window.innerWidth >= 768) {
              e.stopPropagation();
              setCollapsed((prev) => !prev);
            }
          }}
          className="p-3 border-t border-slate-100 dark:border-slate-800 space-y-2"
        >
          <div onClick={(e) => e.stopPropagation()}>
            <ThemeToggle collapsed={!showLabels} />
          </div>

          <button
            type="button"
            onClick={handleOpenAccount}
            title={!showLabels ? `${displayName} — Progress` : "Akkaunt va Progress"}
            className={`w-full flex items-center ${
              !showLabels ? "md:justify-center md:px-1.5" : "justify-between px-3"
            } gap-2.5 py-2 rounded-xl border text-left transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
              isAccountActive
                ? "bg-blue-50 dark:bg-blue-950/50 border-blue-400 dark:border-blue-600 text-blue-700 dark:text-blue-300"
                : "bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200/80 dark:border-slate-700/70 text-slate-800 dark:text-slate-100"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm">
                {initial}
              </span>
              {showLabels && (
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate leading-tight">
                    {displayName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {displaySub}
                  </p>
                </div>
              )}
            </div>

            {showLabels && (
              <svg
                className="w-4 h-4 text-slate-400 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            )}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            title={!showLabels ? "Chiqish" : ""}
            className={`w-full flex items-center ${
              !showLabels ? "md:justify-center md:px-2" : ""
            } gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition`}
          >
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            {showLabels && <span className="whitespace-nowrap">Chiqish</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
