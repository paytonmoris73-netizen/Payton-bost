/**
 * Build Anything Academy — curated, real project templates across five
 * tracks. Checkpoints are deliberately concrete (what to actually write or
 * paste) so progress means something; feedback is honest about what can be
 * automatically checked (static code/writing issues) versus what can't
 * (whether a science hypothesis is "good") — the latter gets a self-check
 * rubric and an optional real tutor review, never a fabricated grade.
 */
export type ProjectTrack = "coding" | "science" | "math" | "writing" | "creative";

export interface ProjectCheckpoint {
  id: string;
  title: string;
  instructions: string;
  deliverableHint: string;
  /** Yes/no self-check items — used for checkpoints nothing can auto-grade. */
  rubric: string[];
}

export interface ProjectTemplate {
  id: string;
  track: ProjectTrack;
  title: string;
  emoji: string;
  blurb: string;
  estMinutes: number;
  checkpoints: ProjectCheckpoint[];
}

export const TRACK_LABELS: Record<ProjectTrack, string> = {
  coding: "Coding",
  science: "Science",
  math: "Math",
  writing: "Writing",
  creative: "Creative",
};

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: "guess-the-number",
    track: "coding",
    title: "Build a Number-Guessing Game",
    emoji: "🎯",
    blurb: "A classic first project: generate a secret number and let the player guess it.",
    estMinutes: 35,
    checkpoints: [
      {
        id: "setup",
        title: "Pick the secret number & read a guess",
        instructions:
          "Write code that picks a random number in a range (e.g. 1–100) and reads one guess from the player (a prompt(), input(), or a variable you set by hand for now).",
        deliverableHint: "Paste the code for generating the number and reading a guess.",
        rubric: ["The number is randomly generated, not hardcoded", "There's a clear way to supply a guess"],
      },
      {
        id: "compare",
        title: "Compare the guess and give a hint",
        instructions: "Add logic that tells the player if their guess was too high, too low, or correct.",
        deliverableHint: "Paste the comparison logic (if/elif/else or equivalent).",
        rubric: ["Handles too-high, too-low, and correct", "Uses the actual secret number, not a copy"],
      },
      {
        id: "loop",
        title: "Loop until they win, and count attempts",
        instructions: "Wrap the guess-and-compare step in a loop so the player can keep guessing, and count how many attempts it took.",
        deliverableHint: "Paste the full loop with an attempt counter.",
        rubric: ["Loop actually stops once the guess is correct", "Attempt count increases each guess"],
      },
      {
        id: "polish",
        title: "Polish: invalid input & play-again",
        instructions: "Handle a non-number guess without crashing, and let the player start a new game when they win.",
        deliverableHint: "Paste your final version of the game.",
        rubric: ["A bad input doesn't crash the program", "The player can start a new round after winning"],
      },
    ],
  },
  {
    id: "todo-list",
    track: "coding",
    title: "Build a To-Do List",
    emoji: "✅",
    blurb: "HTML/CSS/JS project: add, complete, and delete tasks in the browser.",
    estMinutes: 45,
    checkpoints: [
      {
        id: "markup",
        title: "Markup & an input form",
        instructions: "Write the HTML: a text input, an 'add' button, and an empty list to hold tasks.",
        deliverableHint: "Paste your HTML.",
        rubric: ["Has an input and an add control", "Has a container element for the list"],
      },
      {
        id: "add-task",
        title: "Add a task to the list",
        instructions: "Write the JS that reads the input's value and appends a new list item when 'add' is clicked (or Enter is pressed).",
        deliverableHint: "Paste the add-task JS.",
        rubric: ["New items actually appear in the list", "The input clears after adding"],
      },
      {
        id: "complete-delete",
        title: "Complete & delete tasks",
        instructions: "Let the player click a task to toggle it done (e.g. strikethrough), and delete it entirely.",
        deliverableHint: "Paste the toggle/delete JS.",
        rubric: ["Clicking a task visibly marks it done", "There's a way to remove a task"],
      },
      {
        id: "persist",
        title: "Remember tasks after a refresh",
        instructions: "Save the task list to localStorage whenever it changes, and load it back on page start.",
        deliverableHint: "Paste the save/load code.",
        rubric: ["Tasks are written to localStorage on every change", "Tasks are read back when the page loads"],
      },
    ],
  },
  {
    id: "scientific-method",
    track: "science",
    title: "Design a Real Experiment",
    emoji: "🔬",
    blurb: "Walk the full scientific method on a question you actually care about.",
    estMinutes: 40,
    checkpoints: [
      {
        id: "question",
        title: "Ask a testable question",
        instructions: "Write a specific, testable question (not 'what happens if' — something measurable, e.g. 'Does water temperature affect how fast sugar dissolves?').",
        deliverableHint: "Write your question.",
        rubric: ["The question names something you can actually measure", "It's narrow enough to test in one experiment"],
      },
      {
        id: "hypothesis",
        title: "State a hypothesis & variables",
        instructions: "Write a hypothesis (your predicted answer) and name your independent, dependent, and controlled variables.",
        deliverableHint: "Write your hypothesis and list the three variable types.",
        rubric: ["The hypothesis is a clear prediction, not just a restated question", "All three variable types are named"],
      },
      {
        id: "procedure",
        title: "Write the procedure",
        instructions: "Write numbered steps someone else could follow to run your experiment exactly as you intend.",
        deliverableHint: "Paste your numbered procedure.",
        rubric: ["Steps are numbered and in order", "A stranger could follow them without guessing"],
      },
      {
        id: "data-conclusion",
        title: "Data table & conclusion",
        instructions: "Sketch the data table you'd fill in (columns/rows), then write what result would support vs. contradict your hypothesis.",
        deliverableHint: "Describe your data table and what would count as support vs. contradiction.",
        rubric: ["The table's columns match your variables", "You stated what would prove the hypothesis wrong, not just right"],
      },
    ],
  },
  {
    id: "model-a-function",
    track: "math",
    title: "Model a Real-World Situation",
    emoji: "📈",
    blurb: "Turn a real scenario into an equation, a table, and a graph you can interpret.",
    estMinutes: 35,
    checkpoints: [
      {
        id: "scenario",
        title: "Pick a scenario & define variables",
        instructions: "Pick something with a real relationship (e.g. cost vs. number of items, distance vs. time) and define your input and output variables clearly.",
        deliverableHint: "Describe the scenario and define your variables (e.g. x = ..., y = ...).",
        rubric: ["The scenario has a genuine cause/effect relationship", "Both variables are clearly defined with units"],
      },
      {
        id: "equation",
        title: "Build the equation",
        instructions: "Write the equation relating your variables, and explain where each number in it comes from.",
        deliverableHint: "Write the equation and a sentence explaining each constant.",
        rubric: ["The equation actually matches the scenario's logic", "Every constant is explained, not just asserted"],
      },
      {
        id: "table",
        title: "Table of values",
        instructions: "Compute at least 5 (input, output) pairs using your equation.",
        deliverableHint: "Paste your table of values.",
        rubric: ["At least 5 pairs are shown", "Values are actually computed from the equation, not guessed"],
      },
      {
        id: "interpret",
        title: "Interpret it",
        instructions: "Describe what the slope/rate of change and any intercepts actually mean in real terms for your scenario.",
        deliverableHint: "Write your interpretation.",
        rubric: ["The slope is tied to a real-world meaning, not just 'the slope is 3'", "Intercepts (if any) are explained"],
      },
    ],
  },
  {
    id: "persuasive-essay",
    track: "writing",
    title: "Write a Persuasive Essay",
    emoji: "📝",
    blurb: "Build a short persuasive essay from thesis to conclusion, one piece at a time.",
    estMinutes: 40,
    checkpoints: [
      {
        id: "thesis",
        title: "Write your thesis",
        instructions: "Write a single clear sentence stating your position and why it matters.",
        deliverableHint: "Write your thesis sentence.",
        rubric: [],
      },
      {
        id: "support",
        title: "Three supporting points with evidence",
        instructions: "Write three paragraphs, each with a claim and a piece of evidence or reasoning backing it.",
        deliverableHint: "Paste your three supporting paragraphs.",
        rubric: [],
      },
      {
        id: "counter",
        title: "Address a counterargument",
        instructions: "Write a paragraph that raises the strongest opposing view and responds to it directly.",
        deliverableHint: "Paste your counterargument paragraph.",
        rubric: [],
      },
      {
        id: "conclusion",
        title: "Conclusion",
        instructions: "Write a conclusion that restates your thesis in new words and leaves the reader with something to think about.",
        deliverableHint: "Paste your conclusion.",
        rubric: [],
      },
    ],
  },
  {
    id: "short-story",
    track: "creative",
    title: "Write a Short Story",
    emoji: "✨",
    blurb: "Go from a bare premise to a finished short story, scene by scene.",
    estMinutes: 50,
    checkpoints: [
      {
        id: "premise",
        title: "Premise & main character",
        instructions: "Write your story's premise in 2-3 sentences, and describe your main character's want and biggest obstacle.",
        deliverableHint: "Write your premise and character description.",
        rubric: [],
      },
      {
        id: "outline",
        title: "Three-act outline",
        instructions: "Outline a beginning (setup), middle (conflict/complication), and end (resolution) in a few sentences each.",
        deliverableHint: "Paste your three-act outline.",
        rubric: [],
      },
      {
        id: "opening",
        title: "Draft the opening scene",
        instructions: "Write the opening scene — get the reader into the character's world and problem.",
        deliverableHint: "Paste your opening scene.",
        rubric: [],
      },
      {
        id: "ending",
        title: "Draft the ending",
        instructions: "Write the ending scene, resolving (or deliberately leaving open) your character's central problem.",
        deliverableHint: "Paste your ending scene.",
        rubric: [],
      },
    ],
  },
];
