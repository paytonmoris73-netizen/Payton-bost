import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { Icon } from "../components/Icon";
import { Scene3D } from "../components/Scene3D";
import { LAB_SCENES } from "../labs3d";

export default function Lab3D() {
  const nav = useNavigate();
  const createConversation = useStore((s) => s.createConversation);
  const addMessage = useStore((s) => s.addMessage);
  const [sceneId, setSceneId] = useState<string | null>(null);
  const [selected, setSelected] = useState<{ label: string; description: string } | null>(null);

  const scene = sceneId ? LAB_SCENES.find((s) => s.id === sceneId) : null;

  function askTutor() {
    if (!scene || !selected) return;
    const convoId = createConversation(scene.subjectId, selected.label);
    addMessage(convoId, { role: "user", text: `Tell me more about ${selected.label} (from the 3D ${scene.title} lab).` });
    nav(`/learn/${convoId}`);
  }

  if (!scene) {
    return (
      <div className="flex flex-col gap-4 px-4 py-5">
        <header>
          <h1 className="font-display text-lg font-bold text-ink">3D Learning Lab</h1>
          <p className="text-xs text-ink-soft">Interactive models you can rotate, zoom, and tap to explore.</p>
        </header>
        <div className="grid grid-cols-1 gap-3">
          {LAB_SCENES.map((s) => (
            <button key={s.id} className="card press flex items-center gap-3 p-4 text-left" onClick={() => setSceneId(s.id)}>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-2xl">{s.emoji}</span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-bold text-ink">{s.title}</p>
                <p className="text-xs text-ink-soft">{s.blurb}</p>
              </div>
              <Icon name="chevron-right" size={16} className="text-ink-faint" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col md:h-auto">
      <header className="flex items-center gap-2 border-b border-line px-3 py-3">
        <button className="icon-btn" onClick={() => { setSceneId(null); setSelected(null); }} aria-label="Back to labs">
          <Icon name="arrow-left" size={18} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-bold text-ink">{scene.title}</p>
          <p className="truncate text-[11px] text-ink-faint">{scene.note}</p>
        </div>
      </header>

      <div className="relative h-[360px] shrink-0 bg-surface-2">
        <Scene3D objects={scene.objects} onSelectHotspot={(_objId, hotspotId) => {
          const hotspot = scene.objects.flatMap((o) => o.hotspots ?? []).find((h) => h.id === hotspotId);
          if (hotspot) setSelected({ label: hotspot.label, description: hotspot.description });
        }} />
        <p className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-ink/70 px-3 py-1 text-[11px] text-white">
          Drag to rotate · pinch/scroll to zoom · tap a dot to learn more
        </p>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {selected ? (
          <div className="card space-y-2 p-4">
            <p className="font-display text-base font-bold text-ink">{selected.label}</p>
            <p className="text-sm leading-relaxed text-ink-soft">{selected.description}</p>
            <button className="btn-secondary mt-1 w-full" onClick={askTutor}>
              <Icon name="sparkle" size={15} /> Ask the tutor more about this
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 pt-6 text-center text-ink-soft">
            <Icon name="target" size={24} className="text-accent" />
            <p className="max-w-xs text-sm">Tap one of the glowing dots on the model to see what it is.</p>
          </div>
        )}
      </div>
    </div>
  );
}
