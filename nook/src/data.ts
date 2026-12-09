import type { QuizQuestion, Subject } from "./types";

export const SUBJECTS: Subject[] = [
  { id: "math", name: "Mathematics", emoji: "➗" },
  { id: "biology", name: "Biology", emoji: "🧬" },
  { id: "chemistry", name: "Chemistry", emoji: "⚗️" },
  { id: "physics", name: "Physics", emoji: "🪐" },
  { id: "history", name: "History", emoji: "🏛️" },
  { id: "geography", name: "Geography", emoji: "🗺️" },
  { id: "english", name: "English", emoji: "📖" },
  { id: "spanish", name: "Spanish", emoji: "🇪🇸" },
  { id: "cs", name: "Computer Science", emoji: "💻" },
  { id: "economics", name: "Economics", emoji: "📈" },
];

export function subjectName(id: string | null, subjects: Subject[]): string {
  if (!id) return "General";
  return subjects.find((s) => s.id === id)?.name ?? "General";
}

export function subjectEmoji(id: string | null, subjects: Subject[]): string {
  if (!id) return "✨";
  return subjects.find((s) => s.id === id)?.emoji ?? "✨";
}

/**
 * A small built-in sample bank so Quiz Me and Practice Test work immediately,
 * before the learner has any notes of their own. Every question here is
 * fact-checked, static content — not AI-generated — graded 1 (easy) to 5 (hard).
 */
export const QUESTION_BANK: QuizQuestion[] = [
  { id: "m1", type: "mcq", prompt: "Solve for x: 2x + 4 = 12", choices: ["2", "4", "6", "8"], answer: "4", explanation: "Subtract 4 from both sides to get 2x = 8, then divide by 2.", subjectId: "math", topic: "Linear equations", difficulty: 1 },
  { id: "m2", type: "mcq", prompt: "What is the slope-intercept form of a line?", choices: ["y = mx + b", "ax + by = c", "y - y1 = m(x - x1)", "y = a(x-h)² + k"], answer: "y = mx + b", explanation: "m is the slope and b is the y-intercept.", subjectId: "math", topic: "Linear equations", difficulty: 1 },
  { id: "m3", type: "mcq", prompt: "The quadratic formula solves equations of the form:", choices: ["ax + b = 0", "ax² + bx + c = 0", "a/x = b", "ax³ = b"], answer: "ax² + bx + c = 0", explanation: "x = (-b ± √(b²-4ac)) / 2a.", subjectId: "math", topic: "Quadratic equations", difficulty: 2 },
  { id: "m4", type: "short", prompt: "Factor: x² - 9", answer: "(x-3)(x+3)", explanation: "This is a difference of squares: a² - b² = (a-b)(a+b).", subjectId: "math", topic: "Factoring", difficulty: 3 },
  { id: "m5", type: "truefalse", prompt: "A negative number squared is always positive.", choices: ["True", "False"], answer: "True", explanation: "A negative times a negative is positive.", subjectId: "math", topic: "Number properties", difficulty: 1 },

  { id: "b1", type: "mcq", prompt: "What is the powerhouse of the cell?", choices: ["Nucleus", "Mitochondria", "Ribosome", "Golgi apparatus"], answer: "Mitochondria", explanation: "Mitochondria produce ATP through cellular respiration.", subjectId: "biology", topic: "Cell structure", difficulty: 1 },
  { id: "b2", type: "mcq", prompt: "What gas do plants absorb during photosynthesis?", choices: ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"], answer: "Carbon dioxide", explanation: "Plants use CO₂ and water, with sunlight, to make glucose and oxygen.", subjectId: "biology", topic: "Photosynthesis", difficulty: 1 },
  { id: "b3", type: "truefalse", prompt: "DNA is found only in the nucleus.", choices: ["True", "False"], answer: "False", explanation: "Mitochondria also contain their own small circular DNA.", subjectId: "biology", topic: "Genetics", difficulty: 2 },
  { id: "b4", type: "short", prompt: "Name the process by which cells divide to produce gametes.", answer: "Meiosis", explanation: "Meiosis produces four genetically distinct haploid cells.", subjectId: "biology", topic: "Genetics", difficulty: 3 },

  { id: "h1", type: "mcq", prompt: "In what year did World War II end?", choices: ["1943", "1944", "1945", "1946"], answer: "1945", explanation: "Japan surrendered in September 1945, ending WWII.", subjectId: "history", topic: "20th century", difficulty: 1 },
  { id: "h2", type: "mcq", prompt: "Who was the first President of the United States?", choices: ["Thomas Jefferson", "John Adams", "George Washington", "Benjamin Franklin"], answer: "George Washington", explanation: "Washington served 1789–1797.", subjectId: "history", topic: "US history", difficulty: 1 },

  { id: "s1", type: "mcq", prompt: "\"Libro\" means:", choices: ["Table", "Book", "Chair", "Window"], answer: "Book", explanation: "Libro = book in Spanish.", subjectId: "spanish", topic: "Vocabulary", difficulty: 1 },
  { id: "s2", type: "fill", prompt: "Yo _____ (hablar) español.", answer: "hablo", explanation: "First-person singular present tense of hablar.", subjectId: "spanish", topic: "Verb conjugation", difficulty: 2 },

  { id: "c1", type: "mcq", prompt: "What is the chemical symbol for gold?", choices: ["Go", "Gd", "Au", "Ag"], answer: "Au", explanation: "From the Latin 'aurum'.", subjectId: "chemistry", topic: "Periodic table", difficulty: 1 },
  { id: "p1", type: "mcq", prompt: "What is the SI unit of force?", choices: ["Joule", "Watt", "Newton", "Pascal"], answer: "Newton", explanation: "F = ma, measured in newtons (N).", subjectId: "physics", topic: "Mechanics", difficulty: 1 },
  { id: "cs1", type: "mcq", prompt: "What does 'O(n)' describe in algorithm analysis?", choices: ["Memory in bytes", "Linear time complexity", "A syntax error", "Constant space"], answer: "Linear time complexity", explanation: "Runtime grows proportionally with input size n.", subjectId: "cs", topic: "Big-O notation", difficulty: 2 },

  { id: "m6", type: "multiselect", prompt: "Which of these are prime numbers?", choices: ["2", "4", "7", "9", "10"], answer: "2,7", explanation: "A prime has exactly two factors, 1 and itself. 4=2×2, 9=3×3, 10=2×5 are all composite.", subjectId: "math", topic: "Number properties", difficulty: 2 },
  { id: "b5", type: "multiselect", prompt: "Which of these are found in plant cells but NOT animal cells?", choices: ["Cell wall", "Chloroplast", "Nucleus", "Mitochondria"], answer: "Cell wall,Chloroplast", explanation: "Both cell types have a nucleus and mitochondria. Only plant cells have a rigid cell wall and chloroplasts for photosynthesis.", subjectId: "biology", topic: "Cell structure", difficulty: 2 },
  { id: "c2", type: "multiselect", prompt: "Which of these elements are noble gases?", choices: ["Helium", "Oxygen", "Neon", "Nitrogen"], answer: "Helium,Neon", explanation: "Noble gases (group 18) are nearly inert. Helium and neon are noble gases; oxygen and nitrogen are reactive diatomic gases.", subjectId: "chemistry", topic: "Periodic table", difficulty: 2 },
];

export const GRADES = ["6th grade", "7th grade", "8th grade", "9th grade", "10th grade", "11th grade", "12th grade", "College"];
