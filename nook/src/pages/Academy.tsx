import { useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { Icon } from "../components/Icon";
import { PROJECT_TEMPLATES, TRACK_LABELS, type ProjectTrack } from "../academy";

const TRACKS: ProjectTrack[] = ["coding", "science", "math", "writing", "creative"];

export default function Academy() {
  const nav = useNavigate();
  const academyProjects = useStore((s) => s.academyProjects);
  const startAcademyProject = useStore((s) => s.startAcademyProject);

  const inProgress = academyProjects.filter((p) => {
    const t = PROJECT_TEMPLATES.find((t) => t.id === p.templateId);
    return t && p.completedCheckpointIds.length < t.checkpoints.length;
  });

  function start(templateId: string) {
    const id = startAcademyProject(templateId);
    nav(`/academy/${id}`);
  }

  return (
    <div className="flex flex-col gap-5 px-4 py-5">
      <header>
        <h1 className="font-display text-lg font-bold text-ink">Build Anything Academy</h1>
        <p className="text-xs text-ink-soft">Real guided projects with checkpoints and honest feedback — not fake buttons.</p>
      </header>

      {inProgress.length > 0 && (
        <div className="space-y-2">
          <h2 className="font-display text-sm font-bold text-ink">Continue</h2>
          {inProgress.map((p) => {
            const t = PROJECT_TEMPLATES.find((t) => t.id === p.templateId)!;
            return (
              <button key={p.id} className="card press flex w-full items-center gap-3 p-3.5 text-left" onClick={() => nav(`/academy/${p.id}`)}>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent-soft text-xl">{t.emoji}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-bold text-ink">{t.title}</p>
                  <p className="text-xs text-ink-faint">
                    Checkpoint {p.completedCheckpointIds.length + 1} of {t.checkpoints.length}
                  </p>
                </div>
                <Icon name="chevron-right" size={16} className="text-ink-faint" />
              </button>
            );
          })}
        </div>
      )}

      {TRACKS.map((track) => (
        <div key={track} className="space-y-2">
          <h2 className="font-display text-sm font-bold text-ink">{TRACK_LABELS[track]}</h2>
          {PROJECT_TEMPLATES.filter((t) => t.track === track).map((t) => (
            <button key={t.id} className="card press flex w-full items-center gap-3 p-3.5 text-left" onClick={() => start(t.id)}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent-soft text-xl">{t.emoji}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-sm font-bold text-ink">{t.title}</p>
                <p className="text-xs text-ink-soft">{t.blurb}</p>
                <p className="mt-0.5 text-[11px] text-ink-faint">
                  {t.checkpoints.length} checkpoints · ~{t.estMinutes} min
                </p>
              </div>
              <Icon name="chevron-right" size={16} className="text-ink-faint" />
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
