import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { EmptyState } from "../components/EmptyState";
import { topicMasteries } from "../selectors";
import { forecastTopics, buildRevisionSchedule, type TopicForecast, type RiskLabel } from "../predictor";
import { subjectName } from "../data";
import type { Subject } from "../types";

const RISK_STYLE: Record<RiskLabel, string> = {
  overdue: "border-red/50 bg-red-soft text-red",
  "due soon": "border-amber/50 bg-amber-soft text-amber",
  "holding well": "border-green/50 bg-green-soft text-green",
  "not enough data": "border-line bg-surface-2 text-ink-faint",
};

export default function Predictor() {
  const nav = useNavigate();
  const subjects = useAllSubjects();
  const quizResults = useStore((s) => s.quizResults);
  const createConversation = useStore((s) => s.createConversation);

  const forecasts = useMemo(() => forecastTopics(topicMasteries(quizResults)), [quizResults]);
  const schedule = useMemo(() => buildRevisionSchedule(forecasts), [forecasts]);

  const overdue = forecasts.filter((f) => f.riskLabel === "overdue");
  const dueSoon = forecasts.filter((f) => f.riskLabel === "due soon");
  const holding = forecasts.filter((f) => f.riskLabel === "holding well");

  function reviewTopic(f: TopicForecast) {
    const id = createConversation(f.subjectId === "general" ? null : f.subjectId, f.topic);
    nav(`/learn/${id}?ask=${encodeURIComponent(`I haven't practiced "${f.topic}" in ${f.daysSincePracticed} days and want to review it before it fades. Can you quiz me and re-explain anything I'm shaky on?`)}`);
  }

  if (forecasts.length === 0) {
    return (
      <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
        <h1 className="font-display text-2xl font-bold text-ink">Future Knowledge Predictor</h1>
        <EmptyState icon="bulb" title="Not enough history yet" body="Take a few quizzes across a few days — this needs real practice history before it can estimate anything." />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Future Knowledge Predictor</h1>
        <p className="text-sm text-ink-soft">Estimates from your own practice history — not guarantees. A quiet topic isn't necessarily forgotten, and a recent one isn't necessarily safe.</p>
      </div>

      {overdue.length > 0 && <ForecastGroup title="Overdue for review" items={overdue} subjects={subjects} onReview={reviewTopic} />}
      {dueSoon.length > 0 && <ForecastGroup title="Due soon" items={dueSoon} subjects={subjects} onReview={reviewTopic} />}
      {holding.length > 0 && <ForecastGroup title="Holding well" items={holding} subjects={subjects} onReview={reviewTopic} collapsedHint />}

      {schedule.length > 0 && (
        <div>
          <h2 className="mb-2 font-display text-base font-bold text-ink">Suggested revision pace</h2>
          <p className="mb-2 text-xs text-ink-faint">A suggested order to work through what's overdue — not a deadline.</p>
          <div className="card divide-y divide-line">
            {schedule.map((day, i) => (
              <div key={day.date} className="flex items-start gap-3 px-4 py-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-xs font-bold text-accent-dark">{i === 0 ? "Now" : `+${i}d`}</span>
                <div className="flex flex-wrap gap-1.5">
                  {day.topics.map((t) => (
                    <button key={`${t.subjectId}::${t.topic}`} onClick={() => reviewTopic(t)} className="chip">
                      {t.topic}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ForecastGroup({
  title,
  items,
  subjects,
  onReview,
  collapsedHint,
}: {
  title: string;
  items: TopicForecast[];
  subjects: Subject[];
  onReview: (f: TopicForecast) => void;
  collapsedHint?: boolean;
}) {
  return (
    <div>
      <h2 className="mb-2 font-display text-base font-bold text-ink">{title}</h2>
      <div className="card divide-y divide-line">
        {items.map((f) => (
          <div key={`${f.subjectId}::${f.topic}`} className="flex items-center gap-3 px-4 py-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-ink">{f.topic}</span>
              <span className="block text-xs text-ink-faint">
                {subjectName(f.subjectId === "general" ? null : f.subjectId, subjects)} · {f.accuracyPct}% accuracy · last practiced {f.daysSincePracticed}d ago
              </span>
            </span>
            <span className={`pill border ${RISK_STYLE[f.riskLabel]}`}>{f.riskLabel === "overdue" ? `${Math.abs(f.daysUntilReviewDue)}d overdue` : f.riskLabel === "due soon" ? "due soon" : "on track"}</span>
            {!collapsedHint && (
              <button className="icon-btn shrink-0" aria-label={`Review ${f.topic}`} onClick={() => onReview(f)}>
                <Icon name="sparkle" size={16} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
