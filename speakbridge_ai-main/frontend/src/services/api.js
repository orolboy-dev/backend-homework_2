const RAW_BASE =
  import.meta.env.VITE_API_URL ||
  "https://backend-seven-ashen-m7wqkw1hia.vercel.app";

const API_BASE = RAW_BASE.replace(/\/+$/, "").endsWith("/api")
  ? RAW_BASE.replace(/\/+$/, "")
  : `${RAW_BASE.replace(/\/+$/, "")}/api`;

function getAuthHeaders() {
  const token = localStorage.getItem("sb_token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || "So‘rovda xatolik yuz berdi");
  }
  return data;
}

export const api = {
  register(payload) {
    return request("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  login(payload) {
    return request("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getAdminDashboard() {
    return request("/admin/dashboard", {
      method: "GET",
    });
  },

  checkWriting(essay, prompt) {
    return request("/ai/writing", {
      method: "POST",
      body: JSON.stringify({ essay, prompt }),
    });
  },

  checkSpeaking(transcript, prompt) {
    return request("/ai/speaking", {
      method: "POST",
      body: JSON.stringify({ transcript, prompt }),
    });
  },

  getMockSummary(results) {
    return request("/ai/mock-summary", {
      method: "POST",
      body: JSON.stringify({ results }),
    });
  },

  async generatePrompt({ section = "writing", topic = "" } = {}) {
    try {
      return await request("/ai/prompt", {
        method: "POST",
        body: JSON.stringify({ section, topic }),
      });
    } catch {
      return { ok: false, prompt: "" };
    }
  },
};