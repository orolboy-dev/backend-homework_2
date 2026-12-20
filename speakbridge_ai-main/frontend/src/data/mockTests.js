export const mockTests = {
  listening: {
    title: "School Library Orientation",
    level: "CEFR B1 / IELTS Band 5.5",
    maxPlays: 2,
    transcript:
      "Welcome to the Northwood School Library. The library opens at eight in the morning on weekdays and closes at six in the evening. Students can borrow up to four books for two weeks at a time. Quiet study tables are located on the second floor, while group project rooms can be booked at the front desk.",
    questions: [
      {
        id: "l1",
        question: "What time does the library close on weekdays?",
        options: ["4:00 PM", "6:00 PM", "8:00 PM"],
        correctAnswer: "6:00 PM",
      },
      {
        id: "l2",
        question: "How many books can a student borrow at once?",
        options: ["Up to 2 books", "Up to 4 books", "Up to 6 books"],
        correctAnswer: "Up to 4 books",
      },
      {
        id: "l3",
        question: "Where can students find quiet study tables?",
        options: ["First floor", "Second floor", "Front desk"],
        correctAnswer: "Second floor",
      },
    ],
  },

  reading: {
    title: "Urban Green Spaces and Focus",
    level: "CEFR B1–B2 / IELTS Band 6.0",
    passage:
      "Many cities are turning unused concrete plots into small neighborhood parks and tree-lined walkways. Researchers studying students and office workers have noticed that brief breaks outdoors near greenery often help people reset their attention after screen-heavy tasks. A ten-minute walk under trees does not solve every problem, yet it gives tired eyes and busy minds a calmer rhythm before returning to study.",
    questions: [
      {
        id: "r1",
        question: "What are many cities converting unused concrete plots into?",
        options: [
          "Neighborhood parks and walkways",
          "Indoor sports halls",
          "Parking garages",
        ],
        correctAnswer: "Neighborhood parks and walkways",
      },
      {
        id: "r2",
        question: "How do brief breaks near greenery help people according to the text?",
        options: [
          "They replace all daily study hours",
          "They help reset attention after screen tasks",
          "They remove the need for sleep",
        ],
        correctAnswer: "They help reset attention after screen tasks",
      },
    ],
  },

  writing: {
    prompt:
      "Some people think secondary school students should use digital tools for every homework task, while others believe traditional notebooks are still essential. Discuss both views and give your opinion. Write at least 120 words.",
    minWords: 120,
  },

  speaking: {
    prompt:
      "Describe a skill or habit that has helped you study more effectively this school year. Say what it is, how you practice it, and why it helps you.",
  },
};