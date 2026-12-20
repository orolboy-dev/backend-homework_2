import { createContext, useContext, useEffect, useState } from "react";

const AppContext = createContext(null);

const API_URL =
  import.meta.env.VITE_API_URL || "https://backend-seven-ashen-m7wqkw1hia.vercel.app";

const STUDENTS_STORAGE_KEY = "sb_registered_students";

function readLocalStudents() {
  try {
    const raw = localStorage.getItem(STUDENTS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalStudents(list) {
  try {
    localStorage.setItem(STUDENTS_STORAGE_KEY, JSON.stringify(list));
  } catch {}
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("sb_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [students, setStudents] = useState(() => readLocalStudents());

  const [customListeningTests, setCustomListeningTests] = useState(() => {
    try {
      const saved = localStorage.getItem("sb_listening_tests");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [customWritingTopics, setCustomWritingTopics] = useState(() => {
    try {
      const saved = localStorage.getItem("sb_writing_topics");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem("sb_theme") === "dark";
    } catch {
      return false;
    }
  });

  const mergeAndSaveStudents = (incomingList) => {
    const currentLocal = readLocalStudents();
    const map = new Map();

    for (const item of currentLocal) {
      const key = (item.username || item.id || item.name || "").toLowerCase();
      if (key) map.set(key, item);
    }

    for (const item of incomingList || []) {
      const key = (item.username || item.id || item.name || "").toLowerCase();
      if (!key) continue;
      const existing = map.get(key) || {};
      map.set(key, {
        ...existing,
        ...item,
        username: item.username || existing.username || "",
        password: item.password || existing.password || "",
        lastSeen: item.lastSeen || item.lastLogin || existing.lastSeen || "",
      });
    }

    const merged = Array.from(map.values());
    writeLocalStudents(merged);
    setStudents(merged);
    return merged;
  };

  const refreshStudents = async () => {
    const localList = readLocalStudents();
    setStudents(localList);

    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("adminToken") ||
        localStorage.getItem("authToken");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(`${API_URL}/api/users`, { headers });
      if (!res.ok) return;
      const data = await res.json();
      const rawList = Array.isArray(data)
        ? data
        : Array.isArray(data.users)
        ? data.users
        : Array.isArray(data.students)
        ? data.students
        : [];
      mergeAndSaveStudents(rawList);
    } catch {
      // lokal ro'yxat baribir ishlaydi
    }
  };

  useEffect(() => {
    refreshStudents();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    try {
      localStorage.setItem("sb_theme", darkMode ? "dark" : "light");
    } catch {}
  }, [darkMode]);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem("sb_user", JSON.stringify(user));
      } else {
        localStorage.removeItem("sb_user");
      }
    } catch {}
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem("sb_listening_tests", JSON.stringify(customListeningTests));
    } catch {}
  }, [customListeningTests]);

  useEffect(() => {
    try {
      localStorage.setItem("sb_writing_topics", JSON.stringify(customWritingTopics));
    } catch {}
  }, [customWritingTopics]);

  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  const registerUser = async ({ name, grade, username, password }) => {
    const cleanName = (name || "").trim();
    const cleanUser = (username || "").trim();
    const cleanPass = (password || "").trim();
    const studentGrade = grade || "7-sinf";

    if (!cleanName) {
      return { ok: false, message: "Ism va familiyani kiriting." };
    }
    if (!cleanUser) {
      return { ok: false, message: "Login kiriting." };
    }
    if (!cleanPass) {
      return { ok: false, message: "Parol kiriting." };
    }

    const existingLocal = readLocalStudents();
    const alreadyExists = existingLocal.some(
      (s) => (s.username || "").toLowerCase() === cleanUser.toLowerCase()
    );
    if (alreadyExists) {
      return {
        ok: false,
        message: "Bu login allaqachon ro‘yxatdan o‘tgan. Kirish bo‘limidan kiring yoki boshqa login tanlang.",
      };
    }

    const nowIso = new Date().toISOString();
    const newStudent = {
      id: `student-${Date.now()}`,
      name: cleanName,
      fullName: cleanName,
      grade: studentGrade,
      username: cleanUser,
      password: cleanPass,
      role: "student",
      lastSeen: nowIso,
      lastLogin: nowIso,
    };

    try {
      await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newStudent),
      }).catch(() => null);
    } catch {
      // backend ishlamasa ham lokal saqlanadi
    }

    mergeAndSaveStudents([newStudent]);
    setUser(newStudent);
    return { ok: true, role: "student" };
  };

  const loginUser = async ({ username, password }) => {
    const cleanUser = (username || "").trim();
    const cleanPass = (password || "").trim();

    if (!cleanUser || !cleanPass) {
      return {
        ok: false,
        message: "Login va parolni kiriting.",
      };
    }

    if (cleanUser === "Pass2011@" && cleanPass === "Pass2011@") {
      const adminUser = {
        name: "Administrator",
        username: "Pass2011@",
        role: "admin",
      };
      setUser(adminUser);
      return { ok: true, role: "admin" };
    }

    const localList = readLocalStudents();
    const matched = localList.find(
      (s) => (s.username || "").toLowerCase() === cleanUser.toLowerCase()
    );

    if (!matched) {
      return {
        ok: false,
        code: "NOT_FOUND",
        message:
          "Bunday login bilan akkaunt topilmadi. Avval «Ro‘yxatdan o‘tish» orqali yangi akkaunt oching.",
      };
    }

    if (matched.password !== cleanPass) {
      return {
        ok: false,
        code: "WRONG_PASSWORD",
        message:
          "Login yoki parol xato. Qayta tekshiring yoki yangi akkaunt oching.",
      };
    }

    const nowIso = new Date().toISOString();
    const updatedStudent = {
      ...matched,
      lastSeen: nowIso,
      lastLogin: nowIso,
      role: "student",
    };

    try {
      await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: cleanUser,
          password: cleanPass,
          lastSeen: nowIso,
          lastLogin: nowIso,
        }),
      }).catch(() => null);
    } catch {
      // ignore
    }

    mergeAndSaveStudents([updatedStudent]);
    setUser(updatedStudent);
    return { ok: true, role: "student" };
  };

  const logout = () => {
    setUser(null);
  };

  const addListeningTest = (newTest) => {
    setCustomListeningTests((prev) => [newTest, ...prev]);
  };

  const addWritingTopic = (newTopic) => {
    setCustomWritingTopics((prev) => [newTopic, ...prev]);
  };

  return (
    <AppContext.Provider
      value={{
        user,
        students,
        customListeningTests,
        customWritingTopics,
        darkMode,
        toggleDarkMode,
        registerUser,
        loginUser,
        refreshStudents,
        logout,
        addListeningTest,
        addWritingTopic,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}