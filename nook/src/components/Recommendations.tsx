import { useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { buildRecommendations, type Recommendation } from "../recommend";
import { Icon } from "./Icon";

export function useRecommendations(): Recommendation[] {
  const flashcards = useStore((s) => s.flashcards);
  const quizResults = useStore((s) => s.quizResults);
  const assignments = useStore((s) => s.assignments);
  const examPlans = useStore((s) => s.examPlans);
  const sessions = useStore((s) => s.studySessions);
  const dismissed = useStore((s) => s.dismissedRecommendationIds);
  return buildRecommendations({ flashcards, quizResults, assignments, examPlans, sessions }).filter((r) => !dismissed.includes(r.id));
}

/** The "AI Coach" card: ranked, explainable, dismissible nudges — reused on Home and in the weekly Progress report. */
export function RecommendationCard() {
  const nav = useNavigate();
  const recs = useRecommendations();
  const dismiss = useStore((s) => s.dismissRecommendation);
  const createConversation = useStore((s) => s.createConversation);

  if (recs.length === 0) return null;

  function act(r: Recommendation) {
    if (r.action === "flashcards") nav("/flashcards");
    else if (r.action === "planner") nav("/planner");
    else {
      const id = createConversation(r.payload?.subjectId ?? null, r.payload?.topic ?? null);
      nav(`/learn/${id}`);
    }
  }

  return (
    <div>
      <h2 className="mb-2 flex items-center gap-1.5 font-display text-base font-bold text-ink">
        <Icon name="stars" size={16} className="text-accent-dark" /> AI Coach
      </h2>
      <div className="flex flex-col gap-2">
        {recs.map((r) => (
          <div key={r.id} className="card press flex items-start gap-3 p-3.5 cursor-pointer" onClick={() => act(r)}>
            <p className="flex-1 text-sm text-ink">{r.text}</p>
            <button
              className="icon-btn h-7 w-7 shrink-0"
              aria-label="Dismiss"
              onClick={(e) => {
                e.stopPropagation();
                dismiss(r.id);
              }}
            >
              <Icon name="x" size={12} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
