import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { Icon } from "../components/Icon";
import { notify } from "../components/Toast";
import { recognizeImage, splitProblems } from "../ocr";
import { isPremium, FREE_LIMITS } from "../premium";

export default function Scan() {
  const nav = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "reading" | "done" | "error">("idle");
  const [rawText, setRawText] = useState("");
  const [confidence, setConfidence] = useState(0);
  const [problems, setProblems] = useState<string[]>([]);
  const [manualText, setManualText] = useState("");
  const [manualMode, setManualMode] = useState(false);

  const subscription = useStore((s) => s.subscription);
  const usage = useStore((s) => s.usage);
  const bumpUsage = useStore((s) => s.bumpUsage);
  const resetUsageIfNewDay = useStore((s) => s.resetUsageIfNewDay);
  const premium = isPremium(subscription);

  async function handleFile(file: File) {
    resetUsageIfNewDay();
    if (!premium && usage.scans >= FREE_LIMITS.scansPerDay) {
      notify("You've used today's free scans — upgrade for unlimited.", "info");
      nav("/premium");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    setStatus("reading");
    setRawText("");
    setProblems([]);
    try {
      const { text, confidence } = await recognizeImage(file);
      setRawText(text);
      setConfidence(confidence);
      setProblems(splitProblems(text));
      setStatus("done");
      bumpUsage("scans");
    } catch (e) {
      console.error(e);
      setStatus("error");
      notify("Couldn't read that image clearly.", "error");
    }
  }

  function reset() {
    setPreview(null);
    setStatus("idle");
    setRawText("");
    setProblems([]);
    setManualMode(false);
  }

  return (
    <div className="flex flex-col gap-5 px-4 pb-6 pt-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Scan homework</h1>
        <p className="text-sm text-ink-soft">Point your camera at a problem — I'll read it and help you work through it.</p>
      </div>

      {!preview && (
        <div className="card flex flex-col items-center gap-4 border-dashed px-6 py-14 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-accent-soft text-accent-dark">
            <Icon name="camera" size={30} />
          </span>
          <div>
            <p className="font-display font-bold text-ink">Take or upload a photo</p>
            <p className="text-sm text-ink-soft">Worksheets, textbook pages, handwritten notes — anything with text.</p>
          </div>
          <div className="flex gap-2">
            <button className="btn-primary" onClick={() => inputRef.current?.click()}>
              <Icon name="camera" size={16} /> Open camera
            </button>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
        </div>
      )}

      {preview && (
        <div className="card overflow-hidden p-0">
          <img src={preview} alt="Scanned homework" className="max-h-72 w-full object-cover" />
        </div>
      )}

      {status === "reading" && (
        <div className="card flex items-center gap-3 p-4">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          <div>
            <p className="font-semibold text-ink">Analyzing your problem…</p>
            <p className="text-xs text-ink-soft">This only takes a second.</p>
          </div>
        </div>
      )}

      {status === "error" && !manualMode && (
        <div className="card flex flex-col gap-3 p-4 text-center">
          <p className="font-semibold text-ink">I couldn't read that clearly.</p>
          <p className="text-xs text-ink-faint">This can happen without internet access, since on-device OCR needs to download its language model the first time.</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button className="btn-secondary" onClick={reset}>
              Try again
            </button>
            <button className="btn-secondary" onClick={() => inputRef.current?.click()}>
              Upload image
            </button>
            <button className="btn-secondary" onClick={() => setManualMode(true)}>
              Type it manually
            </button>
          </div>
        </div>
      )}

      {(manualMode || status === "idle") && (
        <div className="card flex flex-col gap-2.5 p-4">
          <p className="text-sm font-semibold text-ink">Or just type the problem</p>
          <textarea className="textarea min-h-20" placeholder="e.g. 2x + 4 = 12" value={manualText} onChange={(e) => setManualText(e.target.value)} />
          <button
            className="btn-primary"
            disabled={!manualText.trim()}
            onClick={() => nav("/scan/result", { state: { problemText: manualText.trim(), imageDataUrl: preview } })}
          >
            Continue
          </button>
        </div>
      )}

      {status === "done" && (
        <>
          {confidence < 55 && (
            <div className="card flex items-center gap-2 border-amber/50 bg-amber-soft/50 px-4 py-3 text-sm text-ink">
              <Icon name="alert" size={16} className="shrink-0 text-amber" /> Did I read this correctly? Edit any text below before continuing.
            </div>
          )}
          <div>
            <h2 className="mb-2 font-display text-base font-bold text-ink">What I found</h2>
            <div className="flex flex-col gap-2">
              {problems.map((p, i) => (
                <button
                  key={i}
                  onClick={() => nav("/scan/result", { state: { problemText: p, imageDataUrl: preview } })}
                  className="card press flex items-start gap-3 p-3.5 text-left"
                >
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-bold text-accent-dark">{i + 1}</span>
                  <span className="flex-1 whitespace-pre-wrap text-sm text-ink">{p}</span>
                  <Icon name="chevron-right" size={16} className="mt-1 shrink-0 text-ink-faint" />
                </button>
              ))}
            </div>
          </div>
          <details className="text-xs text-ink-faint">
            <summary className="cursor-pointer font-semibold">Edit raw scanned text</summary>
            <textarea className="textarea mt-2 min-h-24" value={rawText} onChange={(e) => { setRawText(e.target.value); setProblems(splitProblems(e.target.value)); }} />
          </details>
          <button className="btn-secondary" onClick={reset}>
            <Icon name="refresh" size={16} /> Scan another
          </button>
        </>
      )}
    </div>
  );
}
