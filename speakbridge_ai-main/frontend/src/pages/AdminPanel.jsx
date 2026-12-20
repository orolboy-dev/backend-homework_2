import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import ThemeToggle from "../components/ThemeToggle";

const API_URL =
  import.meta.env.VITE_API_URL || "https://backend-seven-ashen-m7wqkw1hia.vercel.app";

const MIN_LISTENING_QUESTIONS = 4;
const MAX_LISTENING_QUESTIONS = 15;

const READING_AUTO_COUNT = 10;
const READING_AI_COUNT = 5;
const TOTAL_READING_QUESTIONS = READING_AUTO_COUNT + READING_AI_COUNT; // 15

const CATEGORY_OPTIONS = [
  { value: "listening", label: "Listening" },
  { value: "reading", label: "Reading" },
  { value: "writing", label: "Writing" },
];

const createEmptyQuestion = (num) => ({
  id: Date.now() + num,
  question: "",
  imageData: "",
  imageName: "",
  options: ["", "", "", ""],
  correctIndex: 0,
});

const createInitialListeningQuestions = () =>
  Array.from({ length: MIN_LISTENING_QUESTIONS }, (_, i) =>
    createEmptyQuestion(i + 1)
  );

const createInitialReadingQuestions = () => {
  const autoQuestions = Array.from({ length: READING_AUTO_COUNT }, (_, i) => ({
    id: `reading-auto-${i + 1}`,
    type: "auto",
    question: "",
    options: ["", "", "", ""],
    correctIndex: 0,
  }));

  const aiQuestions = Array.from({ length: READING_AI_COUNT }, (_, i) => ({
    id: `reading-ai-${i + 1}`,
    type: "ai",
    question: "",
    sampleAnswer: "",
    rubric: "",
  }));

  return [...autoQuestions, ...aiQuestions];
};

function toLocalDayKey(input) {
  if (!input) return "";
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) {
    const match = String(input).match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : "";
  }
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const normalizeStudent = (item, idx) => {
  const name =
    item.name ||
    item.fullName ||
    item.fullname ||
    item.username ||
    item.email ||
    `Foydalanuvchi #${idx + 1}`;
  const grade = item.grade || item.className || item.sinf || item.level || "";
  const rawLastSeen =
    item.lastSeen ||
    item.lastLogin ||
    item.last_login ||
    item.updatedAt ||
    "";

  const todayKey = toLocalDayKey(new Date());
  const seenDayKey = toLocalDayKey(rawLastSeen);
  const visitedToday = Boolean(seenDayKey && seenDayKey === todayKey);

  return {
    id: item.id || item._id || item.uid || `student-${idx}`,
    name,
    grade,
    visitedToday,
    statusLabel: visitedToday ? "Bugun kirdi" : "Bugun kirmadi",
  };
};

export default function AdminPanel() {
  const appContext = useApp();
  const { addListeningTest, logout } = appContext;
  const addReadingTest = appContext.addReadingTest;
  const addWritingTopic = appContext.addWritingTopic;
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [studentsError, setStudentsError] = useState("");

  const [activeTab, setActiveTab] = useState("attendance");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [category, setCategory] = useState("listening");
  const [categoryOpen, setCategoryOpen] = useState(false);
  const categoryMenuRef = useRef(null);

  const [title, setTitle] = useState("");
  const [level, setLevel] = useState("CEFR B1 / IELTS Band 5.5");
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  // Listening state
  const [audioData, setAudioData] = useState("");
  const [audioFileName, setAudioFileName] = useState("");
  const [questions, setQuestions] = useState(createInitialListeningQuestions);

  // Reading state (10 auto + 5 AI text = 15 questions)
  const [passage, setPassage] = useState("");
  const [readingQuestions, setReadingQuestions] = useState(
    createInitialReadingQuestions
  );

  // Writing topic state
  const [writingPrompt, setWritingPrompt] = useState("");
  const [writingMinWords, setWritingMinWords] = useState("");

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        categoryMenuRef.current &&
        !categoryMenuRef.current.contains(event.target)
      ) {
        setCategoryOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    let ignore = false;

    async function loadRegisteredStudents() {
      try {
        setStudentsLoading(true);
        setStudentsError("");

        const token =
          localStorage.getItem("token") ||
          localStorage.getItem("adminToken") ||
          localStorage.getItem("authToken");

        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const candidatePaths = ["/api/users", "/api/students", "/api/auth/users"];
        let response = null;
        let lastStatus = null;

        for (const path of candidatePaths) {
          const res = await fetch(`${API_URL}${path}`, { headers });
          lastStatus = res.status;
          if (res.ok) {
            response = res;
            break;
          }
          if (res.status !== 404) {
            throw new Error(`Backend xatosi (${res.status})`);
          }
        }

        if (!response) {
          throw new Error(
            `Foydalanuvchilar ro'yxati endpointi topilmadi (${lastStatus || "404"})`
          );
        }

        const data = await response.json();
        const rawList = Array.isArray(data)
          ? data
          : Array.isArray(data.users)
          ? data.users
          : Array.isArray(data.students)
          ? data.students
          : Array.isArray(data.data)
          ? data.data
          : [];

        if (!ignore) {
          setStudents(rawList.map(normalizeStudent));
        }
      } catch (err) {
        if (!ignore) {
          setStudentsError(
            err.message || "Ro'yxatdan o'tgan foydalanuvchilarni yuklab bo'lmadi"
          );
        }
      } finally {
        if (!ignore) {
          setStudentsLoading(false);
        }
      }
    }

    loadRegisteredStudents();
    return () => {
      ignore = true;
    };
  }, []);

  const filteredStudents = students.filter((s) => {
    const matchesQuery =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.grade || "").toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && s.visitedToday) ||
      (statusFilter === "inactive" && !s.visitedToday);
    return matchesQuery && matchesStatus;
  });

  // Listening handlers
  const handleAudioUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setAudioData(typeof reader.result === "string" ? reader.result : "");
    };
    reader.readAsDataURL(file);
  };

  const handleQuestionImageUpload = (qIndex, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      setQuestions((prev) =>
        prev.map((q, idx) =>
          idx === qIndex ? { ...q, imageData: result, imageName: file.name } : q
        )
      );
    };
    reader.readAsDataURL(file);
  };

  const addQuestion = () => {
    setQuestions((prev) => {
      if (prev.length >= MAX_LISTENING_QUESTIONS) return prev;
      return [...prev, createEmptyQuestion(prev.length + 1)];
    });
  };

  const removeQuestion = (qIndex) => {
    if (questions.length <= MIN_LISTENING_QUESTIONS) return;
    setQuestions((prev) => prev.filter((_, idx) => idx !== qIndex));
  };

  const updateQuestionText = (qIndex, value) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === qIndex ? { ...q, question: value } : q))
    );
  };

  const updateOptionText = (qIndex, optIndex, value) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex) return q;
        const nextOptions = [...q.options];
        nextOptions[optIndex] = value;
        return { ...q, options: nextOptions };
      })
    );
  };

  const updateCorrectOption = (qIndex, optIndex) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === qIndex ? { ...q, correctIndex: optIndex } : q))
    );
  };

  // Reading handlers
  const updateReadingQuestionText = (qIndex, value) => {
    setReadingQuestions((prev) =>
      prev.map((q, idx) => (idx === qIndex ? { ...q, question: value } : q))
    );
  };

  const updateReadingOptionText = (qIndex, optIndex, value) => {
    setReadingQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex) return q;
        const nextOptions = [...q.options];
        nextOptions[optIndex] = value;
        return { ...q, options: nextOptions };
      })
    );
  };

  const updateReadingCorrectOption = (qIndex, optIndex) => {
    setReadingQuestions((prev) =>
      prev.map((q, idx) => (idx === qIndex ? { ...q, correctIndex: optIndex } : q))
    );
  };

  const updateReadingAiField = (qIndex, field, value) => {
    setReadingQuestions((prev) =>
      prev.map((q, idx) => (idx === qIndex ? { ...q, [field]: value } : q))
    );
  };

  const saveReadingTestToStorage = (testObj) => {
    try {
      const existing = JSON.parse(
        localStorage.getItem("speakbridge_reading_tests") || "[]"
      );
      const updated = [testObj, ...(Array.isArray(existing) ? existing : [])];
      localStorage.setItem("speakbridge_reading_tests", JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  };

  const saveWritingTopicToStorage = (topicObj) => {
    try {
      const existing = JSON.parse(
        localStorage.getItem("sb_writing_topics") || "[]"
      );
      const updated = [topicObj, ...(Array.isArray(existing) ? existing : [])];
      localStorage.setItem("sb_writing_topics", JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  };

  const handleSaveTest = (e) => {
    e.preventDefault();
    setFeedback({ type: "", text: "" });

    if (category === "writing") {
      if (!writingPrompt.trim()) {
        setFeedback({
          type: "error",
          text: "Writing uchun mavzu matnini (prompt) kiriting.",
        });
        return;
      }

      const parsedMinWords = Number(writingMinWords);
      const newTopic = {
        id: `custom-writing-${Date.now()}`,
        title: title.trim() || writingPrompt.trim().slice(0, 60),
        prompt: writingPrompt.trim(),
        level: level.trim() || "CEFR B1 / IELTS Band 5.5",
        minWords:
          writingMinWords !== "" && !Number.isNaN(parsedMinWords) && parsedMinWords > 0
            ? parsedMinWords
            : undefined,
      };

      if (typeof addWritingTopic === "function") {
        addWritingTopic(newTopic);
      }
      saveWritingTopicToStorage(newTopic);

      setTitle("");
      setWritingPrompt("");
      setWritingMinWords("");
      setFeedback({
        type: "success",
        text: "Writing mavzusi saqlandi.",
      });
      return;
    }

    if (!title.trim()) {
      setFeedback({ type: "error", text: "Test sarlavhasini kiriting." });
      return;
    }

    if (category === "listening") {
      if (!audioData) {
        setFeedback({ type: "error", text: "Listening uchun audio fayl kiriting." });
        return;
      }

      if (questions.length < MIN_LISTENING_QUESTIONS) {
        setFeedback({
          type: "error",
          text: `Listening uchun kamida ${MIN_LISTENING_QUESTIONS} ta savol kiriting.`,
        });
        return;
      }

      if (questions.length > MAX_LISTENING_QUESTIONS) {
        setFeedback({
          type: "error",
          text: `Listening uchun ko‘pi bilan ${MAX_LISTENING_QUESTIONS} ta savol kiritish mumkin.`,
        });
        return;
      }

      const cleanedQuestions = questions.map((q, idx) => {
        const filledOptions = q.options.map((o) => o.trim()).filter(Boolean);
        return {
          id: q.id || idx + 1,
          question: q.question.trim() || `Question ${idx + 1}`,
          image: q.imageData || "",
          options: filledOptions.length >= 2 ? filledOptions : ["Option A", "Option B"],
          correctAnswer:
            q.options[q.correctIndex]?.trim() || filledOptions[0] || "Option A",
        };
      });

      addListeningTest({
        id: `custom-listening-${Date.now()}`,
        title: title.trim(),
        level,
        maxPlays: 2,
        audioUrl: audioData,
        audioName: audioFileName,
        questions: cleanedQuestions,
      });

      setTitle("");
      setAudioData("");
      setAudioFileName("");
      setQuestions(createInitialListeningQuestions());
      setFeedback({
        type: "success",
        text: `Listening testi (${cleanedQuestions.length} ta savol bilan) saqlandi va Listening bo‘limiga qo‘shildi.`,
      });
      return;
    }

    if (category === "reading") {
      if (!passage.trim()) {
        setFeedback({
          type: "error",
          text: "Reading bo‘limi uchun o‘qish matnini (passage) kiriting.",
        });
        return;
      }

      if (readingQuestions.length < TOTAL_READING_QUESTIONS) {
        setFeedback({
          type: "error",
          text: `Reading uchun kamida ${TOTAL_READING_QUESTIONS} ta savol bo‘lishi kerak (10 ta dastur tekshiradigan test + 5 ta AI tekshiradigan matnli savol).`,
        });
        return;
      }

      const autoQuestions = readingQuestions.slice(0, READING_AUTO_COUNT);
      const aiQuestions = readingQuestions.slice(
        READING_AUTO_COUNT,
        TOTAL_READING_QUESTIONS
      );

      for (let i = 0; i < autoQuestions.length; i++) {
        const q = autoQuestions[i];
        const filledOpts = q.options.map((o) => o.trim()).filter(Boolean);
        if (!q.question.trim()) {
          setFeedback({
            type: "error",
            text: `Dastur tekshiradigan ${i + 1}-savol matnini kiriting.`,
          });
          return;
        }
        if (filledOpts.length < 2) {
          setFeedback({
            type: "error",
            text: `Dastur tekshiradigan ${i + 1}-savolga kamida 2 ta variant kiriting.`,
          });
          return;
        }
      }

      for (let i = 0; i < aiQuestions.length; i++) {
        const q = aiQuestions[i];
        if (!q.question.trim()) {
          setFeedback({
            type: "error",
            text: `AI tekshiradigan ${i + 1}-matnli savol (jami ${READING_AUTO_COUNT + i + 1}-savol) matnini kiriting.`,
          });
          return;
        }
      }

      const formattedAuto = autoQuestions.map((q, idx) => {
        const options = q.options.map((o) => o.trim()).filter(Boolean);
        const selectedCorrect = q.options[q.correctIndex]?.trim();
        return {
          id: q.id || `auto-${idx + 1}`,
          number: idx + 1,
          gradedBy: "system",
          type: "multiple-choice",
          question: q.question.trim(),
          options,
          correctIndex: q.correctIndex,
          correctAnswer: selectedCorrect || options[0],
        };
      });

      const formattedAi = aiQuestions.map((q, idx) => ({
        id: q.id || `ai-${idx + 1}`,
        number: READING_AUTO_COUNT + idx + 1,
        gradedBy: "ai",
        type: "open-text",
        question: q.question.trim(),
        sampleAnswer: q.sampleAnswer.trim(),
        rubric: q.rubric.trim(),
        aiEndpoint: `${API_URL}/api/reading/grade`,
      }));

      const newReadingTest = {
        id: `custom-reading-${Date.now()}`,
        title: title.trim(),
        level,
        passage: passage.trim(),
        totalQuestions: TOTAL_READING_QUESTIONS,
        systemGradedCount: READING_AUTO_COUNT,
        aiGradedCount: READING_AI_COUNT,
        questions: [...formattedAuto, ...formattedAi],
      };

      if (typeof addReadingTest === "function") {
        addReadingTest(newReadingTest);
      }
      saveReadingTestToStorage(newReadingTest);

      setTitle("");
      setPassage("");
      setReadingQuestions(createInitialReadingQuestions());
      setFeedback({
        type: "success",
        text: `Reading testi (${TOTAL_READING_QUESTIONS} ta savol: 10 ta dastur tekshiradigan test + 5 ta AI tekshiradigan matnli savol) saqlandi.`,
      });
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/auth");
  };

  const selectedCategoryObj =
    CATEGORY_OPTIONS.find((item) => item.value === category) || CATEGORY_OPTIONS[0];

  const autoList = readingQuestions.slice(0, READING_AUTO_COUNT);
  const aiList = readingQuestions.slice(READING_AUTO_COUNT, TOTAL_READING_QUESTIONS);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <header className="sticky top-0 z-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-blue-600 dark:text-blue-400">
            SpeakBridge AI — Admin Panel
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Kunlik kirish yo‘qlamasi va Listening / Reading / Writing boshqaruvi
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ThemeToggle compact />
          <button
            type="button"
            onClick={handleLogout}
            className="px-3.5 py-2 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 transition"
          >
            Chiqish
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveTab("attendance");
              setFeedback({ type: "", text: "" });
            }}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition ${
              activeTab === "attendance"
                ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            Yo‘qlama
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("add-test");
              setFeedback({ type: "", text: "" });
            }}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition ${
              activeTab === "add-test"
                ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            Test qo‘shish
          </button>
        </div>

        {activeTab === "attendance" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 justify-between">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="O‘quvchi ism-familiyasi yoki sinfi bo‘yicha qidirish..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
              <div className="flex gap-2">
                {[
                  { id: "all", label: "Barchasi" },
                  { id: "active", label: "Bugun kirganlar" },
                  { id: "inactive", label: "Bugun kirmaganlar" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                      statusFilter === tab.id
                        ? "bg-slate-900 dark:bg-blue-600 text-white"
                        : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3.5 px-5 font-medium">Ism va familiya</th>
                    <th className="py-3.5 px-5 font-medium">Sinf</th>
                    <th className="py-3.5 px-5 font-medium">Bugungi kirish</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {studentsLoading ? (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-slate-500">
                        Ro‘yxatdan o‘tganlar yuklanmoqda...
                      </td>
                    </tr>
                  ) : studentsError ? (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-red-600 dark:text-red-400">
                        {studentsError}
                      </td>
                    </tr>
                  ) : filteredStudents.length > 0 ? (
                    filteredStudents.map((student) => (
                      <tr
                        key={student.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                      >
                        <td className="py-3.5 px-5 font-medium">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                student.visitedToday
                                  ? "bg-emerald-500"
                                  : "bg-amber-500"
                              }`}
                            />
                            <span>{student.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-5 text-slate-600 dark:text-slate-400">
                          {student.grade || "—"}
                        </td>
                        <td className="py-3.5 px-5">
                          {student.visitedToday ? (
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                              Bugun kirdi
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                              Bugun kirmadi
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-slate-500">
                        Hozircha ro‘yxatdan o‘tgan foydalanuvchi topilmadi.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "add-test" && (
          <form
            onSubmit={handleSaveTest}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6 shadow-sm"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div ref={categoryMenuRef} className="relative">
                <label className="block text-sm font-medium mb-1.5 text-slate-700 dark:text-slate-300">
                  Bo‘lim
                </label>
                <button
                  type="button"
                  onClick={() => setCategoryOpen((prev) => !prev)}
                  aria-expanded={categoryOpen}
                  className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition cursor-pointer ${
                    categoryOpen
                      ? "bg-slate-100 dark:bg-slate-800 border-blue-500 text-slate-900 dark:text-white ring-2 ring-blue-500/30"
                      : "bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600"
                  }`}
                >
                  <span className="truncate">{selectedCategoryObj.label}</span>
                  <svg
                    className={`w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400 transition-transform duration-150 ${
                      categoryOpen ? "rotate-180" : ""
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {categoryOpen && (
                  <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-lg py-1 overflow-hidden">
                    {CATEGORY_OPTIONS.map((opt) => {
                      const isSelected = category === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setCategory(opt.value);
                            setCategoryOpen(false);
                            setFeedback({ type: "", text: "" });
                          }}
                          className={`w-full flex items-center justify-between px-4 py-2.5 text-left text-sm transition cursor-pointer ${
                            isSelected
                              ? "bg-blue-600 text-white font-medium"
                              : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70"
                          }`}
                        >
                          <span>{opt.label}</span>
                          {isSelected && (
                            <span className="text-xs font-semibold">✓</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5 text-slate-700 dark:text-slate-300">
                  {category === "writing" ? "Mavzu nomi (ixtiyoriy)" : "Test nomi"}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    category === "writing"
                      ? "Masalan: Digital Tools in Education"
                      : category === "reading"
                      ? "Masalan: Reading Passage 1 — Renewable Energy"
                      : "Masalan: Part 1 — Library & Study"
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5 text-slate-700 dark:text-slate-300">
                  Daraja
                </label>
                <input
                  type="text"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  placeholder="CEFR B1 / IELTS Band 5.5"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {category === "writing" && (
              <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="p-4 rounded-xl bg-purple-50/70 dark:bg-purple-950/20 border border-purple-200/80 dark:border-purple-900/40 space-y-3">
                  <label className="block text-sm font-semibold text-purple-900 dark:text-purple-200">
                    Writing mavzu matni (Prompt)
                  </label>
                  <textarea
                    rows={5}
                    value={writingPrompt}
                    onChange={(e) => setWritingPrompt(e.target.value)}
                    placeholder="O‘quvchilar yozadigan Writing mavzusini kiriting..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />

                  <div className="max-w-xs">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Minimal so‘z soni (ixtiyoriy)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={2000}
                      value={writingMinWords}
                      onChange={(e) => setWritingMinWords(e.target.value)}
                      placeholder="Masalan: 120"
                      className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {category === "listening" && (
              <div className="space-y-5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/70 dark:border-blue-900/40 space-y-2">
                  <label className="block text-sm font-semibold text-blue-900 dark:text-blue-200">
                    1. Audio fayl kiriting (MP3 / WAV / OGG)
                  </label>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleAudioUpload}
                    className="block w-full text-sm text-slate-600 dark:text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-medium file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer"
                  />
                  {audioFileName && (
                    <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                      Tanlangan audio: {audioFileName}
                    </p>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold">
                        2. Savollar ({questions.length} ta — min {MIN_LISTENING_QUESTIONS}, max{" "}
                        {MAX_LISTENING_QUESTIONS})
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Xohlasangiz har bir savolga rasm ham biriktirishingiz mumkin.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addQuestion}
                      disabled={questions.length >= MAX_LISTENING_QUESTIONS}
                      className="px-4 py-2 rounded-xl text-sm font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      + Savol qo‘shish ({questions.length}/{MAX_LISTENING_QUESTIONS})
                    </button>
                  </div>

                  {questions.map((q, qIdx) => (
                    <div
                      key={q.id}
                      className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                          Savol #{qIdx + 1}
                        </span>
                        {questions.length > MIN_LISTENING_QUESTIONS && (
                          <button
                            type="button"
                            onClick={() => removeQuestion(qIdx)}
                            className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline"
                          >
                            O‘chirish
                          </button>
                        )}
                      </div>

                      <input
                        type="text"
                        value={q.question}
                        onChange={(e) => updateQuestionText(qIdx, e.target.value)}
                        placeholder={`${qIdx + 1}-savol matni`}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                      />

                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                          Savol rasmi (ixtiyoriy)
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleQuestionImageUpload(qIdx, e)}
                          className="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-200 dark:file:bg-slate-700 file:text-slate-800 dark:text-slate-200 cursor-pointer"
                        />
                        {q.imageData && (
                          <img
                            src={q.imageData}
                            alt={`Savol ${qIdx + 1}`}
                            className="mt-2 max-h-40 rounded-xl border border-slate-200 dark:border-slate-700 object-contain"
                          />
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, optIdx) => (
                          <div
                            key={optIdx}
                            className="flex items-center gap-2 bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700"
                          >
                            <input
                              type="radio"
                              name={`correct-${q.id}`}
                              checked={q.correctIndex === optIdx}
                              onChange={() => updateCorrectOption(qIdx, optIdx)}
                              title="To‘g‘ri javobni belgilash"
                              className="accent-blue-600"
                            />
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) => updateOptionText(qIdx, optIdx, e.target.value)}
                              placeholder={`Variant ${optIdx + 1}`}
                              className="w-full bg-transparent text-sm focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {category === "reading" && (
              <div className="space-y-6 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/70 dark:border-blue-900/40 space-y-2">
                  <label className="block text-sm font-semibold text-blue-900 dark:text-blue-200">
                    1. Reading matni (Passage)
                  </label>
                  <textarea
                    rows={6}
                    value={passage}
                    onChange={(e) => setPassage(e.target.value)}
                    placeholder="O‘quvchilar o‘qib javob beradigan matnni kiriting..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-semibold text-emerald-700 dark:text-emerald-400">
                      2. Dastur tekshiradigan test savollari ({READING_AUTO_COUNT} ta — 1–10-savollar)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Bu 10 ta savol variantli bo‘lib, javoblarni dasturning o‘zi avtomatik tekshiradi.
                    </p>
                  </div>

                  {autoList.map((q, qIdx) => (
                    <div
                      key={q.id}
                      className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-3"
                    >
                      <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                        Test savol #{qIdx + 1} (Dastur tekshiradi)
                      </span>

                      <input
                        type="text"
                        value={q.question}
                        onChange={(e) => updateReadingQuestionText(qIdx, e.target.value)}
                        placeholder={`${qIdx + 1}-test savoli matni`}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, optIdx) => (
                          <div
                            key={optIdx}
                            className="flex items-center gap-2 bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700"
                          >
                            <input
                              type="radio"
                              name={`reading-correct-${q.id}`}
                              checked={q.correctIndex === optIdx}
                              onChange={() => updateReadingCorrectOption(qIdx, optIdx)}
                              title="To‘g‘ri javobni belgilash"
                              className="accent-emerald-600"
                            />
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) =>
                                updateReadingOptionText(qIdx, optIdx, e.target.value)
                              }
                              placeholder={`Variant ${optIdx + 1}`}
                              className="w-full bg-transparent text-sm focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-semibold text-purple-700 dark:text-purple-400">
                      3. AI tekshiradigan matnli savollar ({READING_AI_COUNT} ta — 11–15-savollar)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Bu 5 ta savolga o‘quvchi erkin matn yozadi, javobni esa AI tekshiradi.
                    </p>
                  </div>

                  {aiList.map((q, idx) => {
                    const globalIndex = READING_AUTO_COUNT + idx;
                    return (
                      <div
                        key={q.id}
                        className="p-4 rounded-2xl border border-purple-200/80 dark:border-purple-900/50 bg-purple-50/30 dark:bg-purple-950/15 space-y-3"
                      >
                        <span className="text-sm font-semibold text-purple-600 dark:text-purple-400">
                          Matnli savol #{globalIndex + 1} (AI tekshiradi)
                        </span>

                        <input
                          type="text"
                          value={q.question}
                          onChange={(e) =>
                            updateReadingQuestionText(globalIndex, e.target.value)
                          }
                          placeholder={`${globalIndex + 1}-matnli savol`}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                        />

                        <textarea
                          rows={2}
                          value={q.sampleAnswer}
                          onChange={(e) =>
                            updateReadingAiField(
                              globalIndex,
                              "sampleAnswer",
                              e.target.value
                            )
                          }
                          placeholder="Namuna javob yoki tayanch fikrlar (AI solishtirishi uchun, ixtiyoriy)"
                          className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                        />

                        <input
                          type="text"
                          value={q.rubric}
                          onChange={(e) =>
                            updateReadingAiField(globalIndex, "rubric", e.target.value)
                          }
                          placeholder="Baholash mezoni / kalit so‘zlar (ixtiyoriy)"
                          className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {feedback.text && (
              <div
                className={`p-3.5 rounded-xl text-sm font-medium ${
                  feedback.type === "error"
                    ? "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300"
                    : "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300"
                }`}
              >
                {feedback.text}
              </div>
            )}

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition"
            >
              {category === "writing" ? "Mavzuni saqlash" : "Testni saqlash"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}