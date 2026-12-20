# SpeakBridge AI

Ingliz tilini o‘rganish va baholash uchun mo‘ljallangan **Frontend** va **Backend** tizimidan iborat web ilova.

## Asosiy imkoniyatlar

- **Reading moduli (B2–C1):**
  - 10 ta matn/hikoya ro‘yxati va har birini alohida ochib ishlash imkoniyati.
  - Har bir matn uchun **10 ta test savoli (MCQ)** (avtomatik tekshiriladi) va **5 ta yozma savol** (AI endpoint orqali yoki lokal fallback tahlil bilan baholanadi).
  - Natijalarni o‘sish grafigiga yuborish.
- **Listening, Writing, Speaking va Mock Exam:**
  - Turli bo‘limlar bo‘yicha mashqlar va sinov imtihonlari.
- **O‘sish grafigi (`GrowthChart`):**
  - **Listening**, **Reading**, **Writing** va **Speaking** ko‘nikmalarini alohida ranglardagi egri chiziqlar orqali ko‘rsatish.
  - 7 kunlik sikl (`1-kun` → `7-kun`) bo‘yicha ball (`0%–100%`) dinamikasini kuzatish.

## Loyiha tuzilmasi

```text
AI/
├── backend/       # Server va AI baholash endpointlari
├── frontend/      # React + Vite interfeysi
│   └── src/
│       ├── components/
│       ├── context/
│       ├── data/
│       ├── pages/
│       └── utils/
└── Readme.md
```

## Ishga tushirish

### 1. Backend
```bash
cd backend
npm install
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

## Eslatma
- `.env` fayllarida maxfiy API kalitlar saqlanadi — ularni GitHub’ga yuklamang.
- `node_modules` va `dist` papkalari `.gitignore` orqali chetlab o‘tiladi.