import { useCallback, useEffect, useRef, useState } from "react";
import { recordSkillProgress } from "../utils/progressStorage";
import { evaluateSpeakingScore, scoreToLevel } from "../utils/levelScore";
import { useApp } from "../context/AppContext";

const TOTAL_QUESTIONS = 5;
const RAW_API =
  import.meta.env.VITE_API_URL ||
  "https://backend-seven-ashen-m7wqkw1hia.vercel.app";
const API_BASE = RAW_API.replace(/\/+$/, "").endsWith("/api")
  ? RAW_API.replace(/\/+$/, "")
  : `${RAW_API.replace(/\/+$/, "")}/api`;

export default function Speaking() {
  const { user } = useApp();

  const [phase, setPhase] = useState("question");
  const [qIndex, setQIndex] = useState(0);
  const [currentPrompt, setCurrentPrompt] = useState("");
  const [isLoadingPrompt, setIsLoadingPrompt] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recordings, setRecordings] = useState([]);
  const [aiNote, setAiNote] = useState("");
  const [finalSummary, setFinalSummary] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const recordingsRef = useRef([]);
  const interactionIdRef = useRef(null);
  const loadedOnceRef = useRef(false);
  const discardStopRef = useRef(false);

  recordingsRef.current = recordings;

  const stopMicStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const clearSessionAudio = useCallback(() => {
    recordingsRef.current.forEach((item) => {
      if (item.audioUrl) {
        URL.revokeObjectURL(item.audioUrl);
      }
    });
    setRecordings([]);
    interactionIdRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      discardStopRef.current = true;
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore cleanup stop errors
        }
      }
      stopMicStream();
      recordingsRef.current.forEach((item) => {
        if (item.audioUrl) {
          URL.revokeObjectURL(item.audioUrl);
        }
      });
    };
  }, [stopMicStream]);

  const fetchPromptFromBackend = useCallback(
    async (targetPhase, targetStepNumber) => {
      setIsLoadingPrompt(true);
      setErrorMsg("");
      try {
        const res = await fetch(`${API_BASE}/speaking/prompt`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phase: targetPhase,
            stepNumber: targetStepNumber,
            previousInteractionId: interactionIdRef.current,
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          throw new Error(data.message || `HTTP ${res.status}`);
        }

        if (data.interactionId) {
          interactionIdRef.current = data.interactionId;
        }

        const text = typeof data.prompt === "string" ? data.prompt.trim() : "";
        setCurrentPrompt(text);
        return text;
      } catch (err) {
        console.error("Prompt error:", err);
        setErrorMsg(`Savolni olishda xatolik: ${err.message}`);
        return "";
      } finally {
        setIsLoadingPrompt(false);
      }
    },
    []
  );

  useEffect(() => {
    if (loadedOnceRef.current) return;
    loadedOnceRef.current = true;
    fetchPromptFromBackend("question", 1);
  }, [fetchPromptFromBackend]);

  const requestFinalSummary = useCallback(async (allRecordings) => {
    const steps = allRecordings.map((item) => ({
      phase: item.phase,
      stepNumber: item.stepNumber,
      stepLabel: item.stepLabel,
      prompt: item.prompt,
      score: item.score,
    }));

    const res = await fetch(`${API_BASE}/speaking/summary`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        steps,
        previousInteractionId: interactionIdRef.current,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(data.message || `HTTP ${res.status}`);
    }

    if (data.interactionId) {
      interactionIdRef.current = data.interactionId;
    }

    return typeof data.summary === "string" ? data.summary.trim() : "";
  }, []);

  const handleAudioReady = useCallback(
    async (blob) => {
      if (discardStopRef.current) return;

      const activePhase = phase;
      const activeQIndex = qIndex;
      const activePrompt = currentPrompt;
      const stepNumber = activePhase === "question" ? activeQIndex + 1 : 1;
      const stepLabel =
        activePhase === "question" ? `${stepNumber}-savol` : "Asosiy mavzu";

      const approxSeconds = Math.max(1, Math.round(blob.size / 12000));

      setIsProcessing(true);
      setErrorMsg("");

      const audioUrl = URL.createObjectURL(blob);

      try {
        const formData = new FormData();
        formData.append("audio", blob, "answer.webm");
        formData.append("phase", activePhase);
        formData.append("stepNumber", String(stepNumber));
        formData.append("prompt", activePrompt || "");
        if (interactionIdRef.current) {
          formData.append("previousInteractionId", interactionIdRef.current);
        }

        const res = await fetch(`${API_BASE}/speaking/turn`, {
          method: "POST",
          body: formData,
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          throw new Error(data.message || `HTTP ${res.status}`);
        }

        if (discardStopRef.current) return;

        if (data.interactionId) {
          interactionIdRef.current = data.interactionId;
        }

        const feedbackText =
          typeof data.feedback === "string" ? data.feedback.trim() : "";
        setAiNote(feedbackText);

        const errorsCount = Array.isArray(data.grammarErrors)
          ? data.grammarErrors.length
          : 0;

        const transcriptSample =
          typeof data.transcript === "string" && data.transcript.trim()
            ? data.transcript.trim()
            : approxSeconds < 3
            ? "short"
            : Array.from({ length: Math.min(25, approxSeconds * 3) }, () => "word").join(
                " "
              );

        const turnScore = evaluateSpeakingScore({
          transcript: transcriptSample,
          errorsCount,
          aiScore: typeof data?.score === "number" ? data.score : undefined,
        });

        const stepInfo = {
          id: `${activePhase}-${stepNumber}-${Date.now()}`,
          phase: activePhase,
          stepNumber,
          stepLabel,
          prompt: activePrompt,
          score: turnScore,
        };

        const updatedRecordings = [
          ...recordingsRef.current,
          { ...stepInfo, audioUrl, blob },
        ];
        setRecordings(updatedRecordings);

        if (activePhase === "question") {
          if (activeQIndex < TOTAL_QUESTIONS - 1) {
            const nextIndex = activeQIndex + 1;
            setQIndex(nextIndex);
            await fetchPromptFromBackend("question", nextIndex + 1);
          } else {
            setPhase("topic");
            await fetchPromptFromBackend("topic", 1);
          }
        } else if (activePhase === "topic") {
          setPhase("summary");
          setCurrentPrompt("");
          const summaryText = await requestFinalSummary(updatedRecordings);
          if (discardStopRef.current) return;

          const avgSpeakingScore =
            updatedRecordings.length > 0
              ? Math.round(
                  updatedRecordings.reduce(
                    (sum, r) => sum + (Number(r.score) || 0),
                    0
                  ) / updatedRecordings.length
                )
              : 0;

          const computedLevel = scoreToLevel(avgSpeakingScore);
          setFinalSummary(
            summaryText ||
              `Yakuniy xulosa tayyorlandi. Natija: ${avgSpeakingScore}% (${computedLevel}).`
          );

          recordSkillProgress({
            user,
            section: "Speaking",
            level: computedLevel,
            score: avgSpeakingScore,
            note: `${updatedRecordings.length} ta ovozli javob tahlil qilindi`,
          });
        }
      } catch (err) {
        console.error("Turn error:", err);
        if (!discardStopRef.current) {
          setErrorMsg(`Audio yuborishda xatolik: ${err.message}`);
        }
      } finally {
        if (!discardStopRef.current) {
          setIsProcessing(false);
        }
      }
    },
    [
      currentPrompt,
      fetchPromptFromBackend,
      phase,
      qIndex,
      requestFinalSummary,
      user,
    ]
  );

  const startRecording = async () => {
    if (isRecording || isProcessing || isLoadingPrompt || phase === "summary") {
      return;
    }

    discardStopRef.current = false;
    setErrorMsg("");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType =
        typeof MediaRecorder !== "undefined" &&
        MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
          ? "audio/webm;codecs=opus"
          : typeof MediaRecorder !== "undefined" &&
            MediaRecorder.isTypeSupported("audio/webm")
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
        stopMicStream();
        if (discardStopRef.current) return;

        if (blob.size > 0) {
          handleAudioReady(blob);
        } else {
          setErrorMsg("Ovoz yozilmadi. Qayta urinib ko‘ring.");
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Mic error:", err);
      stopMicStream();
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

  const handleToggleRecord = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const handleCloseSession = async () => {
    discardStopRef.current = true;
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore stop errors on reset
      }
    }
    stopMicStream();
    clearSessionAudio();
    setPhase("question");
    setQIndex(0);
    setCurrentPrompt("");
    setIsRecording(false);
    setIsProcessing(false);
    setAiNote("");
    setFinalSummary("");
    setErrorMsg("");
    discardStopRef.current = false;
    await fetchPromptFromBackend("question", 1);
  };

  const questionAudios = recordings.filter((r) => r.phase === "question");
  const topicAudio = recordings.find((r) => r.phase === "topic");

  return (
    <div className="max-w-3xl w-full mx-auto p-3.5 sm:p-6 space-y-5 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold">
            Speaking — Ovozli suhbat
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            1 marta bosib yozishni boshlang, yana 1 marta bosib to‘xtating. «Yopish» bosilganda audiolar o‘chadi.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30">
            {phase === "question"
              ? `Savol ${qIndex + 1} / ${TOTAL_QUESTIONS}`
              : phase === "topic"
              ? "Mavzu (1 / 1)"
              : "AI Xulosasi"}
          </span>

          <button
            type="button"
            onClick={handleCloseSession}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-800 hover:bg-red-600 hover:text-white text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 transition"
          >
            Yopish
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/30 text-xs sm:text-sm space-y-2">
          <p>{errorMsg}</p>
          {phase !== "summary" && (
            <button
              type="button"
              onClick={() =>
                fetchPromptFromBackend(
                  phase,
                  phase === "question" ? qIndex + 1 : 1
                )
              }
              className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold"
            >
              Qayta urinish
            </button>
          )}
        </div>
      )}

      {phase !== "summary" && (
        <div
          className={`p-4 sm:p-6 rounded-2xl border space-y-4 transition ${
            phase === "topic"
              ? "bg-amber-500/5 border-amber-500/40"
              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
          }`}
        >
          <div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                phase === "topic"
                  ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                  : "bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30"
              }`}
            >
              {phase === "question"
                ? `AI Question (${qIndex + 1} / ${TOTAL_QUESTIONS})`
                : "AI Topic (Monologue)"}
            </span>
          </div>

          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
            {isLoadingPrompt
              ? "AI is preparing the prompt in English..."
              : currentPrompt || "Savol kutilmoqda..."}
          </h2>

          {aiNote && (
            <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-xs sm:text-sm text-slate-800 dark:text-slate-200">
              <span className="font-semibold text-blue-600 dark:text-blue-400">
                AI:{" "}
              </span>
              {aiNote}
            </div>
          )}

          <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              disabled={
                isProcessing ||
                isLoadingPrompt ||
                (!isRecording && !currentPrompt)
              }
              onClick={handleToggleRecord}
              className={`w-full sm:w-auto min-h-[44px] px-5 py-3 rounded-2xl text-sm font-semibold transition ${
                isRecording
                  ? "bg-red-600 hover:bg-red-700 text-white"
                  : "bg-blue-600 hover:bg-blue-700 text-white"
              } disabled:opacity-50`}
            >
              {isProcessing
                ? "AI tahlil qilmoqda..."
                : isRecording
                ? "To‘xtatish (yana 1 marta bosing)"
                : "Gapirishni boshlash (1 marta bosing)"}
            </button>

            <span className="text-xs text-slate-500 dark:text-slate-400">
              Yozilgan audiolar: {recordings.length} / {TOTAL_QUESTIONS + 1}
            </span>
          </div>
        </div>
      )}

      {phase !== "summary" && questionAudios.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Savollar audio javoblari ({questionAudios.length} / {TOTAL_QUESTIONS})
          </h3>
          <div className="space-y-3">
            {questionAudios.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                  {item.stepLabel}
                </p>
                {item.prompt && (
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    {item.prompt}
                  </p>
                )}
                <audio controls src={item.audioUrl} className="w-full h-9" />
              </div>
            ))}
          </div>
        </div>
      )}

      {phase !== "summary" && topicAudio && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/5 border border-amber-500/40 space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">
            Mavzu bo‘yicha nutq audio
          </p>
          {topicAudio.prompt && (
            <p className="text-xs text-slate-700 dark:text-slate-300">
              {topicAudio.prompt}
            </p>
          )}
          <audio controls src={topicAudio.audioUrl} className="w-full h-9" />
        </div>
      )}

      {phase === "summary" && (
        <div className="space-y-5">
          <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                AI Yakuniy Xulosasi va Grammatik Tahlil
              </h2>
              <button
                type="button"
                onClick={handleCloseSession}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition"
              >
                Yopish va audiolarini o‘chirish
              </button>
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line">
              {finalSummary || "Xulosa tayyorlanmoqda..."}
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Xulosadan keyin tekshirish — 5 ta savol javoblari
            </h3>
            <div className="space-y-3">
              {questionAudios.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                    {item.stepLabel}
                  </p>
                  {item.prompt && (
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      {item.prompt}
                    </p>
                  )}
                  <audio controls src={item.audioUrl} className="w-full h-9" />
                </div>
              ))}
            </div>
          </div>

          {topicAudio && (
            <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/5 border border-amber-500/40 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                Xulosadan keyin tekshirish — Mavzu audiosi
              </p>
              {topicAudio.prompt && (
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  {topicAudio.prompt}
                </p>
              )}
              <audio controls src={topicAudio.audioUrl} className="w-full h-9" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}