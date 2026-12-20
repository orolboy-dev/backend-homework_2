import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useApp } from "../context/AppContext";
import ThemeToggle from "../components/ThemeToggle";

gsap.registerPlugin(ScrollTrigger);

const MODULES = [
  {
    title: "Listening",
    badge: "Audio & Test",
    description:
      "Audio yozuvlarni tinglang, eshitish limiti asosida testlarni bajaring va javoblaringizni darhol tekshiring.",
  },
  {
    title: "Reading",
    badge: "Matn tahlili",
    description:
      "Ingliz tilidagi matnlar ustida ishlang, savollarga javob bering va kalit ma’lumotlarni topish ko‘nikmasini mustahkamlang.",
  },
  {
    title: "Writing",
    badge: "Insho & AI",
    description:
      "Topshiriq bo‘yicha insho yozing, so‘zlar sonini kuzating va matn bo‘yicha tahlil hamda tavsiyalar oling.",
  },
  {
    title: "Speaking",
    badge: "Ovozli AI",
    description:
      "5 ta savol va 1 ta asosiy mavzu bo‘yicha ovoz yozing, suhbat davomida fikr-mulohaza va yakuniy grammatik xulosa oling.",
  },
  {
    title: "Mock Exam",
    badge: "Sinov imtihoni",
    description:
      "Listening, Reading va Writing bo‘limlarini birgalikda sinab ko‘ring va umumiy tayyorgarlik xulosasini oling.",
  },
];

const GOALS = [
  "IELTS va CEFR formatiga yaqin mashqlar bilan o‘quvchilarning amaliy ko‘nikmalarini bosqichma-bosqich rivojlantirish.",
  "Tinglash, o‘qish, yozish va gapirish ko‘nikmalarini bitta tizimda jamlab, mustaqil tayyorlanishni osonlashtirish.",
  "Xatolarni ko‘rsatish va aniq tavsiyalar berish orqali o‘quvchiga qayerda ishlash kerakligini tushunarli qilish.",
];

export default function Home() {
  const { user } = useApp();
  const pageRef = useRef(null);

  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add(
      {
        reduceMotion: "(prefers-reduced-motion: reduce)",
        motionOk: "(prefers-reduced-motion: no-preference)",
      },
      (context) => {
        const { reduceMotion } = context.conditions;

        if (reduceMotion) {
          gsap.set(".gsap-hero-item, .gsap-goal-card, .gsap-module-card, .gsap-float-orb", {
            clearProps: "transform,opacity,visibility",
          });
          return;
        }

        gsap.from(".gsap-hero-item", {
          y: 26,
          autoAlpha: 0,
          duration: 0.65,
          stagger: 0.09,
          ease: "power3.out",
          clearProps: "transform,visibility",
        });

        gsap.to(".gsap-float-orb", {
          y: -14,
          x: 10,
          duration: 3.4,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });

        gsap.from(".gsap-goal-card", {
          y: 24,
          autoAlpha: 0,
          duration: 0.55,
          stagger: 0.1,
          ease: "power2.out",
          clearProps: "transform,visibility",
          scrollTrigger: {
            trigger: "#maqsad",
            start: "top 82%",
            once: true,
          },
        });

        gsap.from(".gsap-module-card", {
          y: 28,
          scale: 0.97,
          autoAlpha: 0,
          duration: 0.55,
          stagger: { amount: 0.32, from: "start" },
          ease: "power2.out",
          clearProps: "transform,visibility",
          scrollTrigger: {
            trigger: "#imkoniyatlar",
            start: "top 80%",
            once: true,
          },
        });
      },
      pageRef
    );

    return () => mm.revert();
  }, []);

  const handleCardHover = (e, entering) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.to(e.currentTarget, {
      y: entering ? -5 : 0,
      scale: entering ? 1.012 : 1,
      duration: 0.25,
      ease: "power2.out",
      overwrite: "auto",
    });
  };

  const loggedInTarget = user?.role === "admin" ? "/admin" : "/account";

  return (
    <div
      ref={pageRef}
      className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors overflow-x-clip"
    >
      <header className="sticky top-0 z-20 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 py-3 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2 min-w-0 shrink-0">
            <img
              src="logo.png"
              alt="SpeakBridge AI"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl object-cover bg-white ring-1 ring-slate-200 dark:ring-slate-700 shrink-0"
            />
            <div className="min-w-0">
              <span className="block text-sm sm:text-lg font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                SpeakBridge AI
              </span>
              <span className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                IELTS / CEFR O‘quv Platformasi
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#maqsad"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition"
            >
              Maqsad
            </a>
            <a
              href="#imkoniyatlar"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition"
            >
              Imkoniyatlar
            </a>
            <a
              href="#asoschilar"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition"
            >
              Jamoa
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <ThemeToggle compact />
            {user ? (
              <Link
                to={loggedInTarget}
                className="px-3 sm:px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold whitespace-nowrap transition"
              >
                <span className="sm:hidden">Akkaunt</span>
                <span className="hidden sm:inline">Akkauntga o‘tish</span>
              </Link>
            ) : (
              <Link
                to="/auth"
                className="px-3 sm:px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold whitespace-nowrap transition"
              >
                <span className="sm:hidden">Kirish</span>
                <span className="hidden sm:inline">Kirish / Ro‘yxatdan o‘tish</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 relative">
        <div
          aria-hidden="true"
          className="gsap-float-orb pointer-events-none select-none will-change-transform absolute -top-10 right-6 w-64 h-64 rounded-full bg-blue-500/10 dark:bg-blue-500/15 blur-3xl"
        />

        <section className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-14 sm:pt-16 sm:pb-20">
          <div className="max-w-3xl space-y-5">
            <span className="gsap-hero-item inline-block px-3.5 py-1 rounded-full text-xs font-semibold bg-blue-600/10 text-blue-600 dark:text-blue-400 border border-blue-600/20">
              Ingliz tili • IELTS & CEFR tayyorlov
            </span>

            <h1 className="gsap-hero-item will-change-transform text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              SpeakBridge AI — ingliz tilini amaliy mashqlar va AI yordamida o‘rganish platformasi
            </h1>

            <p className="gsap-hero-item will-change-transform text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Platforma o‘quvchilarga <strong>Listening</strong>, <strong>Reading</strong>,{" "}
              <strong>Writing</strong>, <strong>Speaking</strong> va <strong>Mock Exam</strong>{" "}
              bo‘limlari orqali bilimlarini sinash, ovozli javob berish hamda xatolar ustida
              ishlash imkonini beradi. Mashqlarni boshlash uchun kirish yoki ro‘yxatdan o‘tish
              sahifasiga o‘ting.
            </p>

            <div className="gsap-hero-item will-change-transform flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={user ? loggedInTarget : "/auth"}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition shadow-sm"
              >
                {user ? "Akkauntga o‘tish" : "Kirish / Ro‘yxatdan o‘tish"}
              </Link>
              <a
                href="#imkoniyatlar"
                className="px-5 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-sm transition"
              >
                Nimalar borligini ko‘rish
              </a>
            </div>
          </div>
        </section>

        <section
          id="maqsad"
          className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <div className="gsap-goal-card will-change-transform space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Loyiha maqsadi
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold">
                Nima uchun SpeakBridge AI yaratildi?
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                Ko‘plab o‘quvchilar nazariy qoidalarni bilsa-da, tinglash, matndan ma’lumot
                topish, insho yozish va erkin gapirishda qiyinchilikka duch keladi. SpeakBridge AI
                ushbu bo‘shliqlarni to‘ldirish uchun barcha asosiy ko‘nikmalarni bir joyga jamlaydi.
              </p>
            </div>

            <div className="gsap-goal-card will-change-transform rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3.5">
              <h3 className="text-base font-bold">Platforma nima qiladi?</h3>
              <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
                {GOALS.map((goal, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-1.5 w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                    <span>{goal}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="imkoniyatlar" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Platforma tarkibi
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold">
              Ichida qanday bo‘limlar bor?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Ro‘yxatdan o‘tib kirganingizdan so‘ng quyidagi bo‘limlardan foydalanishingiz mumkin:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MODULES.map((mod) => (
              <div
                key={mod.title}
                onMouseEnter={(e) => handleCardHover(e, true)}
                onMouseLeave={(e) => handleCardHover(e, false)}
                className="gsap-module-card will-change-transform rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300">
                    {mod.badge}
                  </span>
                  <h3 className="text-lg font-bold">{mod.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {mod.description}
                  </p>
                </div>

                <div>
                  <Link
                    to={user ? `/${mod.title.toLowerCase().replace(/\s+/g, "-")}` : "/auth"}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    {user ? `${mod.title} bo‘limiga kirish →` : "Boshlash uchun kiring →"}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer
        id="asoschilar"
        className="border-t border-slate-800 bg-slate-950 text-slate-300"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs sm:text-sm">
          <p className="text-slate-300">
            © 2026 SpeakBridge AI · Ta’lim uchun loyiha prototipi
          </p>
          <p className="text-slate-300">
            Jamoa: Hazratqulova Sug‘diyona · Abdullayeva Marjon
          </p>
        </div>
      </footer>
    </div>
  );
}