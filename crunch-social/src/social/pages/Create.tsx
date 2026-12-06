/* Create Center: one studio for Shorts, long-form videos and posts. Files are processed and saved as soon as you
   pick them (with real progress and retry), so publishing is instant and drafts keep their media. */
import { CrunchLink } from "../crunch";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { CREATORS, INGREDIENTS } from "../../data";
import { matchScore } from "../../engine";
import { Picks, Segmented, Select } from "../../glass";
import { G, Icon } from "../../icons";
import { deleteMedia, useMediaUrl } from "../../media";
import { uid, useCatalogue, useIngredients, useMe, useStore } from "../../store";
import type { Chapter, Draft, Post, PostType, Recipe, Visibility } from "../../types";
import { Empty, PageHeader, StarPicker, ask, toast } from "../../ui";
import { fmtDuration, parseChapters, POST_CATEGORIES, SHORT_CATS, srtToVtt, ago, VIDEO_CATEGORIES } from "../core";
import { captureFrame, checkLong, checkShort, imageToBlob, MAX_IMAGES, MAX_LONG_MB, MAX_SHORT_SECONDS, mediaId, readWithProgress, shortInfo, store } from "../media";
import { StoredImg } from "../kit";
import { useCommunities } from "./Communities";
import { isMinor } from "../slice";

type Kind = "short" | "video" | "post";
interface Up { id: string; kind: "image" | "video"; seconds?: number; w?: number; h?: number }
interface InlineRecipe { title: string; prep: number; cook: number; servings: number; ingredients: string; steps: string; serving: string; equipment: string; calories: string; protein: string; carbs: string; fat: string }
interface Form {
  media?: Up; images: { id: string; caption: string }[]; thumb?: string; coverAt: number; trim: { start: number; end: number };
  overlay: string; overlayY: number; title: string; text: string; tags: string[]; ingredients: string[]; category: string;
  recipeMode: "none" | "link" | "write" | "combo"; recipeId: string; recipe: InlineRecipe; comboId: string;
  chapters: Chapter[]; captionsId?: string; equipment: string[];
  postType: PostType; poll: string[]; pollDays: number; rating: number;
  visibility: Visibility; commentMode: "everyone" | "followers" | "off"; audience: "everyone" | "adults"; communityId: string;
}
const blankRecipe: InlineRecipe = { title: "", prep: 10, cook: 15, servings: 2, ingredients: "", steps: "", serving: "", equipment: "", calories: "", protein: "", carbs: "", fat: "" };
const blank = (kind: Kind, community = "", type?: string): Form => ({
  images: [], coverAt: 0, trim: { start: 0, end: 0 }, overlay: "", overlayY: 0.18, title: "", text: "", tags: [], ingredients: [], category: kind === "video" ? "Cooking tutorial" : "",
  recipeMode: "none", recipeId: "", recipe: { ...blankRecipe }, comboId: "", chapters: [], equipment: [],
  postType: (type as PostType) || "photo", poll: ["", ""], pollDays: 3, rating: 0, visibility: "public", commentMode: "everyone", audience: "everyone", communityId: community,
});
const STEPS: Record<Kind, string[]> = { short: ["Video", "Details", "Recipe", "Publish"], video: ["Upload", "Details", "Recipe & chapters", "Publish"], post: ["Content", "Details", "Recipe", "Publish"] };
const TITLES: Record<Kind, string> = { short: "Create a Short", video: "Upload a video", post: "Create a post" };
const POST_TYPES: { value: PostType; label: string }[] = [{ value: "photo", label: "📸 Photos" }, { value: "text", label: "✍️ Text" }, { value: "recipe", label: "📝 Recipe" }, { value: "combo", label: "🧪 Combo" }, { value: "review", label: "⭐ Review" }, { value: "progress", label: "⏳ Progress" }, { value: "question", label: "❓ Question" }, { value: "poll", label: "📊 Poll" }, { value: "tip", label: "💡 Tip" }];

/* ---------- uploads with progress ---------- */
type Job = { name: string; phase: "reading" | "checking" | "saving" | "error"; p: number; error?: string; file: File } | null;
function useUploader() {
  const [job, setJob] = useState<Job>(null); const ctl = useRef<AbortController | null>(null);
  const run = async <T,>(file: File, work: (blob: Blob) => Promise<T>): Promise<T | null> => {
    ctl.current?.abort(); const c = new AbortController(); ctl.current = c;
    setJob({ name: file.name, phase: "reading", p: 0, file });
    try {
      const blob = await readWithProgress(file, (p) => setJob((j) => (j ? { ...j, p } : j)), c.signal);
      setJob((j) => (j ? { ...j, phase: "checking", p: 1 } : j));
      const out = await work(blob); if (c.signal.aborted) return null;
      setJob(null); return out;
    } catch (e) {
      if ((e as Error).name === "AbortError") { setJob(null); return null; }
      setJob((j) => (j ? { ...j, phase: "error", error: (e as Error).message } : j)); return null;
    }
  };
  return { job, setJob, run, cancel: () => { ctl.current?.abort(); setJob(null); } };
}
function UploadBar({ job, onRetry, onCancel }: { job: NonNullable<Job>; onRetry: () => void; onCancel: () => void }) {
  const label = { reading: "Uploading", checking: "Processing", saving: "Saving", error: "Upload failed" }[job.phase];
  return (
    <div className="rise-in rounded-[1.2rem] tile p-4" role="status" aria-live="polite">
      <div className="flex items-center justify-between gap-3 text-sm"><b className="truncate">{label} · {job.name}</b><span className="tabular-nums text-brown">{job.phase === "error" ? "" : job.phase === "reading" ? `${Math.round(job.p * 100)}%` : "…"}</span></div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-charcoal/10"><div className={`h-full rounded-full transition-[width] duration-300 ${job.phase === "error" ? "bg-[#c0573c]" : "bg-orange"} ${job.phase === "checking" ? "upload-indeterminate" : ""}`} style={{ width: `${job.phase === "error" ? 100 : job.p * 100}%` }} /></div>
      {job.phase === "error" ? <div className="mt-2 flex flex-wrap items-center gap-2"><p className="flex-1 text-xs text-[#b4452c]">{job.error}</p><button type="button" className="btn-dark !px-3 !py-1.5 !text-xs" onClick={onRetry}>Retry</button><button type="button" className="btn-ghost !px-3 !py-1.5 !text-xs" onClick={onCancel}>Choose another</button></div>
        : <button type="button" className="mt-2 text-xs font-semibold text-brown underline" onClick={onCancel}>Cancel</button>}
    </div>
  );
}

/* ---------- recorder (Shorts) ---------- */
function Recorder({ onDone, onClose }: { onDone: (f: File) => void; onClose: () => void }) {
  const vid = useRef<HTMLVideoElement>(null); const rec = useRef<MediaRecorder | null>(null); const chunks = useRef<Blob[]>([]); const stream = useRef<MediaStream | null>(null);
  const [face, setFace] = useState<"user" | "environment">("environment"); const [err, setErr] = useState(""); const [on, setOn] = useState(false); const [sec, setSec] = useState(0);
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        stream.current?.getTracks().forEach((t) => t.stop());
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: face, width: { ideal: 1080 }, height: { ideal: 1920 } }, audio: true });
        if (!live) { s.getTracks().forEach((t) => t.stop()); return; }
        stream.current = s; if (vid.current) { vid.current.srcObject = s; vid.current.play().catch(() => undefined); } setErr("");
      } catch { setErr("Camera unavailable. Allow camera and microphone access in your browser, or upload a video instead."); }
    })();
    return () => { live = false; };
  }, [face]);
  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);
  useEffect(() => { if (!on) return; const t = setInterval(() => setSec((s) => { if (s + 1 >= MAX_SHORT_SECONDS) stop(); return s + 1; }), 1000); return () => clearInterval(t); }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  const start = () => {
    if (!stream.current || typeof MediaRecorder === "undefined") return setErr("Recording isn't supported in this browser. Upload a video instead.");
    const type = ["video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((t) => MediaRecorder.isTypeSupported?.(t)) ?? "";
    const r = new MediaRecorder(stream.current, type ? { mimeType: type } : undefined); chunks.current = [];
    r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
    r.onstop = () => { const base = (r.mimeType || "video/webm").split(";")[0]; const f = new File(chunks.current, `short-${Date.now()}.${base.includes("mp4") ? "mp4" : "webm"}`, { type: base }); stream.current?.getTracks().forEach((t) => t.stop()); onDone(f); };
    rec.current = r; r.start(250); setSec(0); setOn(true);
  };
  const stop = () => { if (rec.current?.state === "recording") rec.current.stop(); setOn(false); };
  return (
    <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#0c0906] p-4 text-[#fff]" role="dialog" aria-modal="true" aria-label="Record a Short">
      <div className="relative aspect-[9/16] h-[min(78vh,760px)] max-w-full overflow-hidden rounded-[1.75rem] bg-[#1a1512]">
        <video ref={vid} className={`h-full w-full object-cover ${face === "user" ? "-scale-x-100" : ""}`} muted playsInline />
        {err && <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm">{err}</p>}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3"><button type="button" onClick={() => { stop(); stream.current?.getTracks().forEach((t) => t.stop()); onClose(); }} className="press grid h-10 w-10 place-items-center rounded-full bg-[#000]/40" aria-label="Close camera"><G g="✕" size={15} /></button>
          <span className={`rounded-full px-3 py-1 text-sm font-bold tabular-nums ${on ? "bg-[#d9442b]" : "bg-[#000]/40"}`}>{fmtDuration(sec)} / {fmtDuration(MAX_SHORT_SECONDS)}</span>
          <button type="button" disabled={on} onClick={() => setFace(face === "user" ? "environment" : "user")} className="press grid h-10 w-10 place-items-center rounded-full bg-[#000]/40 disabled:opacity-40" aria-label="Flip camera"><Icon n="history" size={18} /></button></div>
        {on && <div className="absolute inset-x-0 bottom-0 h-1 bg-[#fff]/20"><div className="h-full bg-[#d9442b] transition-[width] duration-1000 ease-linear" style={{ width: `${(sec / MAX_SHORT_SECONDS) * 100}%` }} /></div>}
      </div>
      <button type="button" onClick={on ? stop : start} disabled={!!err} className="press mt-5 grid h-[4.5rem] w-[4.5rem] place-items-center rounded-full border-4 border-[#fff] disabled:opacity-40" aria-label={on ? "Stop recording" : "Start recording"}><span className={`block bg-[#d9442b] transition-all duration-300 ${on ? "h-7 w-7 rounded-md" : "h-14 w-14 rounded-full"}`} /></button>
    </div>
  );
}

/* ---------- small inputs ---------- */
function TagInput({ value, onChange, placeholder, label, max = 12 }: { value: string[]; onChange: (v: string[]) => void; placeholder: string; label: string; max?: number }) {
  const [t, setT] = useState("");
  const add = (raw: string) => { const x = raw.replace(/^#/, "").toLowerCase().replace(/[^\p{L}\p{N}_]/gu, "").slice(0, 30); if (x.length >= 2 && !value.includes(x) && value.length < max) onChange([...value, x]); setT(""); };
  return (
    <div><span className="label">{label}</span>
      <div className="input flex flex-wrap items-center gap-1.5 !py-2">{value.map((x) => <button key={x} type="button" className="chip bg-orange-light" onClick={() => onChange(value.filter((y) => y !== x))} aria-label={`Remove ${x}`}>#{x} <G g="✕" /></button>)}
        <input className="min-w-[8rem] flex-1 bg-transparent outline-none" value={t} placeholder={value.length ? "" : placeholder} aria-label={label} onChange={(e) => { if (/[,\s]$/.test(e.target.value)) add(e.target.value); else setT(e.target.value); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(t); } if (e.key === "Backspace" && !t && value.length) onChange(value.slice(0, -1)); }} onBlur={() => t && add(t)} /></div>
      <p className="mt-1 text-[11px] text-brown">{value.length}/{max} · press Enter or comma to add</p>
    </div>
  );
}
function IngredientInput({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const ings = useIngredients(); const [q, setQ] = useState("");
  const sugg = q.trim() ? ings.filter((i) => !value.includes(i.name) && matchScore(q, i.name) > 0).slice(0, 6) : [];
  return (
    <div><span className="label">Tagged ingredients</span>
      <div className="mb-1 flex flex-wrap gap-1.5">{value.map((p) => <button key={p} type="button" className="chip bg-orange-light" onClick={() => onChange(value.filter((x) => x !== p))}>{p} <G g="✕" /></button>)}</div>
      <input className="input" placeholder="Search ingredients (viewers can grab them for their list)…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tag ingredients" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (sugg[0]) { onChange([...value, sugg[0].name]); setQ(""); } else if (q.trim().length > 1) { onChange([...value, q.trim().slice(0, 40)]); setQ(""); } } }} />
      <div className="mt-1 flex flex-wrap gap-1.5">{sugg.map((i) => <button key={i.id} type="button" className="chip" onClick={() => { onChange([...value, i.name]); setQ(""); }}><G g="＋" /> {i.emoji} {i.name}</button>)}{q.trim().length > 1 && !sugg.some((s) => s.name.toLowerCase() === q.trim().toLowerCase()) && <button type="button" className="chip" onClick={() => { onChange([...value, q.trim().slice(0, 40)]); setQ(""); }}><G g="＋" /> Add “{q.trim()}”</button>}</div>
    </div>
  );
}
function MentionPicker({ onPick }: { onPick: (handle: string) => void }) {
  const me = useMe()!; const accounts = useStore((s) => s.accounts); const [q, setQ] = useState("");
  const people = q.trim() ? [...accounts.filter((a) => a.id !== me.id).map((a) => ({ h: a.handle, n: a.name, e: a.emoji })), ...CREATORS.map((c) => ({ h: c.handle, n: c.name, e: c.emoji }))].filter((p) => (p.n + p.h).toLowerCase().includes(q.toLowerCase())).slice(0, 5) : [];
  return <div><span className="label">Tag people</span><input className="input" placeholder="Search people to @mention…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tag people" /><div className="mt-1 flex flex-wrap gap-1.5">{people.map((p) => <button key={p.h} type="button" className="chip" onClick={() => { onPick(p.h); setQ(""); }}>{p.e} {p.n} <span className="text-brown">{p.h}</span></button>)}</div></div>;
}
const Field = ({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) => <label className="block"><span className="label">{label}</span>{children}{hint && <span className="mt-1 block text-[11px] text-brown">{hint}</span>}</label>;

/* ---------- page ---------- */
export default function Create() {
  const { kind: kindParam } = useParams(); const [sp] = useSearchParams(); const nav = useNavigate();
  if (kindParam === "drafts") return <Drafts />;
  const kind = (["short", "video", "post"].includes(kindParam ?? "") ? kindParam : "post") as Kind;
  return <Studio key={kind + (sp.get("draft") ?? "")} kind={kind} draftId={sp.get("draft") ?? undefined} community={sp.get("community") ?? ""} type={sp.get("type") ?? undefined} onDone={(to) => nav(to, { replace: true })} />;
}

function Studio({ kind, draftId, community, type, onDone }: { kind: Kind; draftId?: string; community: string; type?: string; onDone: (to: string) => void }) {
  const me = useMe()!; const cat = useCatalogue(); const combos = useStore((s) => s.combos); const publish = useStore((s) => s.publish); const upsertRecipe = useStore((s) => s.upsertRecipe);
  const saveDraft = useStore((s) => s.saveDraft); const drafts = useStore((s) => s.drafts); const members = useStore((s) => s.communityMembers);
  const communities = useCommunities(); const myComms = communities.filter((c) => (members[c.id] ?? []).includes(me.id) || c.moderators.includes(me.id));
  const draft = draftId ? drafts.find((d) => d.id === draftId) : undefined;
  const [f, setF] = useState<Form>(() => (draft ? { ...blank(kind), ...(draft.data as unknown as Form) } : blank(kind, community, type)));
  const [step, setStep] = useState(0); const [busy, setBusy] = useState(false); const [rules, setRules] = useState(!!draft); const [recording, setRecording] = useState(false);
  const id = useRef(draft?.id ?? "d_" + uid()); const kept = useRef(false); const created = useRef<string[]>([]);
  const up = useUploader(); const thumbUp = useUploader(); const fileRef = useRef<HTMLInputElement>(null); const thumbRef = useRef<HTMLInputElement>(null); const capRef = useRef<HTMLInputElement>(null);
  const set = (p: Partial<Form>) => setF((x) => ({ ...x, ...p }));
  const mine = cat.filter((r) => r.creatorId === me.id && r.status !== "removed");
  const mediaUrl = useMediaUrl(f.media?.id); const thumbUrl = useMediaUrl(f.thumb);

  // remove files you uploaded and then abandoned (not published, not in a draft)
  useEffect(() => () => { if (!kept.current) created.current.forEach((m) => deleteMedia(m)); }, []);
  const track = (m: string) => { created.current.push(m); return m; };
  const mediaIds = () => [f.media?.id, f.thumb, f.captionsId, ...f.images.map((i) => i.id)].filter(Boolean) as string[];

  const pickMain = async (file?: File) => {
    if (!file) return;
    if (kind === "post") return addImages([file]);
    const out = await up.run(file, async (blob) => {
      if (blob.type.startsWith("video/")) {
        const info = kind === "short" ? await checkShort(file).then(() => shortInfo(blob)) : await checkLong(file);
        const vid = track(mediaId()); await store(vid, blob);
        let thumb: string | undefined;
        try { const fr = await captureFrame(blob, Math.min(info.seconds * 0.1, 3)); thumb = track(mediaId()); await store(thumb, fr); } catch { /* keep going without auto thumbnail */ }
        return { media: { id: vid, kind: "video" as const, seconds: info.seconds, w: info.width, h: info.height }, thumb, end: info.seconds };
      }
      if (kind === "video") throw new Error("Choose a video file for a long-form upload.");
      const img = await imageToBlob(file, 1600); const mid = track(mediaId()); await store(mid, img);
      return { media: { id: mid, kind: "image" as const }, thumb: undefined, end: 0 };
    });
    if (out) { set({ media: out.media, thumb: out.thumb, trim: { start: 0, end: out.end }, coverAt: Math.min(out.end * 0.1, 3) }); toast(out.media.kind === "video" ? `Video ready · ${fmtDuration(out.media.seconds ?? 0)}` : "Photo ready"); }
  };
  const addImages = async (files: File[]) => {
    const room = MAX_IMAGES - f.images.length; if (room <= 0) return toast(`Up to ${MAX_IMAGES} photos per post.`, "err");
    for (const file of files.slice(0, room)) {
      const out = await up.run(file, async () => { const b = await imageToBlob(file, 1600); const m = track(mediaId()); await store(m, b); return m; });
      if (out) setF((x) => ({ ...x, images: [...x.images, { id: out, caption: "" }], postType: x.postType === "text" ? "photo" : x.postType }));
    }
  };
  const pickThumb = async (file?: File) => {
    if (!file) return;
    const out = await thumbUp.run(file, async () => { const b = await imageToBlob(file, 1280); const m = track(mediaId()); await store(m, b); return m; });
    if (out) { set({ thumb: out }); toast("Custom thumbnail set"); }
  };
  const grabCover = async () => {
    if (!f.media || f.media.kind !== "video") return;
    const res = await fetch(mediaUrl!).then((r) => r.blob()).catch(() => null); if (!res) return toast("Couldn't read the video.", "err");
    try { const fr = await captureFrame(res, f.coverAt); const m = track(mediaId()); await store(m, fr); set({ thumb: m }); toast(`Cover set from ${fmtDuration(f.coverAt)}`); } catch (e) { toast((e as Error).message, "err"); }
  };
  const pickCaptions = async (file?: File) => {
    if (!file) return; if (file.size > 2e6) return toast("Caption files should be under 2 MB.", "err");
    const txt = srtToVtt(await file.text()); if (!/-->/.test(txt)) return toast("That doesn't look like a .vtt or .srt caption file.", "err");
    const m = track(mediaId()); await store(m, new Blob([txt], { type: "text/vtt" })); set({ captionsId: m }); toast("Captions added");
  };

  const durOK = kind !== "short" || !f.media?.seconds || f.trim.end - f.trim.start <= MAX_SHORT_SECONDS + 0.5;
  const problems = (): string | null => {
    if (kind === "short" && !f.media) return "Record or upload your Short first.";
    if (kind === "video" && (!f.media || f.media.kind !== "video")) return "Upload your video first.";
    if (kind === "video" && f.title.trim().length < 3) return "Give your video a title.";
    if (kind === "post" && f.postType === "poll" && f.poll.filter((o) => o.trim()).length < 2) return "Polls need at least two options.";
    if (kind === "post" && (f.postType === "photo" || f.postType === "progress") && !f.images.length) return "Add at least one photo, or choose Text.";
    if (kind === "post" && f.postType === "combo" && f.recipeMode !== "combo" && f.ingredients.length < 2) return "Pick a saved combination or tag at least two ingredients.";
    if ((f.text + f.title).trim().length < 3) return kind === "video" ? "Add a short description." : "Write a caption first.";
    if (f.recipeMode === "write" && (f.recipe.title.trim().length < 3 || !f.recipe.ingredients.trim() || !f.recipe.steps.trim())) return "Finish the recipe (title, ingredients and steps) or choose no recipe.";
    if (f.recipeMode === "link" && !f.recipeId) return "Choose which recipe to attach.";
    if (!durOK) return `Trim your Short to ${MAX_SHORT_SECONDS} seconds or less.`;
    return null;
  };

  const buildRecipe = (): Recipe => {
    const r = f.recipe; const lines = r.ingredients.split("\n").map((l) => l.trim()).filter(Boolean);
    const ingredients = lines.map((l) => { const m = /^([\d./½¼¾]+\s*(?:g|kg|ml|l|cup|cups|tbsp|tsp|oz|lb|pinch|clove|cloves|piece|pieces)?)\s+(.+)$/i.exec(l); return m ? { amount: m[1], name: m[2] } : { amount: "to taste", name: l }; });
    const allergens = [...new Set(ingredients.flatMap((i) => INGREDIENTS.find((x) => i.name.toLowerCase().includes(x.name.toLowerCase()))?.allergens ?? []))];
    const n = (s: string) => Math.max(0, Math.round(Number(s) || 0));
    const emoji = INGREDIENTS.find((x) => ingredients.some((i) => i.name.toLowerCase().includes(x.name.toLowerCase())))?.emoji ?? "🍽️";
    return {
      id: "my_" + uid(), title: r.title.trim().slice(0, 80), description: (r.serving ? `Serving suggestion: ${r.serving}. ` : "") + (f.text || f.title).slice(0, 220), emoji, hue: (emoji.codePointAt(0) ?? 30) % 360,
      creatorId: me.id, ingredients, steps: r.steps.split("\n").map((t) => t.trim()).filter(Boolean).map((text) => ({ text })), prepMin: n(String(r.prep)), cookMin: n(String(r.cook)), servings: Math.max(1, n(String(r.servings))),
      difficulty: lines.length <= 5 ? "Easy" : lines.length <= 10 ? "Medium" : "Hard", cuisine: "Global", meal: f.category === "Desserts" ? "Dessert" : f.category === "Breakfast" ? "Breakfast" : "Dinner",
      categories: [f.category].filter(Boolean), diet: [], price: 0, rating: 0, reviews: 0, sales: 0, views: 0,
      nutrition: { calories: n(r.calories), protein: n(r.protein), carbs: n(r.carbs), fat: n(r.fat), fiber: 0, sugar: 0, sodium: 0 }, allergens,
      equipment: r.equipment.split(",").map((x) => x.trim()).filter(Boolean), substitutions: [], storage: "", status: "published", createdAt: new Date().toISOString(),
    };
  };

  const doPublish = async () => {
    const why = problems(); if (why) return toast(why, "err");
    setBusy(true);
    let recipeId = f.recipeMode === "link" ? f.recipeId : undefined;
    if (f.recipeMode === "write") {
      const r = buildRecipe(); const out = upsertRecipe(r);
      if (out.result === "blocked") { setBusy(false); return toast(out.message, "err"); }
      recipeId = r.id; if (out.result === "review") toast("Your recipe is waiting for a quick safety check before others can see it.");
    }
    const combo = f.recipeMode === "combo" ? combos.find((c) => c.id === f.comboId) : undefined;
    const pt: PostType | undefined = kind === "post" ? (f.postType === "photo" && f.images.length > 1 ? "carousel" : f.postType) : undefined;
    const emoji = combo ? INGREDIENTS.find((i) => i.id === combo.items[0]?.id)?.emoji ?? "🧪" : INGREDIENTS.find((i) => f.ingredients.includes(i.name))?.emoji ?? ({ question: "❓", poll: "📊", tip: "💡", review: "⭐" } as Record<string, string>)[pt ?? ""] ?? "🍽️";
    const days = Math.max(1, f.pollDays);
    const res = publish({
      kind, postType: pt, title: f.title.trim() || undefined, text: f.text.trim().slice(0, kind === "video" ? 5000 : 2200), emoji, hue: (emoji.codePointAt(0) ?? 30) % 360,
      ingredients: combo ? combo.items.map((i) => INGREDIENTS.find((x) => x.id === i.id)?.name ?? i.id) : f.ingredients, recipeId,
      media: kind === "post" ? undefined : f.media ? { kind: f.media.kind, id: f.media.id } : undefined,
      images: kind === "post" && f.images.length ? f.images.map((i) => ({ id: i.id, caption: i.caption.trim() || undefined })) : undefined,
      thumb: f.thumb, duration: f.media?.seconds ? (kind === "short" && f.trim.end ? f.trim.end - f.trim.start : f.media.seconds) : undefined,
      trim: kind === "short" && f.media?.seconds && (f.trim.start > 0 || (f.trim.end && f.trim.end < f.media.seconds - 0.2)) ? f.trim : undefined,
      chapters: kind === "video" && f.chapters.length >= 2 ? f.chapters : undefined, captionsId: f.captionsId,
      overlay: kind === "short" && f.overlay.trim() ? { text: f.overlay.trim().slice(0, 80), y: f.overlayY } : undefined,
      hashtags: f.tags, category: f.category || undefined, tags: kind === "short" && f.category ? [f.category.toLowerCase()] : undefined,
      visibility: f.visibility, commentMode: f.commentMode, audience: f.audience, communityId: f.communityId || undefined,
      poll: pt === "poll" ? { q: f.title.trim() || f.text.trim().slice(0, 120), options: f.poll.filter((o) => o.trim()).map((o, i) => ({ id: String.fromCharCode(97 + i), text: o.trim().slice(0, 60), votes: 0 })), endsAt: new Date(Date.now() + days * 864e5).toISOString() } : undefined,
      rating: f.rating || undefined, comboIngredients: combo ? combo.items.map((i) => i.id) : undefined, equipment: f.equipment.length ? f.equipment : undefined,
    });
    setBusy(false);
    if (res.result === "blocked") return toast(res.message, "err");
    kept.current = true; if (draft) deleteDraftKeepMedia(draft.id);
    toast(res.result === "review" ? res.message : kind === "short" ? "Your Short is live" : kind === "video" ? "Your video is live" : "Posted");
    onDone(res.result === "review" || !res.id ? `/u/${me.id}` : kind === "video" ? `/watch/${res.id}` : kind === "short" ? `/shorts?p=${res.id}` : `/p/${res.id}`);
  };
  const deleteDraftKeepMedia = (did: string) => useStore.setState((s) => ({ drafts: s.drafts.filter((d) => d.id !== did) }));
  const doDraft = () => { kept.current = true; saveDraft({ id: id.current, kind, title: f.title || f.text.slice(0, 40) || TITLES[kind], data: { ...(f as unknown as Record<string, unknown>), mediaIds: mediaIds() } }); toast("Saved to drafts"); onDone("/create/drafts"); };

  const recipe = f.recipeMode === "link" ? cat.find((r) => r.id === f.recipeId) : undefined;
  const steps = STEPS[kind];
  const pane = (
    <div className="space-y-4">
      {step === 0 && <>
        {kind === "post" && <div><span className="label">What are you sharing?</span><Picks options={POST_TYPES} value={f.postType} onChange={(v: PostType) => set({ postType: v })} label="Post type" /></div>}
        {(kind !== "post" || ["photo", "progress", "review", "recipe", "combo", "tip"].includes(f.postType)) && !(kind !== "post" && f.media) && <>
          <label className="flex items-start gap-2 rounded-xl bg-orange-light/40 p-2.5 text-xs"><input type="checkbox" checked={rules} onChange={(e) => setRules(e.target.checked)} className="mt-0.5" /><span>My {kind === "post" ? "photos show" : "video shows"} <b>food or cooking</b>, it's mine or I have permission, and it has <b>no nudity, sexual, violent, gory or hateful content</b> and no people without their permission. Breaking this means a <b>permanent ban</b>.</span></label>
          <div className={`grid gap-3 ${kind === "short" ? "sm:grid-cols-2" : ""}`}>
            <button type="button" onClick={() => (rules ? fileRef.current?.click() : toast("Tick the photo and video rules box first.", "err"))} className={`tile press flex flex-col items-center justify-center gap-2 rounded-[1.4rem] border-2 border-dashed border-orange/40 px-4 py-8 text-center ${rules ? "" : "opacity-50"}`}>
              <span className="grid h-14 w-14 place-items-center rounded-full accent-fill"><Icon n={kind === "post" ? "image" : "video"} size={24} /></span>
              <b>{kind === "post" ? (f.images.length ? "Add more photos" : "Add photos") : kind === "short" ? "Upload from device" : "Choose a video file"}</b>
              <span className="text-xs text-brown">{kind === "short" ? `Vertical 9:16 works best · up to ${MAX_SHORT_SECONDS} s (trim longer clips)` : kind === "video" ? `MP4, WebM or MOV · up to ${MAX_LONG_MB} MB and 3 hours` : `JPG, PNG or WebP · up to ${MAX_IMAGES} photos`}</span>
            </button>
            {kind === "short" && <button type="button" onClick={() => (rules ? setRecording(true) : toast("Tick the photo and video rules box first.", "err"))} className={`tile press flex flex-col items-center justify-center gap-2 rounded-[1.4rem] px-4 py-8 text-center ${rules ? "" : "opacity-50"}`}><span className="grid h-14 w-14 place-items-center rounded-full bg-[#d9442b] text-[#fff]"><Icon n="record" size={24} fill /></span><b>Record with camera</b><span className="text-xs text-brown">Up to {MAX_SHORT_SECONDS} seconds</span></button>}
          </div>
          <input ref={fileRef} type="file" multiple={kind === "post"} accept={kind === "post" ? "image/jpeg,image/png,image/webp" : kind === "short" ? "video/mp4,video/webm,video/quicktime,image/jpeg,image/png,image/webp" : "video/mp4,video/webm,video/quicktime"} className="hidden" disabled={!rules} aria-label={kind === "post" ? "Add photos" : "Choose video"}
            onChange={(e) => { const fs = [...(e.target.files ?? [])]; e.target.value = ""; if (kind === "post") addImages(fs); else pickMain(fs[0]); }} />
        </>}
        {up.job && <UploadBar job={up.job} onRetry={() => (kind === "post" ? addImages([up.job!.file]) : pickMain(up.job!.file))} onCancel={up.cancel} />}
        {kind !== "post" && f.media && <MediaEditor kind={kind} f={f} set={set} url={mediaUrl} onReplace={() => { set({ media: undefined, thumb: undefined }); }} grabCover={grabCover} thumbUrl={thumbUrl} pickThumb={() => thumbRef.current?.click()} thumbJob={thumbUp.job} />}
        <input ref={thumbRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ""; pickThumb(x); }} aria-label="Upload custom thumbnail" />
        {kind === "post" && f.images.length > 0 && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{f.images.map((im, i) => (
          <div key={im.id} className="rise-in rounded-[1.2rem] tile p-2">
            <div className="relative aspect-square overflow-hidden rounded-[0.9rem]"><StoredImg id={im.id} className="h-full w-full" /><span className="absolute left-1.5 top-1.5 rounded-full glass-dark px-2 py-0.5 text-[10px] font-bold">{i + 1}</span>
              <button type="button" onClick={() => set({ images: f.images.filter((x) => x.id !== im.id) })} className="press absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full glass-dark" aria-label={`Remove photo ${i + 1}`}><G g="✕" size={12} /></button></div>
            <input className="input mt-2 !py-1.5 !text-xs" placeholder={f.postType === "progress" ? `Step ${i + 1}…` : "Caption (optional)"} value={im.caption} maxLength={120} onChange={(e) => set({ images: f.images.map((x) => (x.id === im.id ? { ...x, caption: e.target.value } : x)) })} aria-label={`Caption for photo ${i + 1}`} />
            <div className="mt-1.5 flex justify-between"><button type="button" disabled={i === 0} className="btn-ghost !h-8 !w-8 !p-0 disabled:opacity-30" onClick={() => { const a = [...f.images]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set({ images: a }); }} aria-label="Move left"><Icon n="back" size={14} /></button><button type="button" disabled={i === f.images.length - 1} className="btn-ghost !h-8 !w-8 !p-0 disabled:opacity-30" onClick={() => { const a = [...f.images]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; set({ images: a }); }} aria-label="Move right"><Icon n="back" size={14} className="rotate-180" /></button></div>
          </div>))}</div>}
        {kind === "post" && f.postType === "poll" && <div className="space-y-2 rounded-[1.2rem] tile p-4"><span className="label">Poll options</span>{f.poll.map((o, i) => <div key={i} className="flex gap-2"><input className="input" value={o} maxLength={60} placeholder={`Option ${i + 1}`} onChange={(e) => set({ poll: f.poll.map((x, j) => (j === i ? e.target.value : x)) })} aria-label={`Poll option ${i + 1}`} />{f.poll.length > 2 && <button type="button" className="btn-ghost !w-11 shrink-0 !p-0" onClick={() => set({ poll: f.poll.filter((_, j) => j !== i) })} aria-label="Remove option"><G g="✕" size={13} /></button>}</div>)}
          {f.poll.length < 4 && <button type="button" className="btn-ghost !py-2 !text-sm" onClick={() => set({ poll: [...f.poll, ""] })}><G g="＋" /> Add option</button>}
          <Select label="Poll length" value={String(f.pollDays)} onChange={(v) => set({ pollDays: Number(v) })} options={[{ value: "1", label: "1 day" }, { value: "3", label: "3 days" }, { value: "7", label: "1 week" }]} /></div>}
      </>}
      {step === 1 && <>
        {(kind === "video" || (kind === "post" && ["recipe", "review", "poll", "question", "progress"].includes(f.postType))) && <Field label={kind === "video" ? "Title" : f.postType === "poll" ? "Poll question" : f.postType === "review" ? "What are you reviewing?" : "Title (optional)"}><input className="input" value={f.title} onChange={(e) => set({ title: e.target.value })} maxLength={100} placeholder={kind === "video" ? "e.g. Silky carbonara without cream, step by step" : f.postType === "poll" ? "e.g. Best pasta shape for pesto?" : ""} /></Field>}
        <Field label={kind === "video" ? "Description" : kind === "short" ? "Caption" : f.postType === "question" ? "Your question" : "Caption"} hint={kind === "video" ? "Tip: lines like “0:00 Intro” and “2:15 Make the sauce” become chapters automatically. Use #tags and @mentions." : "Use #hashtags and @mentions."}>
          <textarea className="input" rows={kind === "video" ? 7 : 4} value={f.text} maxLength={kind === "video" ? 5000 : 2200} onChange={(e) => { const text = e.target.value; const ch = kind === "video" ? parseChapters(text) : []; set({ text, ...(ch.length && !f.chapters.length ? { chapters: ch } : {}) }); }} placeholder={kind === "short" ? "What's in this Short?" : f.postType === "question" ? "Ask the community for feedback, tips or ideas…" : "Tell people about it…"} />
        </Field>
        {kind === "short" && <div className="grid gap-3 sm:grid-cols-[1fr_auto]"><Field label="Text on video (optional)"><input className="input" value={f.overlay} onChange={(e) => set({ overlay: e.target.value })} maxLength={80} placeholder="e.g. 3-ingredient pasta 🍝" /></Field><div><span className="label">Position</span><Segmented size="sm" options={[{ value: "0.18", label: "Top" }, { value: "0.5", label: "Middle" }, { value: "0.72", label: "Bottom" }]} value={String(f.overlayY)} onChange={(v) => set({ overlayY: Number(v) })} /></div></div>}
        <TagInput label="Hashtags" value={f.tags} onChange={(tags) => set({ tags })} placeholder="pasta, weeknight, budget" />
        {kind !== "short" && <MentionPicker onPick={(h) => set({ text: (f.text.trimEnd() + " " + h + " ").trimStart() })} />}
        <IngredientInput value={f.ingredients} onChange={(ingredients) => set({ ingredients })} />
        {kind === "post" && ["review", "recipe", "photo", "progress", "combo"].includes(f.postType) && <div><span className="label">{f.postType === "review" ? "Your rating" : "Rate your own creation (optional)"}</span><StarPicker value={f.rating} onChange={(rating) => set({ rating: rating === f.rating ? 0 : rating })} /></div>}
        <Select label="Category" value={f.category} onChange={(category) => set({ category })} options={[{ value: "", label: "Choose a category" }, ...(kind === "video" ? VIDEO_CATEGORIES : kind === "short" ? SHORT_CATS.map((c) => c.label) : POST_CATEGORIES).map((c) => ({ value: c, label: c }))]} />
      </>}
      {step === 2 && <>
        <div><span className="label">Attach a recipe</span><Segmented options={[{ value: "none", label: "None" }, { value: "link", label: "My recipes" }, { value: "write", label: "Write one" }, { value: "combo", label: "Combination" }]} value={f.recipeMode} onChange={(v) => set({ recipeMode: v as Form["recipeMode"] })} /></div>
        {f.recipeMode === "link" && (mine.length ? <Select label="Recipe" value={f.recipeId} onChange={(recipeId) => set({ recipeId })} options={[{ value: "", label: "Choose one of your recipes" }, ...mine.map((r) => ({ value: r.id, label: `${r.emoji} ${r.title}${r.status !== "published" ? ` (${r.status})` : ""}` }))]} /> : <p className="rounded-[1.1rem] tile p-3 text-sm">You haven't published a recipe yet. <button type="button" className="font-semibold underline" onClick={() => set({ recipeMode: "write" })}>Write one here</button> or use the <CrunchLink to="/creator/new" className="font-semibold underline">full recipe editor</CrunchLink>.</p>)}
        {recipe && <p className="text-xs text-brown">Viewers get a “View Recipe” button with ingredients, steps, times and nutrition, and can save it to their cookbook.</p>}
        {f.recipeMode === "write" && <RecipeForm r={f.recipe} set={(p) => set({ recipe: { ...f.recipe, ...p } })} />}
        {f.recipeMode === "combo" && (combos.length ? <Select label="Food combination" value={f.comboId} onChange={(comboId) => set({ comboId })} options={[{ value: "", label: "Choose a saved combination" }, ...combos.map((c) => ({ value: c.id, label: c.name }))]} /> : <p className="rounded-[1.1rem] tile p-3 text-sm">No saved combinations yet. <CrunchLink to="/combiner" className="font-semibold underline">Open the Food Combiner</CrunchLink> to make one.</p>)}
        {kind === "video" && <div className="space-y-3 rounded-[1.2rem] tile p-4">
          <div className="flex items-center justify-between"><span className="label !mb-0">Chapters</span><button type="button" className="btn-ghost !px-3 !py-1.5 !text-xs" onClick={() => { const last = f.chapters.at(-1)?.t ?? -60; set({ chapters: [...f.chapters, { t: f.chapters.length ? Math.min(Math.round(f.media?.seconds ?? 0), last + 60) : 0, label: f.chapters.length ? "" : "Intro" }] }); }}><G g="＋" /> Add chapter</button></div>
          {f.chapters.length === 0 && <p className="text-xs text-brown">Optional. The first chapter starts at 0:00. Viewers see chapter markers on the timeline.</p>}
          {f.chapters.map((c, i) => <div key={i} className="flex gap-2"><input className="input !w-24 shrink-0 tabular-nums" value={fmtDuration(c.t)} onChange={(e) => { const parts = e.target.value.split(":").map(Number); if (parts.some(Number.isNaN)) return; set({ chapters: f.chapters.map((x, j) => (j === i ? { ...x, t: parts.reduce((a, b) => a * 60 + b, 0) } : x)) }); }} aria-label={`Chapter ${i + 1} time`} disabled={i === 0} /><input className="input" value={c.label} maxLength={60} placeholder="Chapter title" onChange={(e) => set({ chapters: f.chapters.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} aria-label={`Chapter ${i + 1} title`} /><button type="button" className="btn-ghost !w-11 shrink-0 !p-0" onClick={() => set({ chapters: f.chapters.filter((_, j) => j !== i) })} aria-label="Remove chapter"><G g="✕" size={13} /></button></div>)}
          {f.chapters.length === 1 && <p className="text-xs text-brown">Add at least two chapters to show them.</p>}
        </div>}
        {kind !== "post" && <div className="rounded-[1.2rem] tile p-4"><span className="label">Captions &amp; subtitles</span>{f.captionsId ? <div className="flex items-center justify-between text-sm"><span><Icon n="check" size={15} className="mr-1 inline" /> Caption track added</span><button type="button" className="text-xs font-semibold underline" onClick={() => set({ captionsId: undefined })}>Remove</button></div> : <><button type="button" className="btn-ghost !py-2 !text-sm" onClick={() => capRef.current?.click()}>Upload .vtt or .srt</button><p className="mt-1 text-[11px] text-brown">Viewers can turn captions on with CC.</p></>}<input ref={capRef} type="file" accept=".vtt,.srt,text/vtt" className="hidden" onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ""; pickCaptions(x); }} aria-label="Upload captions file" /></div>}
        {kind === "video" && <TagInput label="Equipment needed" value={f.equipment} onChange={(equipment) => set({ equipment })} placeholder="skillet, whisk" max={10} />}
      </>}
      {step === 3 && <>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select label="Visibility" value={f.visibility} onChange={(v) => set({ visibility: v as Visibility })} options={[{ value: "public", label: "Public" }, { value: "followers", label: "Followers only" }, { value: "private", label: "Only me" }]} />
          <Select label="Comments" value={f.commentMode} onChange={(v) => set({ commentMode: v as Form["commentMode"] })} options={[{ value: "everyone", label: "Everyone can comment" }, { value: "followers", label: "People I follow" }, { value: "off", label: "Comments off" }]} />
          <Select label="Audience" value={f.audience} onChange={(v) => set({ audience: v as Form["audience"] })} options={[{ value: "everyone", label: "Everyone (13+)" }, ...(isMinor(me) ? [] : [{ value: "adults", label: "Adults only (18+, e.g. alcohol)" }])]} />
          <Select label="Post to a community" value={f.communityId} onChange={(communityId) => set({ communityId })} options={[{ value: "", label: myComms.length ? "No community" : "Join a community to post there" }, ...myComms.map((c) => ({ value: c.id, label: `${c.emoji} ${c.name}` }))]} />
        </div>
        <p className="text-xs text-brown">Everything you publish is checked by Crunch's safety scan. Repeated or spammy posts are blocked. You can edit visibility, turn comments off or delete it any time from its ··· menu.</p>
      </>}
    </div>
  );

  const err = step === steps.length - 1 ? problems() : null;
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Link to="/" className="btn-ghost !h-10 !w-10 !p-0" aria-label="Close creator"><Icon n="close" size={18} /></Link>
        <div className="min-w-0 flex-1"><h1 className="h-display text-[1.9rem] leading-tight md:text-[2.3rem]">{TITLES[kind]}</h1><p className="text-sm text-brown">{draft ? `Editing draft from ${ago(Date.parse(draft.at))}` : "Crunch Create Center"}</p></div>
        <button type="button" className="btn-ghost" onClick={doDraft}><Icon n="note" size={16} /> Save draft</button>
      </div>
      <ol className="no-scrollbar mb-5 flex gap-2 overflow-x-auto" aria-label="Steps">{steps.map((s, i) => <li key={s}><button type="button" onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined} className={`press flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${i === step ? "accent-fill" : i < step ? "sel-fill" : "tile text-brown"}`}><span className="grid h-5 w-5 place-items-center rounded-full bg-charcoal/10 text-[11px]">{i < step ? "✓" : i + 1}</span>{s}</button></li>)}</ol>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="card p-4 md:p-6"><div key={step} className="rise-in">{pane}</div>
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-charcoal/[0.07] pt-4">
            {step > 0 && <button type="button" className="btn-ghost" onClick={() => setStep(step - 1)}><Icon n="back" size={16} /> Back</button>}
            <span className="flex-1" />
            {err && <span className="w-full text-right text-xs text-[#b4452c] sm:w-auto">{err}</span>}
            {step < steps.length - 1 ? <button type="button" className="btn-dark" onClick={() => setStep(step + 1)}>Next: {steps[step + 1]}</button> : <button type="button" className="btn-primary" onClick={doPublish} disabled={busy || !!up.job}>{busy ? "Publishing…" : "Publish"}</button>}
          </div>
        </div>
        <aside className="lg:sticky lg:top-24"><span className="label">Preview</span><Preview kind={kind} f={f} url={mediaUrl} thumbUrl={thumbUrl} recipeTitle={f.recipeMode === "write" ? f.recipe.title : recipe?.title} /></aside>
      </div>
      {recording && <Recorder onClose={() => setRecording(false)} onDone={(file) => { setRecording(false); pickMain(file); }} />}
    </div>
  );
}

function MediaEditor({ kind, f, set, url, onReplace, grabCover, thumbUrl, pickThumb, thumbJob }: { kind: Kind; f: Form; set: (p: Partial<Form>) => void; url?: string; onReplace: () => void; grabCover: () => void; thumbUrl?: string; pickThumb: () => void; thumbJob: Job }) {
  const v = useRef<HTMLVideoElement>(null); const dur = f.media?.seconds ?? 0; const isVid = f.media?.kind === "video";
  useEffect(() => { const el = v.current; if (!el || !isVid) return; const loop = () => { if (f.trim.end && el.currentTime > f.trim.end) el.currentTime = f.trim.start; }; el.addEventListener("timeupdate", loop); return () => el.removeEventListener("timeupdate", loop); }, [f.trim, isVid]);
  const len = (f.trim.end || dur) - f.trim.start;
  return (
    <div className="space-y-4 rounded-[1.3rem] tile p-4">
      <div className="flex items-center justify-between gap-2"><b className="text-sm">{isVid ? `Video · ${fmtDuration(dur)}${f.media?.w ? ` · ${f.media.w}×${f.media.h}` : ""}` : "Photo"}</b><button type="button" className="text-xs font-semibold underline" onClick={onReplace}>Replace</button></div>
      {isVid && kind === "short" && <div>
        <span className="label flex items-center gap-1.5"><Icon n="scissors" size={14} /> Trim <span className="font-normal normal-case text-brown">· {fmtDuration(len)} selected{len > MAX_SHORT_SECONDS + 0.5 ? ` (max ${MAX_SHORT_SECONDS} s)` : ""}</span></span>
        <div className="relative h-8"><div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-charcoal/10" /><div className={`absolute top-1/2 h-2 -translate-y-1/2 rounded-full ${len > MAX_SHORT_SECONDS + 0.5 ? "bg-[#c0573c]" : "bg-orange"}`} style={{ left: `${(f.trim.start / dur) * 100}%`, right: `${100 - ((f.trim.end || dur) / dur) * 100}%` }} />
          <input type="range" className="dual-range" min={0} max={dur} step={0.1} value={f.trim.start} onChange={(e) => { const s = Math.min(Number(e.target.value), (f.trim.end || dur) - 1); set({ trim: { ...f.trim, start: s } }); if (v.current) v.current.currentTime = s; }} aria-label="Trim start" />
          <input type="range" className="dual-range" min={0} max={dur} step={0.1} value={f.trim.end || dur} onChange={(e) => { const en = Math.max(Number(e.target.value), f.trim.start + 1); set({ trim: { ...f.trim, end: en } }); if (v.current) v.current.currentTime = Math.max(f.trim.start, en - 1); }} aria-label="Trim end" /></div>
        <div className="flex justify-between text-[11px] tabular-nums text-brown"><span>{fmtDuration(f.trim.start)}</span><span>{fmtDuration(f.trim.end || dur)}</span></div>
      </div>}
      {isVid && <video ref={v} src={url} className={`mx-auto max-h-64 rounded-[1rem] bg-[#000] ${kind === "short" ? "aspect-[9/16]" : "aspect-video w-full"}`} muted playsInline controls />}
      {isVid && <div>
        <span className="label">{kind === "short" ? "Cover frame" : "Thumbnail"}</span>
        <div className="flex flex-wrap items-center gap-3">
          <span className={`block shrink-0 overflow-hidden rounded-[0.9rem] bg-cream ${kind === "short" ? "aspect-[9/16] w-16" : "aspect-video w-32"}`}>{thumbUrl ? <img src={thumbUrl} alt="Current thumbnail" className="h-full w-full object-cover" /> : null}</span>
          <div className="min-w-[12rem] flex-1"><input type="range" min={0} max={dur} step={0.1} value={f.coverAt} onChange={(e) => { const t = Number(e.target.value); set({ coverAt: t }); if (v.current) v.current.currentTime = t; }} className="w-full accent-[rgb(var(--orange))]" aria-label="Choose cover frame" /><div className="mt-1 flex flex-wrap gap-2"><button type="button" className="btn-ghost !px-3 !py-1.5 !text-xs" onClick={grabCover}>Use frame at {fmtDuration(f.coverAt)}</button><button type="button" className="btn-ghost !px-3 !py-1.5 !text-xs" onClick={pickThumb}>Upload custom image</button></div></div>
        </div>
        {thumbJob && <p className="mt-1 text-xs text-brown">{thumbJob.phase === "error" ? thumbJob.error : "Uploading thumbnail…"}</p>}
      </div>}
    </div>
  );
}

function RecipeForm({ r, set }: { r: InlineRecipe; set: (p: Partial<InlineRecipe>) => void }) {
  return (
    <div className="space-y-3 rounded-[1.2rem] tile p-4">
      <Field label="Recipe title"><input className="input" value={r.title} onChange={(e) => set({ title: e.target.value })} maxLength={80} placeholder="e.g. 15-minute garlic noodles" /></Field>
      <div className="grid grid-cols-3 gap-2"><Field label="Prep (min)"><input type="number" min={0} className="input" value={r.prep} onChange={(e) => set({ prep: Number(e.target.value) })} /></Field><Field label="Cook (min)"><input type="number" min={0} className="input" value={r.cook} onChange={(e) => set({ cook: Number(e.target.value) })} /></Field><Field label="Servings"><input type="number" min={1} className="input" value={r.servings} onChange={(e) => set({ servings: Number(e.target.value) })} /></Field></div>
      <Field label="Ingredients (one per line)" hint="Start with the amount, e.g. “200 g spaghetti” or “2 cloves garlic”."><textarea className="input" rows={5} value={r.ingredients} onChange={(e) => set({ ingredients: e.target.value })} placeholder={"200 g spaghetti\n3 cloves garlic\n2 tbsp butter"} /></Field>
      <Field label="Steps (one per line)"><textarea className="input" rows={5} value={r.steps} onChange={(e) => set({ steps: e.target.value })} placeholder={"Boil the pasta in salted water.\nMelt butter and fry the garlic until golden.\nToss everything with a splash of pasta water."} /></Field>
      <Field label="Serving suggestion (optional)"><input className="input" value={r.serving} onChange={(e) => set({ serving: e.target.value })} maxLength={140} placeholder="Top with chili crisp and spring onion" /></Field>
      <Field label="Equipment (comma separated, optional)"><input className="input" value={r.equipment} onChange={(e) => set({ equipment: e.target.value })} placeholder="pot, skillet" /></Field>
      <details className="rounded-[1rem] bg-charcoal/[0.03] p-3"><summary className="cursor-pointer text-sm font-semibold">Nutrition per serving (optional)</summary><div className="mt-2 grid grid-cols-4 gap-2">{(["calories", "protein", "carbs", "fat"] as const).map((k) => <Field key={k} label={k === "calories" ? "kcal" : `${k} (g)`}><input type="number" min={0} className="input" value={r[k]} onChange={(e) => set({ [k]: e.target.value })} /></Field>)}</div><p className="mt-1 text-[11px] text-brown">Only add numbers you've worked out. Leave blank if unsure.</p></details>
      <p className="text-[11px] text-brown">This creates a free recipe on your profile, checked by the safety scan, that viewers can save to their cookbook.</p>
    </div>
  );
}

function Preview({ kind, f, url, thumbUrl, recipeTitle }: { kind: Kind; f: Form; url?: string; thumbUrl?: string; recipeTitle?: string }) {
  const me = useMe()!;
  if (kind === "short") return (
    <div className="relative mx-auto aspect-[9/16] w-full max-w-[17rem] overflow-hidden rounded-[1.6rem] bg-[#120c08] text-[#fff] shadow-[var(--lift-2)]" aria-label="Short preview">
      {f.media?.kind === "video" && url ? <video src={url + `#t=${f.trim.start}`} poster={thumbUrl} className="absolute inset-0 h-full w-full object-cover" muted autoPlay loop playsInline onTimeUpdate={(e) => { const v = e.currentTarget; if (f.trim.end && v.currentTime > f.trim.end) v.currentTime = f.trim.start; }} /> : f.media?.kind === "image" ? <StoredImg id={f.media.id} className="absolute inset-0 h-full w-full" /> : <div className="absolute inset-0 grid place-items-center text-center text-sm text-[#fff]/60"><span><Icon n="video" size={32} className="mx-auto mb-2" />Your Short appears here</span></div>}
      <div className="bite-shade pointer-events-none absolute inset-0" />
      {f.overlay && <p className="short-overlay absolute inset-x-4 -translate-y-1/2 text-center" style={{ top: `${f.overlayY * 100}%` }}>{f.overlay}</p>}
      <div className="absolute inset-x-2 bottom-2 rounded-[1rem] bg-[#120c08]/75 p-2.5"><b className="text-sm">{me.name}</b><p className="mt-0.5 max-h-12 overflow-hidden text-xs">{f.text || "Your caption"} {f.tags.map((t) => "#" + t).join(" ")}</p>{recipeTitle && <span className="mt-2 inline-flex items-center gap-1.5 rounded-full accent-fill px-3 py-1.5 text-xs font-bold"><Icon n="chefhat" size={14} /> View Recipe</span>}</div>
    </div>
  );
  if (kind === "video") return (
    <div className="card p-3"><div className="relative aspect-video overflow-hidden rounded-[1rem] bg-cream">{thumbUrl ? <img src={thumbUrl} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-sm text-brown">Thumbnail</span>}{f.media?.seconds ? <span className="absolute bottom-2 right-2 rounded-md bg-[#000]/75 px-1.5 py-0.5 text-[11px] font-bold text-[#fff]">{fmtDuration(f.media.seconds)}</span> : null}</div>
      <b className="mt-2 line-clamp-2 block">{f.title || "Video title"}</b><p className="text-xs text-brown">{me.name} · {f.category || "No category"} · {f.visibility === "public" ? "Public" : f.visibility === "followers" ? "Followers" : "Only you"}</p>
      {f.chapters.length >= 2 && <p className="mt-1 text-xs text-brown">{f.chapters.length} chapters{f.captionsId ? " · CC" : ""}</p>}{recipeTitle && <p className="mt-1 text-xs font-semibold">Recipe: {recipeTitle}</p>}</div>
  );
  return (
    <div className="card overflow-hidden" aria-label="Post preview">
      <div className="flex items-center gap-2.5 p-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-cream text-lg">{me.emoji}</span><span className="text-sm"><b>{me.name}</b><span className="block text-xs text-brown">now</span></span></div>
      {f.title && <b className="block px-3 pb-1">{f.title}</b>}
      {f.images.length > 0 ? <div className="relative aspect-[4/5]"><StoredImg id={f.images[0].id} className="h-full w-full" />{f.images.length > 1 && <span className="absolute right-2 top-2 rounded-full glass-dark px-2 py-0.5 text-[11px] font-bold">1/{f.images.length}</span>}</div>
        : <div className="post-text-fill mx-3 rounded-[1.1rem] p-4 text-sm font-medium" style={{ "--h": 30 } as CSSProperties}>{f.text || "Your post text"}</div>}
      <div className="space-y-2 p-3 text-sm">{f.images.length > 0 && <p className="line-clamp-3">{f.text || "Caption"}</p>}
        {f.postType === "poll" && <div className="space-y-1">{f.poll.filter(Boolean).map((o, i) => <div key={i} className="rounded-lg border border-charcoal/10 px-3 py-1.5 text-xs font-semibold">{o}</div>)}</div>}
        {f.rating > 0 && <p className="text-orange">{"★".repeat(f.rating)}<span className="opacity-30">{"★".repeat(5 - f.rating)}</span></p>}
        {f.ingredients.length > 0 && <div className="flex flex-wrap gap-1">{f.ingredients.map((i) => <span key={i} className="chip !text-[11px]">{i}</span>)}</div>}
        {recipeTitle && <p className="rounded-xl bg-cream p-2 text-xs font-semibold">📝 {recipeTitle}</p>}</div>
    </div>
  );
}

function Drafts() {
  const drafts = useStore((s) => s.drafts); const del = useStore((s) => s.deleteDraft); const nav = useNavigate();
  return (
    <div>
      <PageHeader title="Drafts" sub="Unfinished Shorts, videos and posts. Saved on this device with their uploads." action={<Link to="/" className="btn-ghost">Back to Social</Link>} />
      {!drafts.length ? <Empty emoji="📝" title="No drafts" text="Use “Save draft” in the Create Center to finish something later." action={<Link to="/create/post" className="btn-primary">Create a post</Link>} /> : (
        <ul className="grid gap-3 sm:grid-cols-2">{drafts.map((d: Draft) => (
          <li key={d.id} className="card flex items-center gap-3 p-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[1rem] tile"><Icon n={d.kind === "video" ? "video" : d.kind === "short" ? "play" : "image"} /></span>
            <span className="min-w-0 flex-1"><b className="block truncate">{d.title}</b><span className="text-xs text-brown">{({ short: "Short", video: "Video", post: "Post" } as Record<Post["kind"] & string, string>)[d.kind]} · saved {ago(Date.parse(d.at))}</span></span>
            <button type="button" className="btn-dark !px-3 !py-1.5 !text-xs" onClick={() => nav(`/create/${d.kind}?draft=${d.id}`)}>Continue</button>
            <button type="button" className="btn-ghost !h-9 !w-9 !p-0" aria-label="Delete draft" onClick={async () => { if (await ask("Delete this draft and its uploads?", "Delete", true)) del(d.id); }}><Icon n="close" size={15} /></button>
          </li>))}</ul>
      )}
    </div>
  );
}

