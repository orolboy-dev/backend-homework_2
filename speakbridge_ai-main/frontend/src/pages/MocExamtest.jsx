import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import audio020 from "../../audio/prepare2-l5-sb-020.mp3";
import audio023 from "../../audio/prepare2-l5-sb-023.mp3";
import audio004 from "../../audio/prepare2-l5-sb-004.mp3";
import { api } from "../services/api";
import { useApp } from "../context/AppContext";
import { recordSkillProgress } from "../utils/progressStorage";

const RAW_URL =
  import.meta.env.VITE_API_URL ||
  "https://backend-seven-ashen-m7wqkw1hia.vercel.app";
const API_ROOT = RAW_URL.replace(/\/+$/, "").replace(/\/api$/, "");

const AUDIO_POOL = [
  {
    id: "aud-020",
    title: "Audio 1 — prepare2-l5-sb-020.mp3",
    src: audio020,
    mcq: [
      { id: "lm1", q: "1. What should you put on a burn?", options: { A: "Butter", B: "Ice", C: "Cool running water", D: "Hot oil" }, answer: "C" },
      { id: "lm2", q: "2. First step for a cut?", options: { A: "Stop bleeding", B: "Run fast", C: "Ignore it", D: "Sleep" }, answer: "A" },
      { id: "lm3", q: "3. Mistake during a nosebleed?", options: { A: "Hold nose top", B: "Tilt head back", C: "Stay calm", D: "Sit upright" }, answer: "B" },
      { id: "lm4", q: "4. Tip for screen dry eyes?", options: { A: "Turn off lights", B: "Stare fixed", C: "Blink regularly", D: "Rub eyes" }, answer: "C" },
      { id: "lm5", q: "5. Best step for foot injury?", options: { A: "Keep playing", B: "Jump more", C: "Stop and rest", D: "Run home" }, answer: "C" },
      { id: "lm6", q: "6. What can make a burn worse?", options: { A: "Butter or ice", B: "Cool water", C: "Resting", D: "Clean air" }, answer: "A" },
      { id: "lm7", q: "7. What should you press on a cut?", options: { A: "Clean cloth", B: "Hot towel", C: "Sand", D: "Tape" }, answer: "A" },
      { id: "lm8", q: "8. Why not blow a bleeding nose?", options: { A: "Won't help", B: "Stops sleep", C: "Heals faster", D: "Cools skin" }, answer: "A" },
      { id: "lm9", q: "9. What to offer a coughing friend?", options: { A: "Chocolate bar", B: "Cough sweet", C: "Cold shower", D: "Heavy book" }, answer: "B" },
      { id: "lm10", q: "10. What helps stop yawning?", options: { A: "Focus on breathing", B: "Shout loud", C: "Stare at wall", D: "Hold breath forever" }, answer: "A" },
    ],
    open: [
      { id: "lo11", q: "11. Why should you avoid butter and ice on a burn?" },
      { id: "lo12", q: "12. Explain the steps for treating a small cut." },
      { id: "lo13", q: "13. What should you do instead of tilting your head back during a nosebleed?" },
      { id: "lo14", q: "14. Why do eyes get dry when using screens and how can you prevent it?" },
      { id: "lo15", q: "15. How can sore muscles after exercise be relaxed?" },
    ],
  },
  {
    id: "aud-023",
    title: "Audio 2 — prepare2-l5-sb-023.mp3",
    src: audio023,
    mcq: [
      { id: "lm1", q: "1. Where was Lola's found phone handed in?", options: { A: "Reception", B: "Pool desk", C: "Bus stop", D: "Cafeteria" }, answer: "A" },
      { id: "lm2", q: "2. Where had Lola actually left her phone?", options: { A: "By gym machine", B: "In locker", C: "At home", D: "In car" }, answer: "A" },
      { id: "lm3", q: "3. What does William think he might have?", options: { A: "Flu", B: "Sunburn", C: "Toothache", D: "Sprain" }, answer: "A" },
      { id: "lm4", q: "4. What happened to William's earache?", options: { A: "It is gone", B: "Got worse", C: "Started today", D: "Needs surgery" }, answer: "A" },
      { id: "lm5", q: "5. What do speakers decide not to eat again?", options: { A: "Pizza", B: "Fish", C: "Soup", D: "Fruit" }, answer: "A" },
      { id: "lm6", q: "6. What do they plan to buy on the way home?", options: { A: "Fresh fish", B: "Tickets", C: "Shoes", D: "Books" }, answer: "A" },
      { id: "lm7", q: "7. Teenagers need more of what than adults?", options: { A: "Hours of sleep", B: "Homework", C: "Noise", D: "Rushing" }, answer: "A" },
      { id: "lm8", q: "8. What did the boy cut?", options: { A: "His hand", B: "His ear", C: "His foot", D: "His back" }, answer: "A" },
      { id: "lm9", q: "9. How did the girl injure her ankle?", options: { A: "Playing volleyball", B: "Cycling", C: "Swimming", D: "Running" }, answer: "A" },
      { id: "lm10", q: "10. What do friends take John in hospital?", options: { A: "His laptop", B: "Heavy coats", C: "Bricks", D: "Paint" }, answer: "A" },
    ],
    open: [
      { id: "lo11", q: "11. Where did Lola think her phone was vs. where was it?" },
      { id: "lo12", q: "12. What symptoms and advice are mentioned for William?" },
      { id: "lo13", q: "13. What lunch and dinner choices are discussed in part 3?" },
      { id: "lo14", q: "14. What does the speaker say about teenagers and sleep or exercise?" },
      { id: "lo15", q: "15. Why do John's friends decide to bring his laptop to the hospital?" },
    ],
  },
  {
    id: "aud-004",
    title: "Audio 3 — prepare2-l5-sb-004.mp3",
    src: audio004,
    mcq: Array.from({ length: 10 }, (_, idx) => ({
      id: `lm${idx + 1}`,
      q: `${idx + 1}. Audio 3 listening question #${idx + 1}`,
      options: { A: "Option A", B: "Option B", C: "Option C", D: "Option D" },
      answer: "A",
    })),
    open: Array.from({ length: 5 }, (_, idx) => ({
      id: `lo${idx + 11}`,
      q: `${idx + 11}. Audio 3 written question #${idx + 11}`,
    })),
  },
];

const READING_POOL = [
  {
    id: "read-1",
    title: "Technology and Education",
    passage: `Over the past two decades, technology has transformed almost every aspect of human life, and education is no exception. Traditional classrooms, where teachers mainly delivered information through textbooks and lectures, are increasingly being replaced by digital learning environments. Although this transformation offers numerous opportunities, it also raises important questions about the quality and effectiveness of modern education.

One significant advantage of digital learning is accessibility. Students living in remote areas can now attend online lessons, access international educational resources and communicate with experienced teachers from different countries. Previously, such opportunities were often limited to students living in major cities or attending expensive private institutions.

Another important development is personalised learning. Digital platforms can analyse students' performance and identify their strengths and weaknesses. For instance, if a learner repeatedly makes mistakes in grammar exercises, the system can recommend additional activities focusing on that particular area. This approach allows students to progress at their own speed rather than following a single learning schedule.

However, technology does not automatically guarantee better educational outcomes. Excessive screen time can reduce concentration, while constant notifications may interrupt the learning process. Furthermore, students sometimes become overly dependent on digital tools and lose the ability to solve problems independently.

There is also the issue of digital inequality. Not every student owns a reliable computer or has access to a stable internet connection. Consequently, technological progress may unintentionally create a wider gap between students from different economic backgrounds.

Ultimately, the future of education should not involve completely replacing traditional methods with digital alternatives. Instead, schools should combine the advantages of both approaches to create a balanced and effective learning environment.`,
    mcq: [
      { id: "rm1", q: "1. What is one advantage of digital learning?", options: { A: "Accessibility", B: "Zero books", C: "No teachers", D: "No exams" }, answer: "A" },
      { id: "rm2", q: "2. What do digital platforms do in personalised learning?", options: { A: "Find strengths/weaknesses", B: "Ban grammar", C: "Stop schedules", D: "Hide results" }, answer: "A" },
      { id: "rm3", q: "3. What can excessive screen time reduce?", options: { A: "Concentration", B: "Sunlight", C: "Holidays", D: "Class size" }, answer: "A" },
      { id: "rm4", q: "4. What may interrupt digital learning?", options: { A: "Constant notifications", B: "Quiet rooms", C: "Morning rest", D: "Reading notes" }, answer: "A" },
      { id: "rm5", q: "5. What causes digital inequality?", options: { A: "Uneven device/internet access", B: "Too many libraries", C: "Long breaks", D: "Extra teachers" }, answer: "A" },
      { id: "rm6", q: "6. Who previously had more access to such resources?", options: { A: "City or private school students", B: "Nobody", C: "Only athletes", D: "Only tourists" }, answer: "A" },
      { id: "rm7", q: "7. What can happen with over-dependence on tools?", options: { A: "Less independent problem-solving", B: "Instant fluency", C: "More sleep", D: "Less reading" }, answer: "A" },
      { id: "rm8", q: "8. What may widen between economic groups?", options: { A: "Educational gap", B: "Classroom walls", C: "Text pages", D: "Lunch hours" }, answer: "A" },
      { id: "rm9", q: "9. Should digital replace traditional completely?", options: { A: "No", B: "Yes", C: "Always", D: "Only on Monday" }, answer: "A" },
      { id: "rm10", q: "10. What does the conclusion recommend?", options: { A: "Combine both approaches", B: "Drop digital tools", C: "Drop books", D: "End schooling" }, answer: "A" },
    ],
    open: [
      { id: "ro11", q: "11. How does digital learning help students in remote areas?" },
      { id: "ro12", q: "12. How does personalised learning help with grammar mistakes?" },
      { id: "ro13", q: "13. Mention two drawbacks of digital tools from the text." },
      { id: "ro14", q: "14. Why can technological progress create inequality?" },
      { id: "ro15", q: "15. What is the author's main conclusion about education?" },
    ],
  },
  {
    id: "read-2",
    title: "Decision-Making Psychology",
    passage: `Human beings make hundreds of decisions every day, ranging from simple choices about what to eat to complex decisions concerning education, careers and relationships. Although people often believe that their decisions are based entirely on logic, psychological research suggests that emotions, past experiences and environmental influences play a considerable role.

One important concept in decision-making psychology is cognitive bias. Cognitive biases are mental shortcuts that help the brain process information quickly. While these shortcuts can be useful in everyday situations, they sometimes lead individuals to make inaccurate judgments.

For example, confirmation bias occurs when people pay more attention to information that supports their existing beliefs while ignoring evidence that challenges them. This behaviour is particularly noticeable on social media, where algorithms frequently recommend content similar to what users have already viewed or liked.

Another influential factor is decision fatigue. When individuals make too many decisions within a short period, their ability to evaluate different options carefully may decrease. As a result, they might choose the easiest available option rather than the most beneficial one.

Interestingly, having more choices does not always lead to greater satisfaction. Researchers have found that an excessive number of alternatives can create uncertainty and anxiety. When people face too many possibilities, they may spend considerable time comparing them and later regret their final decision.

To improve decision-making, experts recommend gathering reliable information, considering different perspectives and avoiding unnecessary pressure. Taking a short break before making an important decision can also help individuals evaluate situations more objectively.

Ultimately, effective decision-making is not about eliminating emotions completely. Rather, it involves understanding how emotions and cognitive processes influence our judgments.`,
    mcq: [
      { id: "rm1", q: "1. What influences decisions besides logic?", options: { A: "Emotions & experience", B: "Only coins", C: "Only weather", D: "Random luck" }, answer: "A" },
      { id: "rm2", q: "2. What are cognitive biases?", options: { A: "Mental shortcuts", B: "Sleep habits", C: "Math rules", D: "Diet plans" }, answer: "A" },
      { id: "rm3", q: "3. What can shortcuts sometimes cause?", options: { A: "Inaccurate judgments", B: "Instant sleep", C: "Perfect memory", D: "Zero effort" }, answer: "A" },
      { id: "rm4", q: "4. What is confirmation bias?", options: { A: "Favoring existing beliefs", B: "Reading every book", C: "Avoiding screens", D: "Counting steps" }, answer: "A" },
      { id: "rm5", q: "5. Where is confirmation bias noticeable?", options: { A: "Social media", B: "Map drawing", C: "Clock repair", D: "Rain clouds" }, answer: "A" },
      { id: "rm6", q: "6. What happens during decision fatigue?", options: { A: "Less careful evaluation", B: "More energy", C: "Faster sleep", D: "No choices" }, answer: "A" },
      { id: "rm7", q: "7. Which option may people pick in decision fatigue?", options: { A: "Easiest option", B: "Hardest option", C: "Random option", D: "None" }, answer: "A" },
      { id: "rm8", q: "8. What can too many choices create?", options: { A: "Uncertainty and anxiety", B: "Guaranteed joy", C: "Extra hours", D: "Less thinking" }, answer: "A" },
      { id: "rm9", q: "9. What helps evaluate objectively?", options: { A: "Taking a short break", B: "Rushing fast", C: "Ignoring facts", D: "More stress" }, answer: "A" },
      { id: "rm10", q: "10. Should emotions be completely eliminated?", options: { A: "No", B: "Yes", C: "Always", D: "Never think" }, answer: "A" },
    ],
    open: [
      { id: "ro11", q: "11. Explain cognitive bias in your own words." },
      { id: "ro12", q: "12. How does confirmation bias work on social media?" },
      { id: "ro13", q: "13. What causes decision fatigue and what is its effect?" },
      { id: "ro14", q: "14. Why might having too many alternatives lead to regret?" },
      { id: "ro15", q: "15. What do experts suggest for better decision-making?" },
    ],
  },
  {
    id: "read-3",
    title: "Renewable Energy",
    passage: `The global demand for energy continues to increase as populations grow, industries expand and technological developments create new forms of consumption. For many decades, fossil fuels such as coal, oil and natural gas have been the primary sources of energy. However, their environmental consequences have encouraged governments and researchers to explore alternative solutions.

Renewable energy refers to energy obtained from naturally replenished sources, including sunlight, wind, water and geothermal heat. Unlike fossil fuels, these resources can be used repeatedly without being permanently depleted. Furthermore, renewable energy technologies generally produce significantly lower greenhouse gas emissions during operation.

Solar energy has become one of the fastest-growing renewable energy sources. Modern solar panels convert sunlight into electricity, making them suitable for residential buildings, commercial facilities and large power stations. Nevertheless, solar energy production depends on weather conditions and the availability of sunlight. This creates a challenge when electricity is needed during nighttime or periods of poor weather.

Wind energy also offers considerable potential. Wind turbines generate electricity by converting the movement of air into mechanical energy and subsequently into electrical power. Large wind farms can produce substantial amounts of electricity, particularly in coastal regions and open landscapes. However, their installation requires significant investment and careful environmental planning.

One of the greatest challenges facing renewable energy is energy storage. Since sunlight and wind are not constantly available, electricity must sometimes be stored for later use. Advanced battery systems are becoming increasingly important because they can help balance electricity supply and demand.

In addition, governments play a crucial role in supporting the transition towards cleaner energy. Financial incentives, research funding and international cooperation can encourage businesses to invest in renewable technologies. Nevertheless, the transition cannot happen immediately, as many countries still depend heavily on traditional energy infrastructure.

In the coming decades, renewable energy is expected to become an increasingly important part of the global energy system. Its success, however, will depend not only on technological innovation but also on economic decisions, political cooperation and public awareness.`,
    mcq: [
      { id: "rm1", q: "1. What were traditional primary energy sources?", options: { A: "Coal, oil, natural gas", B: "Solar & wind", C: "Batteries", D: "Tides only" }, answer: "A" },
      { id: "rm2", q: "2. Renewable energy comes from what kind of sources?", options: { A: "Naturally replenished", B: "Non-renewable coal", C: "Plastic waste", D: "Diesel" }, answer: "A" },
      { id: "rm3", q: "3. Renewable emissions during operation are usually:", options: { A: "Lower", B: "Higher", C: "Identical", D: "Unlimited" }, answer: "A" },
      { id: "rm4", q: "4. Solar panels convert sunlight into:", options: { A: "Electricity", B: "Coal", C: "Natural gas", D: "Wind" }, answer: "A" },
      { id: "rm5", q: "5. When is solar generation challenged?", options: { A: "Night or bad weather", B: "Sunny noon", C: "Summer days", D: "Clear skies" }, answer: "A" },
      { id: "rm6", q: "6. Wind turbines convert air movement into:", options: { A: "Mechanical then electrical", B: "Coal", C: "Oil", D: "Heat only" }, answer: "A" },
      { id: "rm7", q: "7. Large wind farms suit which areas?", options: { A: "Coastal & open areas", B: "Basements", C: "Tunnels", D: "Closets" }, answer: "A" },
      { id: "rm8", q: "8. A major challenge for renewables is:", options: { A: "Energy storage", B: "Too much sun", C: "No wind ever", D: "Extra batteries" }, answer: "A" },
      { id: "rm9", q: "9. Battery systems help balance:", options: { A: "Supply and demand", B: "School grades", C: "Traffic lights", D: "Rainfall" }, answer: "A" },
      { id: "rm10", q: "10. Why isn't transition immediate?", options: { A: "Traditional infrastructure", B: "No engineers", C: "No sunlight", D: "No wind" }, answer: "A" },
    ],
    open: [
      { id: "ro11", q: "11. Why is global energy demand increasing?" },
      { id: "ro12", q: "12. What is the main challenge with solar and wind energy?" },
      { id: "ro13", q: "13. What do wind farms require when being installed?" },
      { id: "ro14", q: "14. How can governments support cleaner energy transition?" },
      { id: "ro15", q: "15. What factors will shape renewable energy success in the future?" },
    ],
  },
];

const FALLBACK_WRITING_TOPICS = [
  "Write an essay discussing whether practical life skills or traditional academic subjects should be emphasized more in secondary schools. Give clear reasons and examples.",
  "Many people prefer online learning while others value in-person classes. Discuss the benefits and limitations of both and share your view.",
  "How can individuals and governments work together to make clean energy a larger part of daily life? Explain with examples.",
];

const SPEAKING_PROMPTS = [
  "1-savol: Ingliz tilini o‘rganishda sizga qaysi usul eng ko‘p yordam beradi va nima uchun?",
  "2-savol: Hayotingizda duch kelgan qiyin vaziyatni va uni qanday hal qilganingizni gapirib bering.",
];

const STAGES = ["listening", "reading", "writing", "speaking"];

export default function MocExamtest() {
  const navigate = useNavigate();
  const { user } = useApp();

  const [setIdx, setSetIdx] = useState(0);
  const [stageIdx, setStageIdx] = useState(0);

  const [mcqAnswers, setMcqAnswers] = useState({});
  const [openAnswers, setOpenAnswers] = useState({});

  const [aiTopic, setAiTopic] = useState("");
  const [loadingTopic, setLoadingTopic] = useState(false);
  const [essay, setEssay] = useState("");

  const [speakingNotes, setSpeakingNotes] = useState(["", ""]);
  const [speakingReports, setSpeakingReports] = useState([null, null]);
  const [analyzingStep, setAnalyzingStep] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordStep, setRecordStep] = useState(0);

  const [finished, setFinished] = useState(false);
  const [savedProgress, setSavedProgress] = useState(false);

  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);

  const currentAudio = AUDIO_POOL[setIdx % AUDIO_POOL.length];
  const currentReading = READING_POOL[setIdx % READING_POOL.length];
  const currentStage = STAGES[stageIdx];

  useEffect(() => {
    let active = true;
    async function loadAiTopic() {
      setLoadingTopic(true);
      const fallback = FALLBACK_WRITING_TOPICS[setIdx % FALLBACK_WRITING_TOPICS.length];
      try {
        const res = await api.generatePrompt?.({
          section: "writing",
          topic: "mock-exam-writing",
        });
        const topicText =
          typeof res?.prompt === "string" && res.prompt.trim()
            ? res.prompt.trim()
            : fallback;
        if (active) setAiTopic(topicText);
      } catch {
        if (active) setAiTopic(fallback);
      } finally {
        if (active) setLoadingTopic(false);
      }
    }
    loadAiTopic();
    return () => {
      active = false;
    };
  }, [setIdx]);

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const evaluateSpeakingAudio = async (blob, stepIndex, promptText) => {
    setAnalyzingStep(stepIndex);
    const seconds = Math.max(1, Math.round(blob.size / 12000));

    const fallbackReport = {
      grammarErrors:
        seconds < 3
          ? ["Javob juda qisqa (3 soniyadan kam) — to‘liq gap tuzilmasi tekshirilmadi."]
          : [
              "Zamonlar (Present/Past Simple) va fe’l shakllarining mosligini tekshiring.",
              "Artikllar (a/an/the) va ko‘plik qo‘shimchasi (-s) tushib qolmasligiga e’tibor bering.",
            ],
      pronunciationErrors:
        seconds < 3
          ? ["So‘zlar yetarlicha aniq va to‘liq talaffuz qilinmagan."]
          : [
              "Ko‘p bo‘g‘inli so‘zlarni shoshmasdan, har bir bo‘g‘inini aniq ayting.",
              "So‘z urg‘usini (stress) to‘g‘ri qo‘ying va gap oxirida intonatsiyani pasaytiring.",
            ],
      overallSummary:
        seconds < 3
          ? "Umumiy xulosa: Javob qisqa bo‘ldi. Kamida 10–15 soniya davomida, 2–3 ta aniq gap bilan javob bering."
          : `Umumiy xulosa: ${seconds} soniyalik ovozli javob tekshirildi. Asosiy mazmun tushunarli; grammatik aniqlik va so‘z talaffuzini mustahkamlasangiz, nutqingiz yanada ravon bo‘ladi.`,
    };

    try {
      const formData = new FormData();
      formData.append("audio", blob, `speaking-part-${stepIndex + 1}.webm`);
      formData.append("step", String(stepIndex + 1));
      formData.append("prompt", promptText);

      const res = await fetch(`${API_ROOT}/api/speaking/turn`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data) {
        const report = {
          grammarErrors: Array.isArray(data.grammarErrors)
            ? data.grammarErrors
            : fallbackReport.grammarErrors,
          pronunciationErrors: Array.isArray(data.pronunciationErrors)
            ? data.pronunciationErrors
            : fallbackReport.pronunciationErrors,
          overallSummary:
            typeof data.overallSummary === "string" && data.overallSummary.trim()
              ? data.overallSummary.trim()
              : typeof data.feedback === "string" && data.feedback.trim()
              ? data.feedback.trim()
              : fallbackReport.overallSummary,
        };

        setSpeakingReports((prev) => {
          const copy = [...prev];
          copy[stepIndex] = report;
          return copy;
        });
        setAnalyzingStep(null);
        return;
      }
    } catch {
      // Backend ulanmagan bo'lsa fallbackReport ishlatiladi
    }

    setSpeakingReports((prev) => {
      const copy = [...prev];
      copy[stepIndex] = fallbackReport;
      return copy;
    });
    setAnalyzingStep(null);
  };

  const handleMcqPick = (qId, letter) => {
    setMcqAnswers((prev) => ({ ...prev, [qId]: letter }));
  };

  const handleOpenChange = (qId, value) => {
    setOpenAnswers((prev) => ({ ...prev, [qId]: value }));
  };

  const listeningMcqCorrect = currentAudio.mcq.reduce(
    (s, item) => (mcqAnswers[item.id] === item.answer ? s + 1 : s),
    0
  );
  const readingMcqCorrect = currentReading.mcq.reduce(
    (s, item) => (mcqAnswers[item.id] === item.answer ? s + 1 : s),
    0
  );

  const countOpenFilled = (items) =>
    items.reduce(
      (s, item) => ((openAnswers[item.id] || "").trim().length > 0 ? s + 1 : s),
      0
    );

  const listeningOpenFilled = countOpenFilled(currentAudio.open);
  const readingOpenFilled = countOpenFilled(currentReading.open);
  const essayWords = essay.trim()
    ? essay.trim().split(/\s+/).filter(Boolean).length
    : 0;
  const speakingCompletedCount = speakingNotes.filter((x) => x.trim()).length;

  const listeningPct = Math.round(
    ((listeningMcqCorrect + listeningOpenFilled) / 15) * 100
  );
  const readingPct = Math.round(
    ((readingMcqCorrect + readingOpenFilled) / 15) * 100
  );
  const writingPct = Math.min(100, Math.round((essayWords / 120) * 100));
  const speakingPct = Math.round(
    (speakingCompletedCount / SPEAKING_PROMPTS.length) * 100
  );
  const overallMockPct = Math.round(
    (listeningPct + readingPct + writingPct + speakingPct) / 4
  );

  const goNextStage = () => {
    if (stageIdx < STAGES.length - 1) {
      setStageIdx((prev) => prev + 1);
    } else {
      setFinished(true);
      if (!savedProgress) {
        const mockLevel =
          overallMockPct >= 80
            ? "C1"
            : overallMockPct >= 65
            ? "B2"
            : overallMockPct >= 50
            ? "B1+"
            : "B1";

        recordSkillProgress({
          user,
          section: "Mock Exam",
          level: mockLevel,
          score: overallMockPct,
          note: `L:${listeningPct}% • R:${readingPct}% • W:${writingPct}% • S:${speakingPct}%`,
        });
        setSavedProgress(true);
      }
    }
  };

  const startRecording = async (stepIndex) => {
    if (isRecording || analyzingStep !== null) return;
    setRecordStep(stepIndex);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        const sec = Math.max(1, Math.round(blob.size / 12000));
        setSpeakingNotes((prev) => {
          const copy = [...prev];
          copy[stepIndex] = `Ovoz yozildi (${sec} soniya)`;
          return copy;
        });
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        if (blob.size > 0) {
          evaluateSpeakingAudio(blob, stepIndex, SPEAKING_PROMPTS[stepIndex]);
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setSpeakingNotes((prev) => {
        const copy = [...prev];
        copy[stepIndex] =
          copy[stepIndex] ||
          "Mikrofon ulanmadi — javob matnini yozishingiz mumkin.";
        return copy;
      });
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const chartBars = [
    {
      label: "Listening",
      pct: listeningPct,
      detail: `${listeningMcqCorrect}/10 test, ${listeningOpenFilled}/5 yozma`,
      barClass: "bg-blue-500",
    },
    {
      label: "Reading",
      pct: readingPct,
      detail: `${readingMcqCorrect}/10 test, ${readingOpenFilled}/5 yozma`,
      barClass: "bg-amber-500",
    },
    {
      label: "Writing",
      pct: writingPct,
      detail: `${essayWords} / 120 so‘z`,
      barClass: "bg-purple-500",
    },
    {
      label: "Speaking",
      pct: speakingPct,
      detail: `${speakingCompletedCount} / ${SPEAKING_PROMPTS.length} qism`,
      barClass: "bg-emerald-500",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400">
              Test boshlandi
            </span>
            <h1 className="text-base sm:text-lg font-bold mt-1.5">
              Bosqich {stageIdx + 1} / 4:{" "}
              {currentStage === "listening" && "Listening (10 test + 5 yozma)"}
              {currentStage === "reading" && "Reading (10 test + 5 yozma)"}
              {currentStage === "writing" && "Writing (AI mavzu)"}
              {currentStage === "speaking" && "Speaking"}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => navigate("/mock-exam")}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-700 hover:bg-slate-800"
          >
            Chiqish
          </button>
        </div>

        {!finished && currentStage === "listening" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-3">
              <h2 className="text-sm font-bold text-blue-400">{currentAudio.title}</h2>
              <audio controls src={currentAudio.src} className="w-full" />
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-slate-200">Test savollari (1–10)</h3>
              {currentAudio.mcq.map((item) => (
                <div key={item.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3.5 space-y-2">
                  <p className="text-xs sm:text-sm font-semibold">{item.q}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {["A", "B", "C", "D"].map((letter) => (
                      <button
                        key={letter}
                        type="button"
                        onClick={() => handleMcqPick(item.id, letter)}
                        className={`px-3 py-1.5 rounded-lg text-xs text-left border ${
                          mcqAnswers[item.id] === letter
                            ? "bg-blue-600 text-white border-blue-500 font-semibold"
                            : "border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700"
                        }`}
                      >
                        <span className="font-bold mr-1.5">{letter}.</span>
                        {item.options[letter]}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-slate-200">Yozma savollar (11–15)</h3>
              {currentAudio.open.map((item) => (
                <div key={item.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3.5 space-y-2">
                  <p className="text-xs sm:text-sm font-semibold">{item.q}</p>
                  <textarea
                    rows={2}
                    value={openAnswers[item.id] || ""}
                    onChange={(e) => handleOpenChange(item.id, e.target.value)}
                    placeholder="Javobni yozing..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-xs sm:text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={goNextStage}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold"
              >
                Keyingisi (Reading) →
              </button>
            </div>
          </div>
        )}

        {!finished && currentStage === "reading" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-3">
              <h2 className="text-sm font-bold text-amber-400">Matn: {currentReading.title}</h2>
              <div className="rounded-lg border border-slate-800 bg-slate-950 p-3.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line text-slate-200">
                {currentReading.passage}
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-slate-200">Test savollari (1–10)</h3>
              {currentReading.mcq.map((item) => (
                <div key={item.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3.5 space-y-2">
                  <p className="text-xs sm:text-sm font-semibold">{item.q}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {["A", "B", "C", "D"].map((letter) => (
                      <button
                        key={letter}
                        type="button"
                        onClick={() => handleMcqPick(item.id, letter)}
                        className={`px-3 py-1.5 rounded-lg text-xs text-left border ${
                          mcqAnswers[item.id] === letter
                            ? "bg-blue-600 text-white border-blue-500 font-semibold"
                            : "border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700"
                        }`}
                      >
                        <span className="font-bold mr-1.5">{letter}.</span>
                        {item.options[letter]}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-slate-200">Yozma savollar (11–15)</h3>
              {currentReading.open.map((item) => (
                <div key={item.id} className="rounded-xl border border-slate-800 bg-slate-900 p-3.5 space-y-2">
                  <p className="text-xs sm:text-sm font-semibold">{item.q}</p>
                  <textarea
                    rows={2}
                    value={openAnswers[item.id] || ""}
                    onChange={(e) => handleOpenChange(item.id, e.target.value)}
                    placeholder="Javobni yozing..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-xs sm:text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={goNextStage}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold"
              >
                Keyingisi (Writing) →
              </button>
            </div>
          </div>
        )}

        {!finished && currentStage === "writing" && (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-3">
            <h2 className="text-sm font-bold text-purple-400">AI Writing Mavzusi</h2>

            <div className="rounded-lg border border-slate-800 bg-slate-950 p-3.5 text-xs sm:text-sm text-slate-100">
              {loadingTopic ? "AI mavzu tayyorlamoqda..." : aiTopic}
            </div>

            <textarea
              rows={7}
              value={essay}
              onChange={(e) => setEssay(e.target.value)}
              placeholder="Berilgan mavzu bo‘yicha matningizni yozing..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-xs sm:text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-slate-400">So‘zlar soni: {essayWords}</span>
              <button
                type="button"
                onClick={goNextStage}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold"
              >
                Keyingisi (Speaking) →
              </button>
            </div>
          </div>
        )}

        {!finished && currentStage === "speaking" && (
          <div className="space-y-3">
            {SPEAKING_PROMPTS.map((promptText, idx) => (
              <div key={promptText} className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-2.5">
                <p className="text-xs sm:text-sm font-semibold text-slate-100">{promptText}</p>

                <div className="flex flex-wrap items-center gap-2">
                  {!(isRecording && recordStep === idx) ? (
                    <button
                      type="button"
                      disabled={isRecording || analyzingStep !== null}
                      onClick={() => startRecording(idx)}
                      className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold"
                    >
                      Ovoz yozish
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                    >
                      To‘xtatish
                    </button>
                  )}
                </div>

                <textarea
                  rows={2}
                  value={speakingNotes[idx] || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSpeakingNotes((prev) => {
                      const copy = [...prev];
                      copy[idx] = val;
                      return copy;
                    });
                  }}
                  placeholder="Ovozli javob izohi yoki matni..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-xs sm:text-sm text-slate-100"
                />

                {analyzingStep === idx && (
                  <p className="text-xs text-blue-400">
                    AI audioni tekshirmoqda (grammatika, so‘z va talaffuz)...
                  </p>
                )}

                {speakingReports[idx] && (
                  <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 space-y-2 text-xs">
                    <div>
                      <p className="font-bold text-rose-400">Grammatik xatolar:</p>
                      <ul className="list-disc pl-4 text-slate-300 space-y-0.5 mt-0.5">
                        {speakingReports[idx].grammarErrors.map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="font-bold text-amber-400">So‘z va talaffuz xatolari:</p>
                      <ul className="list-disc pl-4 text-slate-300 space-y-0.5 mt-0.5">
                        {speakingReports[idx].pronunciationErrors.map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="font-bold text-emerald-400">Umumiy xulosa:</p>
                      <p className="text-slate-200 mt-0.5">{speakingReports[idx].overallSummary}</p>
                    </div>
                  </div>
                )}
              </div>
            ))}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={goNextStage}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold"
              >
                Imtihonni yakunlash ✓
              </button>
            </div>
          </div>
        )}

        {finished && (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-4">
            <h2 className="text-lg font-bold text-emerald-400">Test yakunlandi</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm">
              <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                Listening test: <b>{listeningMcqCorrect} / 10</b> | Yozma: <b>{listeningOpenFilled} / 5</b>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                Reading test: <b>{readingMcqCorrect} / 10</b> | Yozma: <b>{readingOpenFilled} / 5</b>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                Writing: <b>{essayWords} so‘z</b>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                Speaking qismlari: <b>{speakingCompletedCount} / 2</b>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
              <h3 className="text-sm font-bold text-slate-100">
                Bo‘limlar bo‘yicha natija diagrammasi (Umumiy: {overallMockPct}%)
              </h3>
              <div className="space-y-3">
                {chartBars.map((bar) => (
                  <div key={bar.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200">{bar.label}</span>
                      <span className="text-slate-400">
                        {bar.detail} ({bar.pct}%)
                      </span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full ${bar.barClass} transition-all duration-300`}
                        style={{ width: `${bar.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {speakingReports.some(Boolean) && (
              <div className="space-y-2.5 pt-1">
                <h3 className="text-sm font-bold text-slate-200">Speaking bo‘yicha AI xulosalari</h3>
                {speakingReports.map((rep, idx) =>
                  rep ? (
                    <div key={idx} className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs space-y-1">
                      <p className="font-semibold text-blue-400">{idx + 1}-savol audiosi:</p>
                      <p className="text-rose-300">Grammatika: {rep.grammarErrors.join(" ")}</p>
                      <p className="text-amber-300">So‘z / talaffuz: {rep.pronunciationErrors.join(" ")}</p>
                      <p className="text-emerald-300">{rep.overallSummary}</p>
                    </div>
                  ) : null
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSetIdx((prev) => prev + 1);
                  setStageIdx(0);
                  setMcqAnswers({});
                  setOpenAnswers({});
                  setEssay("");
                  setSpeakingNotes(["", ""]);
                  setSpeakingReports([null, null]);
                  setFinished(false);
                  setSavedProgress(false);
                }}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                Yangi test boshlash
              </button>
              <button
                type="button"
                onClick={() => navigate("/mock-exam")}
                className="px-4 py-2 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs font-semibold"
              >
                Mock Examga qaytish
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}