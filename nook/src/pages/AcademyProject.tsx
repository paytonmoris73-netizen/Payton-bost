import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useStore } from "../store";
import { Icon } from "../components/Icon";
import { notify } from "../components/Toast";
import { PROJECT_TEMPLATES, TRACK_LABELS } from "../academy";
import { checkWriting } from "../writingTools";
import { checkCodeBalance, checkCommonMistakes } from "../codeTools";

export default function AcademyProject() {
  const { projectId } = useParams();
  const nav = useNavigate();
  const academyProjects = useStore((s) => s.academyProjects);
  const updateAcademyProject = useStore((s) => s.updateAcademyProject);
  const deleteAcademyProject = useStore((s) => s.deleteAcademyProject);
  const addNote = useStore((s) => s.addNote);
  const createConversation = useStore((s) => s.createConversation);
  const addMessage = useStore((s) => s.addMessage);
  const addXp = useStore((s) => s.addXp);
  const logStudySession = useStore((s) => s.logStudySession);

  const [checkedBack, setCheckedBack] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<string[] | null>(null);

  const project = academyProjects.find((p) => p.id === projectId);
  const template = project ? PROJECT_TEMPLATES.find((t) => t.id === project.templateId) : undefined;

  if (!project || !template) {
    return (
      <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
        <p className="text-ink-soft">This project no longer exists.</p>
        <button className="btn-primary" onClick={() => nav("/academy")}>Back to Academy</button>
      </div>
    );
  }

  const index = Math.min(project.currentCheckpointIndex, template.checkpoints.length - 1);
  const checkpoint = template.checkpoints[index];
  const submission = project.checkpointSubmissions[checkpoint.id] ?? "";
  const isComplete = project.completedCheckpointIds.length >= template.checkpoints.length;

  function setSubmission(text: string) {
    updateAcademyProject(project!.id, { checkpointSubmissions: { ...project!.checkpointSubmissions, [checkpoint.id]: text } });
  }

  function goTo(i: number) {
    setFeedback(null);
    updateAcademyProject(project!.id, { currentCheckpointIndex: Math.max(0, Math.min(i, template!.checkpoints.length - 1)) });
  }

  function getFeedback() {
    if (template!.track === "coding") {
      const issues = [...checkCodeBalance(submission), ...checkCommonMistakes(submission)].map((i) => i.note);
      setFeedback(issues.length ? issues : ["No bracket/quote or common-mistake issues found by the static checks — nice work."]);
    } else if (template!.track === "writing") {
      const issues = checkWriting(submission).map((i) => `${i.note} ("${i.sentence.slice(0, 60)}${i.sentence.length > 60 ? "…" : ""}")`);
      setFeedback(issues.length ? issues : ["No passive voice, overlong sentences, or filler words flagged — nice work."]);
    }
  }

  function askTutorToReview() {
    if (!submission.trim()) {
      notify("Write or paste something for this checkpoint first.", "info");
      return;
    }
    const convoId = createConversation(null, `${template!.title} — ${checkpoint.title}`);
    addMessage(convoId, {
      role: "user",
      text: `I'm working on a "${template!.title}" project. Checkpoint: "${checkpoint.title}" — ${checkpoint.instructions}\n\nHere's what I have:\n\n${submission}\n\nCan you review this and tell me what's working and what to improve?`,
    });
    nav(`/learn/${convoId}`);
  }

  function markComplete() {
    if (!submission.trim()) {
      notify("Add your work for this checkpoint before marking it complete.", "info");
      return;
    }
    const alreadyDone = project!.completedCheckpointIds.includes(checkpoint.id);
    const completedCheckpointIds = alreadyDone ? project!.completedCheckpointIds : [...project!.completedCheckpointIds, checkpoint.id];
    const nextIndex = index < template!.checkpoints.length - 1 ? index + 1 : index;
    updateAcademyProject(project!.id, { completedCheckpointIds, currentCheckpointIndex: nextIndex });
    if (!alreadyDone) {
      addXp(5);
      logStudySession({ subjectId: null, topic: template!.title, minutes: 10, kind: "project" });
    }
    setFeedback(null);
    if (completedCheckpointIds.length >= template!.checkpoints.length) {
      notify("Project complete! 🎉", "success");
    } else {
      notify("Checkpoint complete.", "success");
    }
  }

  function saveAsNote() {
    const body = template!.checkpoints
      .map((cp) => `## ${cp.title}\n${project!.checkpointSubmissions[cp.id]?.trim() || "(not completed)"}`)
      .join("\n\n");
    addNote({ title: `${template!.title} — Project`, subjectId: null, body });
    notify("Saved your project to Notes.", "success");
  }

  if (isComplete) {
    return (
      <div className="flex flex-col gap-4 px-4 py-6">
        <header className="flex items-center gap-2">
          <button className="icon-btn" onClick={() => nav("/academy")} aria-label="Back">
            <Icon name="arrow-left" size={18} />
          </button>
          <h1 className="font-display text-lg font-bold text-ink">{template.title}</h1>
        </header>
        <div className="card flex flex-col items-center gap-3 p-6 text-center">
          <span className="text-4xl">{template.emoji}</span>
          <p className="font-display text-base font-bold text-ink">Project complete!</p>
          <p className="text-sm text-ink-soft">You finished all {template.checkpoints.length} checkpoints of "{template.title}".</p>
          <div className="mt-2 flex w-full flex-col gap-2">
            <button className="btn-primary" onClick={saveAsNote}>Save project to Notes</button>
            <button className="btn-secondary" onClick={() => { deleteAcademyProject(project.id); nav("/academy"); }}>
              Done
            </button>
          </div>
        </div>
        <div className="space-y-2">
          {template.checkpoints.map((cp) => (
            <div key={cp.id} className="card-flat p-3">
              <p className="text-sm font-semibold text-ink">{cp.title}</p>
              <p className="mt-1 whitespace-pre-wrap text-xs text-ink-soft">{project.checkpointSubmissions[cp.id] || "(not completed)"}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 px-4 py-5 pb-8">
      <header className="flex items-center gap-2">
        <button className="icon-btn" onClick={() => nav("/academy")} aria-label="Back">
          <Icon name="arrow-left" size={18} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-bold text-ink">{template.title}</p>
          <p className="text-[11px] text-ink-faint">{TRACK_LABELS[template.track]}</p>
        </div>
        <button className="icon-btn" onClick={() => { deleteAcademyProject(project.id); nav("/academy"); }} aria-label="Abandon project">
          <Icon name="trash" size={16} />
        </button>
      </header>

      <div className="flex gap-1.5">
        {template.checkpoints.map((cp, i) => (
          <div key={cp.id} className={`h-1.5 flex-1 rounded-full ${project.completedCheckpointIds.includes(cp.id) ? "bg-accent" : i === index ? "bg-accent/40" : "bg-line"}`} />
        ))}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto">
        {template.checkpoints.map((cp, i) => (
          <button
            key={cp.id}
            onClick={() => goTo(i)}
            className={i === index ? "chip-active shrink-0" : project.completedCheckpointIds.includes(cp.id) ? "chip shrink-0" : "chip shrink-0 opacity-60"}
          >
            {project.completedCheckpointIds.includes(cp.id) && <Icon name="check" size={12} />} {i + 1}. {cp.title}
          </button>
        ))}
      </div>

      <div className="card p-4">
        <p className="mb-2 font-display text-base font-bold text-ink">{checkpoint.title}</p>
        <p className="text-sm leading-relaxed text-ink-soft">{checkpoint.instructions}</p>
      </div>

      <textarea
        className="textarea min-h-[180px]"
        placeholder={checkpoint.deliverableHint}
        value={submission}
        onChange={(e) => setSubmission(e.target.value)}
      />

      {checkpoint.rubric.length > 0 && (
        <div className="card-flat space-y-2 p-3.5">
          <p className="text-xs font-bold uppercase tracking-wide text-ink-faint">Self-check</p>
          {checkpoint.rubric.map((item, i) => {
            const key = `${checkpoint.id}-${i}`;
            return (
              <label key={key} className="flex items-start gap-2 text-sm text-ink">
                <input type="checkbox" className="mt-0.5" checked={!!checkedBack[key]} onChange={(e) => setCheckedBack((c) => ({ ...c, [key]: e.target.checked }))} />
                {item}
              </label>
            );
          })}
        </div>
      )}

      <div className="flex gap-2">
        {(template.track === "coding" || template.track === "writing") && (
          <button className="btn-secondary flex-1" onClick={getFeedback}>
            <Icon name="target" size={15} /> Check my work
          </button>
        )}
        <button className="btn-secondary flex-1" onClick={askTutorToReview}>
          <Icon name="sparkle" size={15} /> Ask tutor to review
        </button>
      </div>

      {feedback && (
        <div className="card-flat space-y-1.5 p-3.5">
          {feedback.map((f, i) => (
            <p key={i} className="text-sm text-ink-soft">• {f}</p>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <button className="btn-secondary" disabled={index === 0} onClick={() => goTo(index - 1)}>
          <Icon name="chevron-left" size={15} /> Back
        </button>
        <button className="btn-primary flex-1" onClick={markComplete}>
          {project.completedCheckpointIds.includes(checkpoint.id) ? "Next checkpoint" : "Mark complete & continue"}
        </button>
      </div>
    </div>
  );
}
