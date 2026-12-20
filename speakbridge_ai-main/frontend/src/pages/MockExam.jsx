import { useNavigate } from "react-router-dom";

export default function MockExam() {
  const navigate = useNavigate();

  const handleStart = () => {
    navigate("/moc-exam-test");
  };

  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5 shadow-sm">
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400">
          Mock Exam
        </span>

        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
          Mock Exam Imtihoni
        </h1>

        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          “Boshlash” tugmasini bossangiz, alohida test sahifasiga o‘tasiz va test
          darhol boshlanadi: 3 ta audiodan 1 tasi (10 ta test + 5 ta yozma savol)
          hamda 3 ta matndan 1 tasi (10 ta test + 5 ta yozma savol), Writing va
          Speaking bosqichlari ketma-ket o‘tkaziladi.
        </p>

        <button
          type="button"
          onClick={handleStart}
          className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition"
        >
          Boshlash →
        </button>
      </div>
    </div>
  );
}