import { useEffect, useRef, useState } from "react";

const QUESTIONS = [
  "1-savol: Ingliz tilini o‘rganish sizga kundalik hayotda qanday yordam beradi?",
  "2-savol: Bo‘sh vaqtingizni qanday o‘tkazishni yoqtirasiz va nima uchun?",
  "3-savol: Siz uchun eng foydali odat qaysi?",
  "4-savol: Yangi narsa o‘rganishda sizga nima ko‘proq yordam beradi?",
  "5-savol: Kelajakdagi rejalaringizdan biri haqida qisqacha ayting.",
];

const TOPIC_PROMPT =
  "Mavzu: Texnologiyalar va zamonaviy hayot. Bu mavzu haqida bilgan barcha fikrlaringiz, misollaringiz va xulosalaringizni gapiring.";

export default function SpeakingSession({ onSendTurnAudio, onRequestSummary }) {
  // "question" | "topic" | "summary"
  const [phase, setPhase] = useState("question");
  const [qIndex, setQIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recordings, setRecordings] = useState([]); // { stepType, stepIndex, prompt, audioUrl, blob }
  const [aiFeedback, setAiFeedback] = useState("");
  const [finalSummary, setFinalSummary] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const currentPrompt =
    phase === "question"
      ? QUESTIONS[qIndex]
      : phase === "topic"
      ? TOPIC_PROMPT
      : "Suhbat yakunlandi";

  const handleAudioComplete = async (blob) => {
    setIsProcessing(true);
    setErrorMsg("");

    const audioUrl = URL.createObjectURL(blob);
    const stepInfo = {
      phase,
      stepNumber: phase === "question" ? qIndex + 1 : 1,
      prompt: currentPrompt,
    };

    const nextRecordings = [
      ...recordings,
      { ...stepInfo, audioUrl, blob },
    ];
    setRecordings(nextRecordings);

    try {
      // Keyinchalik API token ulanganda shu funksiya haqiqiy AI javobini qaytaradi
      let replyText = "";
      if (typeof onSendTurnAudio === "function") {
        replyText = await onSendTurnAudio(blob, stepInfo, nextRecordings);
      } else {
        replyText = "Javobingiz audio ko‘rinishda qabul qilindi.";
      }
      setAiFeedback(replyText || "Audio javob qabul qilindi.");

      if (phase === "question") {
        if (qIndex < QUESTIONS.length - 1) {
          setQIndex((prev) => prev + 1);
        } else {
          // 5 ta savol tugadi -> 1 ta mavzu bosqichiga o'tish
          setPhase("topic");
        }
      } else if (phase === "topic") {
        // Mavzu ham tugadi -> AI yakuniy xulosasi
        setPhase("summary");
        if (typeof onRequestSummary === "function") {
          const summary = await onRequestSummary(nextRecordings);
          setFinalSummary(summary || "Yakuniy xulosa tayyor.");
        } else {
          setFinalSummary(
            "Siz 5 ta savolga va 1 ta mavzuga audio javob berdingiz. AI yakuniy xulosasi shu yerda chiqadi."
          );
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Audioni yuborishda xatolik yuz berdi.");
    } finally {
      setIsProcessing(false);
    }
  };

  const startRecording = async (e) => {
    e.preventDefault();
    if (isRecording || isProcessing || phase === "summary") return;

    setErrorMsg("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        stream.getTracks().forEach((t) => t.stop());
        if (blob.size > 0) {
          handleAudioComplete(blob);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error(err);
      setErrorMsg("Mikrofonga ruxsat berilmadi yoki qurilma topilmadi.");
    }
  };

  const stopRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
    setIsRecording(false);
  };

  const handleRestart = () => {
    setPhase("question");
    setQIndex(0);
    setIsRecording(false);
    setIsProcessing(false);
    setRecordings([]);
    setAiFeedback("");
    setFinalSummary("");
    setErrorMsg("");
  };

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Speaking — Ovozli suhbat</h1>
          <p className="text-sm text-slate-500 mt-1">
            Tugmani bosib turib gapiring, qo‘yib yuborganda audio AI ga yuboriladi.
          </p>
        </div>

        <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
          {phase === "question"
            ? `Savol ${qIndex + 1} / ${QUESTIONS.length}`
            : phase === "topic"
            ? "Mavzu bosqichi (1 / 1)"
            : "AI Xulosasi"}
        </span>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 text-red-700 border border-red-200 text-sm">
          {errorMsg}
        </div>
      )}

      {phase !== "summary" ? (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
              {phase === "question" ? "AI Savoli" : "Asosiy Mavzu"}
            </p>
            <h2 className="text-lg font-bold">{currentPrompt}</h2>
          </div>

          {aiFeedback && (
            <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm">
              <span className="font-semibold">AI: </span>
              {aiFeedback}
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <button
              type="button"
              disabled={isProcessing}
              onPointerDown={startRecording}
              onPointerUp={stopRecording}
              onPointerLeave={() => {
                if (isRecording) stopRecording();
              }}
              onPointerCancel={stopRecording}
              className={`px-6 py-3 rounded-2xl text-sm font-semibold transition select-none touch-none ${
                isRecording
                  ? "bg-red-600 text-white scale-105"
                  : "bg-blue-600 hover:bg-blue-700 text-white"
              } disabled:opacity-50`}
            >
              {isProcessing
                ? "AI tahlil qilmoqda..."
                : isRecording
                ? "Yozilmoqda... qo‘yib yuboring"
                : "Bosib turib gapiring"}
            </button>

            <span className="text-xs text-slate-500">
              Yozilgan audiolar: {recordings.length} ta
            </span>
          </div>
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-xl font-bold">AI Yakuniy Xulosasi</h2>
          <p className="text-sm leading-relaxed whitespace-pre-line">
            {finalSummary}
          </p>

          <button
            type="button"
            onClick={handleRestart}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
          >
            Qayta boshlash
          </button>
        </div>
      )}

      {recordings.length > 0 && (
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h3 className="text-sm font-bold">Yozib olingan audiolar</h3>
          <div className="space-y-2.5">
            {recordings.map((item, i) => (
              <div
                key={i}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              >
                <span className="text-xs font-medium">
                  {i + 1}. {item.prompt}
                </span>
                <audio controls src={item.audioUrl} className="h-8 max-w-full" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}