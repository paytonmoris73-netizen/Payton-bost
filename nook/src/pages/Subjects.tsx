import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore, useAllSubjects } from "../store";
import { Icon } from "../components/Icon";
import { Modal } from "../components/Modal";
import { topicMasteries, subjectAccuracy } from "../selectors";
import { ProgressRing } from "../components/ProgressRing";

const EMOJI_CHOICES = ["📘", "🔬", "🎨", "🎵", "🌍", "💡", "📐", "🧪", "🏺", "⚖️"];

export default function Subjects() {
  const nav = useNavigate();
  const subjects = useAllSubjects();
  const quizResults = useStore((s) => s.quizResults);
  const addCustomSubject = useStore((s) => s.addCustomSubject);
  const masteries = topicMasteries(quizResults);
  const [modal, setModal] = useState(false);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState(EMOJI_CHOICES[0]);

  return (
    <div className="flex flex-col gap-4 px-4 pb-6 pt-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-ink">Subjects</h1>
        <button className="icon-btn" onClick={() => setModal(true)} aria-label="Add subject">
          <Icon name="plus" size={18} />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {subjects.map((s) => {
          const acc = subjectAccuracy(masteries, s.id);
          return (
            <button key={s.id} onClick={() => nav(`/subjects/${s.id}`)} className="card press flex flex-col items-center gap-2 p-4">
              <ProgressRing value={acc} size={56} stroke={6} label={acc > 0 ? `${acc}%` : "—"} color={acc >= 70 ? "green" : acc > 0 ? "amber" : "accent"} />
              <span className="text-2xl">{s.emoji}</span>
              <span className="text-center text-sm font-semibold text-ink">{s.name}</span>
            </button>
          );
        })}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title="Add a subject">
        <div className="flex flex-col gap-3">
          <input className="input" placeholder="Subject name" value={name} onChange={(e) => setName(e.target.value)} />
          <div className="flex flex-wrap gap-1.5">
            {EMOJI_CHOICES.map((e) => (
              <button key={e} onClick={() => setEmoji(e)} className={`grid h-10 w-10 place-items-center rounded-xl text-lg ${emoji === e ? "bg-accent-soft" : "bg-surface-2"}`}>
                {e}
              </button>
            ))}
          </div>
          <button
            className="btn-primary"
            disabled={!name.trim()}
            onClick={() => {
              addCustomSubject(name.trim(), emoji);
              setModal(false);
              setName("");
            }}
          >
            Add subject
          </button>
        </div>
      </Modal>
    </div>
  );
}
