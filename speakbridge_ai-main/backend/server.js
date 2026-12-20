import "dotenv/config";
import cors from "cors";
import crypto from "crypto";
import express from "express";
import fs from "fs";
import multer from "multer";
import path from "path";

const app = express();

const PORT = Number(process.env.PORT) || 4000;
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const INTERACTIONS_URL =
  process.env.GEMINI_INTERACTIONS_URL ||
  "https://generativelanguage.googleapis.com/v1beta/interactions";

const USERS_FILE =
  process.env.USERS_FILE || path.join("/tmp", "speakbridge_users.json");

const ALLOWED_AUDIO_TYPES = new Set([
  "audio/webm",
  "audio/ogg",
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/m4a",
  "audio/wav",
  "audio/x-wav",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB
  fileFilter: (_req, file, cb) => {
    if (
      ALLOWED_AUDIO_TYPES.has(file.mimetype) ||
      file.mimetype?.startsWith("audio/")
    ) {
      return cb(null, true);
    }
    return cb(new Error("Faqat audio fayllar (webm, mp3, wav, ogg, m4a) qabul qilinadi"));
  },
});

// Oddiy in-memory rate limiter (har IP uchun daqiqasiga 60 so'rov)
const rateBuckets = new Map();
function rateLimit(maxPerMinute = 60) {
  return (req, res, next) => {
    const ip =
      req.headers["x-forwarded-for"]?.toString().split(",")[0].trim() ||
      req.socket.remoteAddress ||
      "unknown";
    const now = Date.now();
    const windowMs = 60_000;
    const entry = rateBuckets.get(ip) || { count: 0, resetAt: now + windowMs };

    if (now > entry.resetAt) {
      entry.count = 0;
      entry.resetAt = now + windowMs;
    }

    entry.count += 1;
    rateBuckets.set(ip, entry);

    if (entry.count > maxPerMinute) {
      return res.status(429).json({
        ok: false,
        message: "Juda ko‘p so‘rov yuborildi. Birozdan keyin qayta urinib ko‘ring.",
      });
    }
    return next();
  };
}

const allowedOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean)
  : null;

app.use(
  cors({
    origin: allowedOrigins && allowedOrigins.length > 0 ? allowedOrigins : true,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(rateLimit(90));

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== "string") return false;
  const parts = storedHash.split(":");
  if (parts.length !== 2) {
    // Eski ochiq matnli yozuvlar bilan moslik uchun vaqtinchalik tekshiruv
    const a = Buffer.from(String(password));
    const b = Buffer.from(storedHash);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = crypto.scryptSync(String(password), salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function safeEqual(a = "", b = "") {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function readUsersStore() {
  try {
    if (!fs.existsSync(USERS_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(USERS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Read users error:", err.message);
    return [];
  }
}

function writeUsersStore(users) {
  try {
    const dir = path.dirname(USERS_FILE);
    fs.mkdirSync(dir, { recursive: true });
    const tempFile = `${USERS_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(users, null, 2), "utf8");
    fs.renameSync(tempFile, USERS_FILE);
  } catch (err) {
    console.error("Write users error:", err.message);
  }
}

function sanitizeUser(user) {
  const { passwordHash, password, ...safeUser } = user || {};
  return safeUser;
}

function extractInteractionText(data) {
  if (!data) return "";

  if (typeof data.output_text === "string" && data.output_text.trim()) {
    return data.output_text.trim();
  }

  if (Array.isArray(data.steps)) {
    const parts = [];
    for (const step of data.steps) {
      if (step?.type === "thought") continue;
      if (typeof step?.text === "string" && step.text.trim()) {
        parts.push(step.text.trim());
      }
      if (Array.isArray(step?.content)) {
        for (const c of step.content) {
          if (typeof c?.text === "string" && c.text.trim()) {
            parts.push(c.text.trim());
          }
        }
      }
    }
    if (parts.length > 0) return parts.join("\n").trim();
  }

  if (Array.isArray(data.outputs)) {
    const parts = [];
    for (const item of data.outputs) {
      if (typeof item?.text === "string" && item.text.trim()) {
        parts.push(item.text.trim());
      }
      if (Array.isArray(item?.content)) {
        for (const c of item.content) {
          if (typeof c?.text === "string" && c.text.trim()) {
            parts.push(c.text.trim());
          }
        }
      }
    }
    if (parts.length > 0) return parts.join("\n").trim();
  }

  return "";
}

function parseJsonObject(rawText = "") {
  if (!rawText || typeof rawText !== "string") return null;
  const cleaned = rawText.replace(/```json|```/gi, "").trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}

function getFallbackPrompt(phase, stepNumber) {
  if (phase === "topic") {
    return "Describe a memorable trip or learning experience in your life. Explain what happened, why it mattered to you, and what you learned from it.";
  }

  const questions = [
    "What do you usually do in your free time to relax and recharge?",
    "How has technology changed the way people study or communicate in your country?",
    "Do you prefer working or studying alone or in a team, and why?",
    "What kind of books, movies, or music do you enjoy most, and what do you like about them?",
    "If you could learn a new skill or visit any place this year, what would you choose and why?",
  ];

  const idx =
    Math.min(Math.max(Number(stepNumber) || 1, 1), questions.length) - 1;
  return questions[idx];
}

function buildFallbackSummary(steps = []) {
  const listText =
    Array.isArray(steps) && steps.length > 0
      ? steps
          .map(
            (s, idx) =>
              `- ${s.stepLabel || `${idx + 1}-bosqich`}: ${s.prompt || "Savol/Mavzu"}`
          )
          .join("\n")
      : "- 1–5-savollar va asosiy mavzu yakunlandi.";

  return (
    "Nutq mashg‘uloti yakunlandi. Tekshirilgan bosqichlar:\n" +
    listText +
    "\n\nAniq kamchiliklar va tuzatish talablari:\n" +
    "1. Zamonlar mosligi (Past Simple / Present Simple / Present Perfect) bo‘yicha gap tuzilishini tekshiring.\n" +
    "2. Artikllar (a/an/the) va predloglar (in/on/at/to/for) to‘g‘ri qo‘llanganiga e’tibor bering.\n" +
    "3. Qisqa javoblar o‘rniga sabab (because/so) va aniq misol bilan to‘liq gaplar ayting."
  );
}

async function callGeminiInteraction(input, extra = {}, retries = 1) {
  if (!API_KEY) {
    throw new Error("GEMINI_API_KEY backend muhitida sozlanmagan");
  }

  let lastErr = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(INTERACTIONS_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": API_KEY,
        },
        signal: AbortSignal.timeout(25_000),
        body: JSON.stringify({
          model: MODEL,
          input,
          store: true,
          ...extra,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const msg = data?.error?.message || `Gemini API error (${response.status})`;
        if (response.status >= 500 && attempt < retries) {
          lastErr = new Error(msg);
          continue;
        }
        throw new Error(msg);
      }

      const text = extractInteractionText(data);
      return { text, interactionId: data?.id || null, raw: data };
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 300));
      }
    }
  }

  throw lastErr || new Error("Gemini so‘rovida xatolik yuz berdi");
}

// Health check
app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    service: "speakbridge-backend",
    model: MODEL,
    hasGeminiKey: Boolean(API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// Ro'yxatdan o'tish
app.post("/api/auth/register", (req, res) => {
  const { name, fullName, grade, className, email, username, password } =
    req.body || {};
  const displayName = String(fullName || name || username || "").trim();
  const cleanUsername = String(username || "").trim();
  const cleanEmail = String(email || "").trim();
  const identifier = (cleanEmail || cleanUsername).toLowerCase();

  if (!displayName) {
    return res
      .status(400)
      .json({ ok: false, message: "Ism va familiya kiritilishi shart" });
  }

  if (!identifier) {
    return res
      .status(400)
      .json({ ok: false, message: "Login yoki email kiritilishi shart" });
  }

  if (typeof password !== "string" || password.trim().length < 4) {
    return res
      .status(400)
      .json({ ok: false, message: "Parol kamida 4 belgidan iborat bo‘lishi kerak" });
  }

  const users = readUsersStore();
  const exists = users.some(
    (u) =>
      (u.email && u.email.toLowerCase() === identifier) ||
      (u.username && u.username.toLowerCase() === identifier)
  );

  if (exists) {
    return res.status(409).json({
      ok: false,
      message: "Bu foydalanuvchi allaqachon ro'yxatdan o'tgan",
    });
  }

  const nowText = new Date().toLocaleString("uz-UZ", {
    timeZone: "Asia/Tashkent",
  });

  const newUser = {
    id: `user-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
    name: displayName,
    fullName: displayName,
    grade: String(grade || className || "").trim(),
    email: cleanEmail,
    username: cleanUsername || cleanEmail,
    passwordHash: hashPassword(password.trim()),
    loggedIn: true,
    lastSeen: nowText,
    lastLogin: nowText,
    createdAt: new Date().toISOString(),
  };

  users.unshift(newUser);
  writeUsersStore(users);

  return res.status(201).json({ ok: true, user: sanitizeUser(newUser) });
});

// Tizimga kirish
app.post("/api/auth/login", (req, res) => {
  const { email, username, name, fullName, password } = req.body || {};
  const lookup = String(email || username || fullName || name || "")
    .trim()
    .toLowerCase();

  if (!lookup || typeof password !== "string" || !password) {
    return res
      .status(400)
      .json({ ok: false, message: "Login va parol kiritilishi shart" });
  }

  const users = readUsersStore();
  const idx = users.findIndex(
    (u) =>
      (u.email && u.email.toLowerCase() === lookup) ||
      (u.username && u.username.toLowerCase() === lookup) ||
      (u.name && u.name.toLowerCase() === lookup)
  );

  if (idx === -1) {
    return res
      .status(404)
      .json({ ok: false, message: "Foydalanuvchi topilmadi" });
  }

  const stored = users[idx].passwordHash || users[idx].password;
  if (!verifyPassword(password, stored)) {
    return res.status(401).json({ ok: false, message: "Parol noto'g'ri" });
  }

  const nowText = new Date().toLocaleString("uz-UZ", {
    timeZone: "Asia/Tashkent",
  });

  users[idx] = {
    ...users[idx],
    loggedIn: true,
    lastSeen: nowText,
    lastLogin: nowText,
  };
  writeUsersStore(users);

  return res.json({ ok: true, user: sanitizeUser(users[idx]) });
});

// Foydalanuvchilar ro'yxati
app.get(["/api/users", "/api/students", "/api/auth/users"], (_req, res) => {
  const users = readUsersStore().map(sanitizeUser);
  return res.json({ ok: true, users });
});

// Admin kirishi
app.post("/api/admin/login", (req, res) => {
  const { login, username, password } = req.body || {};
  const enteredLogin = String(login ?? username ?? "");
  const adminLogin = process.env.ADMIN_LOGIN || "";
  const adminPassword = process.env.ADMIN_PASSWORD || "";

  if (!adminPassword) {
    return res
      .status(500)
      .json({ ok: false, message: "ADMIN_PASSWORD sozlanmagan" });
  }

  const loginOk = adminLogin ? safeEqual(enteredLogin, adminLogin) : true;
  const passwordOk =
    typeof password === "string" && safeEqual(password, adminPassword);

  if (loginOk && passwordOk) {
    return res.json({ ok: true, role: "admin" });
  }

  return res
    .status(401)
    .json({ ok: false, message: "Login yoki parol noto‘g‘ri" });
});

// Reading ochiq savolni AI tekshirish
app.post(
  "/api/reading/grade",
  asyncHandler(async (req, res) => {
    const {
      passage = "",
      question = "",
      answer = "",
      sampleAnswer = "",
      rubric = "",
    } = req.body || {};

    if (typeof answer !== "string" || !answer.trim()) {
      return res.status(400).json({ ok: false, message: "Javob matni bo‘sh" });
    }

    const instruction =
      `You are a direct, objective English reading examiner. Do NOT flatter.\n` +
      `Evaluate the student's open-text answer to a reading question based on the passage.\n` +
      (passage ? `Passage:\n"""\n${String(passage).slice(0, 8000)}\n"""\n\n` : "") +
      `Question: "${String(question).slice(0, 1000)}"\n` +
      (sampleAnswer
        ? `Reference / Sample Answer: "${String(sampleAnswer).slice(0, 2000)}"\n`
        : "") +
      (rubric
        ? `Grading Rubric / Keywords: "${String(rubric).slice(0, 1000)}"\n`
        : "") +
      `Student Answer: "${answer.trim().slice(0, 2000)}"\n\n` +
      `Return ONLY valid JSON:\n` +
      `{"score": 0, "maxScore": 1, "isCorrect": false, "feedback": "qisqa va aniq izoh o'zbek tilida"}`;

    const result = await callGeminiInteraction(instruction);
    const parsed = parseJsonObject(result.text);

    if (parsed) {
      return res.json({
        ok: true,
        score: Number(parsed.score ?? (parsed.isCorrect ? 1 : 0)),
        maxScore: Number(parsed.maxScore ?? 1),
        isCorrect: Boolean(parsed.isCorrect),
        feedback: parsed.feedback || "Javob AI tomonidan tekshirildi.",
      });
    }

    return res.json({
      ok: true,
      score: 0,
      maxScore: 1,
      isCorrect: false,
      feedback: result.text || "Javob AI tomonidan tekshirildi.",
    });
  })
);

// Speaking savol yoki mavzu
app.post(
  "/api/speaking/prompt",
  asyncHandler(async (req, res) => {
    const { phase = "question", stepNumber = 1, previousInteractionId } =
      req.body || {};

    try {
      const instruction =
        phase === "topic"
          ? "You are an English speaking examiner. Give ONE engaging speaking monologue topic in English (2-3 sentences max) where the student can share everything they know, give examples, and conclude. Output ONLY the topic in English."
          : `You are an English speaking examiner. Ask English speaking question ${stepNumber} of 5 for an IELTS/CEFR learner. Keep it natural, clear, and concise. Output ONLY the question in English.`;

      const result = await callGeminiInteraction(instruction, {
        ...(previousInteractionId
          ? { previous_interaction_id: previousInteractionId }
          : {}),
      });

      return res.json({
        ok: true,
        prompt: result.text || getFallbackPrompt(phase, stepNumber),
        interactionId: result.interactionId,
      });
    } catch (err) {
      console.error("Prompt error (fallback used):", err.message);
      return res.json({
        ok: true,
        prompt: getFallbackPrompt(phase, stepNumber),
        interactionId: previousInteractionId || null,
        fallback: true,
      });
    }
  })
);

// Speaking audio tahlili
app.post(
  "/api/speaking/turn",
  upload.single("audio"),
  asyncHandler(async (req, res) => {
    const {
      phase = "question",
      stepNumber = 1,
      prompt = "",
      previousInteractionId,
    } = req.body || {};

    if (!req.file || !req.file.buffer?.length) {
      return res
        .status(400)
        .json({ ok: false, message: "Audio fayl yuborilmadi yoki bo‘sh" });
    }

    try {
      const mimeType = req.file.mimetype || "audio/webm";
      const base64Audio = req.file.buffer.toString("base64");
      const stepName =
        phase === "topic" ? "Main Topic" : `Question ${stepNumber} of 5`;

      const result = await callGeminiInteraction(
        [
          {
            type: "text",
            text:
              `Evaluate the student's spoken audio answer for ${stepName} directly and concisely without flattery.\n` +
              `Prompt given to student: "${String(prompt).slice(0, 1000)}"\n` +
              `Point out any noticeable grammar, tense, or clarity issue directly in 1-2 short sentences.`,
          },
          {
            type: "audio",
            data: base64Audio,
            mime_type: mimeType,
          },
        ],
        {
          ...(previousInteractionId
            ? { previous_interaction_id: previousInteractionId }
            : {}),
        }
      );

      return res.json({
        ok: true,
        feedback:
          result.text ||
          "Audio qabul qilindi. Javobdagi zamon va grammatikani tekshiring.",
        interactionId: result.interactionId,
      });
    } catch (err) {
      console.error("Turn audio error (fallback used):", err.message);
      return res.json({
        ok: true,
        feedback:
          "Audio qabul qilindi. Javobda zamonlar va to‘liq gap tuzilishiga e’tibor bering.",
        interactionId: previousInteractionId || null,
        fallback: true,
      });
    }
  })
);

// Speaking yakuniy xulosa
app.post(
  "/api/speaking/summary",
  asyncHandler(async (req, res) => {
    const { steps = [], previousInteractionId } = req.body || {};

    try {
      const stepsList = Array.isArray(steps)
        ? steps
            .slice(0, 20)
            .map(
              (s, i) =>
                `${i + 1}. [${s?.stepLabel || s?.phase || "step"}] Prompt: ${String(
                  s?.prompt || ""
                ).slice(0, 400)}`
            )
            .join("\n")
        : "";

      const summaryPrompt =
        "You are a direct, no-fluff English speaking examiner. Do NOT praise or flatter the student.\n" +
        "The student has completed 5 English questions and 1 main monologue topic.\n" +
        (stepsList ? `Session steps:\n${stepsList}\n\n` : "") +
        "Provide a direct final evaluation in Uzbek (with English grammar corrections):\n" +
        "1. List specific grammar/accuracy mistakes (tense, article, preposition, subject-verb agreement, incomplete answers) per question/topic, show what needs fixing, and give the corrected English sentence.\n" +
        "2. Give a blunt, realistic speaking assessment and concrete fixes.";

      const result = await callGeminiInteraction(summaryPrompt, {
        ...(previousInteractionId
          ? { previous_interaction_id: previousInteractionId }
          : {}),
      });

      return res.json({
        ok: true,
        summary: result.text || buildFallbackSummary(steps),
        interactionId: result.interactionId,
      });
    } catch (err) {
      console.error("Summary error (fallback used):", err.message);
      return res.json({
        ok: true,
        summary: buildFallbackSummary(steps),
        interactionId: previousInteractionId || null,
        fallback: true,
      });
    }
  })
);

// Writing insho tahlili
app.post(
  "/api/ai/writing",
  asyncHandler(async (req, res) => {
    const { essay = "", prompt = "" } = req.body || {};

    if (typeof essay !== "string" || !essay.trim()) {
      return res.status(400).json({ ok: false, message: "Insho matni bo‘sh" });
    }

    const instruction =
      `You are a strict, direct IELTS/CEFR writing examiner. Do NOT flatter or soften mistakes.\n` +
      `Task prompt: "${String(prompt).slice(0, 1500)}"\n` +
      `Student essay:\n"""\n${essay.trim().slice(0, 12000)}\n"""\n\n` +
      `Return ONLY valid JSON with this structure:\n` +
      `{"bandOrLevel": "string", "feedback": "direct summary in Uzbek", "errors": ["specific mistake and correction in Uzbek"]}`;

    const result = await callGeminiInteraction(instruction);
    const parsed = parseJsonObject(result.text);

    if (parsed) {
      return res.json({
        ok: true,
        bandOrLevel: parsed.bandOrLevel || "B1 / Band 5.5",
        feedback: parsed.feedback || "Insho tahlil qilindi.",
        errors: Array.isArray(parsed.errors) ? parsed.errors : [],
      });
    }

    return res.json({
      ok: true,
      bandOrLevel: "B1 / Band 5.5",
      feedback: result.text || "Insho tahlil qilindi.",
      errors: [],
    });
  })
);

// Mock Exam umumiy xulosa
app.post(
  "/api/ai/mock-summary",
  asyncHandler(async (req, res) => {
    const { results = {} } = req.body || {};

    const instruction =
      `You are a strict, direct IELTS/CEFR examiner. Do NOT flatter the student.\n` +
      `Evaluate these Mock Exam results and list exact mistakes and weaknesses clearly.\n` +
      `Results JSON: ${JSON.stringify(results).slice(0, 6000)}\n\n` +
      `Return ONLY valid JSON with this structure:\n` +
      `{"overallLevel": "string", "feedback": "direct summary in Uzbek", "recommendations": ["specific mistake or fix in Uzbek"]}`;

    const result = await callGeminiInteraction(instruction);
    const parsed = parseJsonObject(result.text);

    if (parsed) {
      return res.json({
        ok: true,
        overallLevel: parsed.overallLevel || "CEFR B1",
        feedback: parsed.feedback || "Mock Exam xulosasi tayyorlandi.",
        recommendations: Array.isArray(parsed.recommendations)
          ? parsed.recommendations
          : [],
      });
    }

    return res.json({
      ok: true,
      overallLevel: "CEFR B1",
      feedback: result.text || "Mock Exam xulosasi tayyorlandi.",
      recommendations: [],
    });
  })
);

// Multer va umumiy xatolar handleri
app.use((err, _req, res, _next) => {
  if (err?.name === "MulterError") {
    return res
      .status(400)
      .json({ ok: false, message: `Fayl yuklash xatosi: ${err.message}` });
  }
  console.error("Unhandled server error:", err.message);
  return res.status(500).json({
    ok: false,
    message: err.message || "Ichki server xatosi yuz berdi",
  });
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});