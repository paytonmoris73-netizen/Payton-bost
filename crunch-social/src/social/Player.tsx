/* Crunch Videos player. Native <video> underneath (hardware decoding, efficient buffering, byte-range streaming
   when served over HTTP), custom glass controls on top. Keyboard: space/k play, j/l ±10 s, ←/→ ±5 s, ↑/↓ volume,
   m mute, f fullscreen, c captions, t theater, i picture-in-picture, 0–9 jump, < > speed. */
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Icon } from "../icons";
import type { Chapter } from "../types";
import { fmtDuration } from "./core";

export interface PlayerHandle { seek: (t: number) => void; play: () => void }
interface Props {
  src?: string; poster?: string; captions?: string; chapters?: Chapter[]; startAt?: number; title: string;
  theater?: boolean; onTheater?: () => void; flat?: boolean; onProgress?: (pos: number, dur: number) => void; onView?: (ms: number, fraction: number) => void; onEnded?: () => void;
}
const RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export const Player = forwardRef<PlayerHandle, Props>(function Player({ src, poster, captions, chapters = [], startAt = 0, title, theater, onTheater, flat, onProgress, onView, onEnded }, ref) {
  const box = useRef<HTMLDivElement>(null); const v = useRef<HTMLVideoElement>(null); const bar = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false); const [t, setT] = useState(0); const [dur, setDur] = useState(0); const [buf, setBuf] = useState(0);
  const [vol, setVol] = useState(1); const [muted, setMuted] = useState(false); const [rate, setRate] = useState(1); const [cc, setCc] = useState(false);
  const [waiting, setWaiting] = useState(true); const [show, setShow] = useState(true); const [full, setFull] = useState(false); const [menu, setMenu] = useState<null | "main" | "speed" | "quality">(null);
  const [hover, setHover] = useState<number | null>(null); const [ripple, setRipple] = useState<{ side: "l" | "r"; k: number } | null>(null); const [err, setErr] = useState(false); const [height, setHeight] = useState(0);
  const hideT = useRef<number>(); const watched = useRef({ ms: 0, last: 0, max: 0, sent: false }); const lastTap = useRef({ t: 0, x: 0 });
  const cb = useRef({ onProgress, onView, onEnded }); cb.current = { onProgress, onView, onEnded };

  useImperativeHandle(ref, () => ({ seek: (s) => { const el = v.current; if (el) { el.currentTime = s; el.play().catch(() => undefined); } }, play: () => v.current?.play().catch(() => undefined) }), []);

  const poke = useCallback(() => { setShow(true); clearTimeout(hideT.current); hideT.current = window.setTimeout(() => { if (!v.current?.paused) { setShow(false); setMenu(null); } }, 2600); }, []);
  const toggle = useCallback(() => { const el = v.current; if (!el) return; if (el.paused) el.play().catch(() => undefined); else el.pause(); poke(); }, [poke]);
  const skip = useCallback((d: number) => { const el = v.current; if (!el) return; el.currentTime = Math.max(0, Math.min(el.duration || 0, el.currentTime + d)); poke(); }, [poke]);
  const setVolume = (x: number) => { const el = v.current; if (!el) return; el.volume = Math.max(0, Math.min(1, x)); el.muted = el.volume === 0; };
  const goFull = useCallback(() => { const el = box.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null; if (!el) return; if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined); else if (el.requestFullscreen) el.requestFullscreen().catch(() => undefined); else { const vid = v.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void }; vid?.webkitEnterFullscreen?.(); } }, []);
  const pip = useCallback(async () => { try { if (document.pictureInPictureElement) await document.exitPictureInPicture(); else await v.current?.requestPictureInPicture(); } catch { /* unsupported */ } }, []);
  const canPip = typeof document !== "undefined" && "pictureInPictureEnabled" in document && document.pictureInPictureEnabled;

  // view accounting: real watched time, sent once when leaving or finishing
  const flush = useCallback(() => { const w = watched.current; if (w.sent || w.ms < 2000) return; w.sent = true; cb.current.onView?.(w.ms, w.max); }, []);
  useEffect(() => () => flush(), [flush, src]);
  useEffect(() => { watched.current = { ms: 0, last: 0, max: 0, sent: false }; setErr(false); setWaiting(!!src); }, [src]);
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener("fullscreenchange", f); return () => document.removeEventListener("fullscreenchange", f); }, []);
  useEffect(() => { const el = v.current; const tr = el?.textTracks?.[0]; if (tr) tr.mode = cc ? "showing" : "hidden"; }, [cc, captions]);
  useEffect(() => { if (v.current) v.current.playbackRate = rate; }, [rate]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tg = e.target as HTMLElement; if (tg.closest("input,textarea,select,[contenteditable=true],[role=dialog]")) return;
      if (!box.current) return; const el = v.current; if (!el) return;
      const map: Record<string, () => void> = {
        " ": toggle, k: toggle, j: () => skip(-10), l: () => skip(10), ArrowLeft: () => skip(-5), ArrowRight: () => skip(5),
        ArrowUp: () => setVolume(el.volume + 0.1), ArrowDown: () => setVolume(el.volume - 0.1), m: () => { el.muted = !el.muted; }, f: goFull, c: () => captions && setCc((x) => !x), t: () => onTheater?.(), i: pip,
        "<": () => setRate((r) => RATES[Math.max(0, RATES.indexOf(r) - 1)]), ">": () => setRate((r) => RATES[Math.min(RATES.length - 1, RATES.indexOf(r) + 1)]),
      };
      const fn = map[e.key] ?? (/^[0-9]$/.test(e.key) ? () => { el.currentTime = (el.duration || 0) * (Number(e.key) / 10); } : undefined);
      if (!fn) return;
      if (e.key === " " && tg.closest("button")) return; // let buttons handle Space themselves
      e.preventDefault(); fn(); poke();
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [toggle, skip, goFull, pip, captions, onTheater, poke]);

  const seekFromX = (x: number) => { const r = bar.current!.getBoundingClientRect(); return Math.max(0, Math.min(1, (x - r.left) / r.width)) * dur; };
  const drag = useRef(false);
  const onBarDown = (e: React.PointerEvent) => { drag.current = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); const s = seekFromX(e.clientX); setT(s); if (v.current) v.current.currentTime = s; poke(); };
  const onBarMove = (e: React.PointerEvent) => { const s = seekFromX(e.clientX); setHover(s); if (drag.current && v.current) { v.current.currentTime = s; setT(s); } };
  const onBarUp = () => { drag.current = false; };

  const onTap = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button,[role=slider],[role=menu]")) return;
    if (e.pointerType === "mouse") { toggle(); return; }
    const now = Date.now(); const r = box.current!.getBoundingClientRect(); const x = e.clientX - r.left;
    if (now - lastTap.current.t < 300 && Math.abs(x - lastTap.current.x) < 80) { const side = x < r.width / 2 ? "l" : "r"; skip(side === "l" ? -10 : 10); setRipple({ side, k: now }); lastTap.current.t = 0; return; }
    lastTap.current = { t: now, x };
    if (!show) poke(); else window.setTimeout(() => { if (lastTap.current.t === now) toggle(); }, 280);
  };
  const chapterAt = (s: number) => [...chapters].reverse().find((c) => c.t <= s);
  const frac = dur ? t / dur : 0;

  return (
    <div ref={box} className={`player group relative select-none overflow-hidden bg-[#000] text-[#fff] ${full ? "h-full w-full" : flat ? "aspect-video w-full" : "aspect-video w-full rounded-[1.5rem] shadow-[var(--lift-2)]"} ${show || !playing ? "" : "cursor-none"}`} onPointerMove={poke} onPointerUp={onTap} onMouseLeave={() => playing && setShow(false)} aria-label={`Video player: ${title}`} role="region">
      {src ? (
        <video ref={v} src={src} poster={poster} className="h-full w-full object-contain" playsInline preload="metadata" crossOrigin="anonymous"
          onLoadedMetadata={(e) => { const el = e.currentTarget; setDur(el.duration); setHeight(el.videoHeight); if (startAt > 2 && startAt < el.duration - 5) el.currentTime = startAt; }}
          onPlay={() => { setPlaying(true); poke(); }} onPause={() => { setPlaying(false); setShow(true); cb.current.onProgress?.(v.current!.currentTime, v.current!.duration); }}
          onWaiting={() => setWaiting(true)} onPlaying={() => setWaiting(false)} onCanPlay={() => setWaiting(false)} onError={() => { setErr(true); setWaiting(false); }}
          onVolumeChange={(e) => { setVol(e.currentTarget.volume); setMuted(e.currentTarget.muted); }}
          onProgress={(e) => { const el = e.currentTarget; if (el.buffered.length && el.duration) setBuf(el.buffered.end(el.buffered.length - 1) / el.duration); }}
          onTimeUpdate={(e) => {
            const el = e.currentTarget; setT(el.currentTime);
            const w = watched.current; const now = performance.now(); if (!el.paused && w.last && now - w.last < 1500) w.ms += now - w.last; w.last = now;
            if (el.duration) w.max = Math.max(w.max, el.currentTime / el.duration);
            if (Math.floor(el.currentTime) % 5 === 0) cb.current.onProgress?.(el.currentTime, el.duration);
          }}
          onEnded={() => { watched.current.max = 1; flush(); cb.current.onProgress?.(0, dur); cb.current.onEnded?.(); }}>
          {captions && <track kind="subtitles" src={captions} srcLang="en" label="Captions" />}
        </video>
      ) : <div className="skeleton absolute inset-0 !bg-[#1a1512]" aria-hidden />}

      {(waiting && !err) && <span className="pointer-events-none absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#fff]/25 border-t-[#fff] spin" aria-label="Loading" role="status" />}
      {err && <div className="absolute inset-0 grid place-items-center p-6 text-center"><div><b className="block">This video can't play here.</b><span className="text-sm opacity-80">The file may be in a format your browser doesn't support, or it was removed.</span></div></div>}
      {ripple && <span key={ripple.k} className={`skip-ripple pointer-events-none absolute top-1/2 grid h-20 w-20 -translate-y-1/2 place-items-center rounded-full bg-[#fff]/20 text-sm font-bold ${ripple.side === "l" ? "left-[12%]" : "right-[12%]"}`} aria-hidden>{ripple.side === "l" ? "−10s" : "+10s"}</span>}
      {!playing && !waiting && !err && src && <button type="button" onClick={toggle} className="pop-in absolute left-1/2 top-1/2 grid h-[4.5rem] w-[4.5rem] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full glass-dark shadow-xl" aria-label="Play"><Icon n="play" size={30} fill /></button>}

      {/* controls */}
      <div className={`player-chrome absolute inset-x-0 bottom-0 px-3 pb-2.5 pt-12 transition-opacity duration-300 sm:px-4 ${show || !playing ? "opacity-100" : "pointer-events-none opacity-0"}`}>
        <div ref={bar} role="slider" tabIndex={0} aria-label="Seek" aria-valuemin={0} aria-valuemax={Math.round(dur)} aria-valuenow={Math.round(t)} aria-valuetext={`${fmtDuration(t)} of ${fmtDuration(dur)}`}
          onKeyDown={(e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.stopPropagation(); e.preventDefault(); skip(e.key === "ArrowLeft" ? -5 : 5); } }}
          onPointerDown={onBarDown} onPointerMove={onBarMove} onPointerUp={onBarUp} onPointerLeave={() => setHover(null)} className="group/bar relative flex h-5 cursor-pointer items-center">
          <div className="relative h-1 w-full overflow-hidden rounded-full bg-[#fff]/25 transition-[height] duration-200 group-hover/bar:h-1.5">
            <div className="absolute inset-y-0 left-0 bg-[#fff]/35" style={{ width: `${buf * 100}%` }} />
            <div className="absolute inset-y-0 left-0 bg-orange" style={{ width: `${frac * 100}%` }} />
            {dur > 0 && chapters.slice(1).map((c) => <span key={c.t} className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-[#000]/70" style={{ left: `${(c.t / dur) * 100}%` }} />)}
          </div>
          <span className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 scale-0 rounded-full bg-orange shadow transition-transform duration-200 group-hover/bar:scale-100" style={{ left: `${frac * 100}%` }} />
          {hover !== null && dur > 0 && <span className="pointer-events-none absolute bottom-6 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#000]/80 px-2 py-1 text-[11px] font-semibold" style={{ left: `${Math.min(92, Math.max(8, (hover / dur) * 100))}%` }}>{chapterAt(hover)?.label ? `${chapterAt(hover)!.label} · ` : ""}{fmtDuration(hover)}</span>}
        </div>
        <div className="mt-1 flex items-center gap-1 sm:gap-2">
          <Ctl label={playing ? "Pause (k)" : "Play (k)"} onClick={toggle}><Icon n={playing ? "pause" : "play"} size={21} fill /></Ctl>
          <Ctl label="Back 10 seconds (j)" onClick={() => skip(-10)}><span className="text-[11px] font-bold">−10</span></Ctl>
          <Ctl label="Forward 10 seconds (l)" onClick={() => skip(10)}><span className="text-[11px] font-bold">+10</span></Ctl>
          <div className="group/vol flex items-center">
            <Ctl label={muted ? "Unmute (m)" : "Mute (m)"} onClick={() => { const el = v.current; if (el) { el.muted = !el.muted; if (!el.muted && el.volume === 0) el.volume = 0.6; } }}><Icon n={muted || vol === 0 ? "mute" : "sound"} size={20} /></Ctl>
            <input type="range" min={0} max={1} step={0.05} value={muted ? 0 : vol} onChange={(e) => setVolume(Number(e.target.value))} aria-label="Volume" className="player-range hidden w-0 opacity-0 transition-all duration-300 group-hover/vol:w-20 group-hover/vol:opacity-100 focus:w-20 focus:opacity-100 sm:block" />
          </div>
          <span className="ml-1 whitespace-nowrap text-xs font-semibold tabular-nums opacity-90">{fmtDuration(t)} / {fmtDuration(dur)}</span>
          {chapterAt(t)?.label && <span className="hidden truncate text-xs opacity-80 md:inline">· {chapterAt(t)!.label}</span>}
          <span className="ml-auto" />
          {captions && <Ctl label={cc ? "Captions off (c)" : "Captions on (c)"} onClick={() => setCc(!cc)} on={cc}><span className="rounded border border-current px-1 text-[10px] font-bold">CC</span></Ctl>}
          <div className="relative">
            <Ctl label="Settings" onClick={() => setMenu(menu ? null : "main")} on={!!menu}><Icon n="settings" size={19} /></Ctl>
            {menu && (
              <div role="menu" className="pop-in absolute bottom-full right-0 mb-2 w-52 rounded-[1rem] bg-[#1c1714]/95 p-1.5 text-sm shadow-2xl [--origin:bottom_right]">
                {menu === "main" && <>
                  <button type="button" role="menuitem" className="flex w-full items-center justify-between rounded-lg px-3 py-2 hover:bg-[#fff]/10" onClick={() => setMenu("speed")}><span>Playback speed</span><span className="opacity-70">{rate === 1 ? "Normal" : rate + "×"} ›</span></button>
                  <button type="button" role="menuitem" className="flex w-full items-center justify-between rounded-lg px-3 py-2 hover:bg-[#fff]/10" onClick={() => setMenu("quality")}><span>Quality</span><span className="opacity-70">{height ? `${height}p` : "Auto"} ›</span></button>
                  {captions && <button type="button" role="menuitem" className="flex w-full items-center justify-between rounded-lg px-3 py-2 hover:bg-[#fff]/10" onClick={() => setCc(!cc)}><span>Captions</span><span className="opacity-70">{cc ? "On" : "Off"}</span></button>}
                </>}
                {menu === "speed" && RATES.map((r) => <button key={r} type="button" role="menuitemradio" aria-checked={r === rate} className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 hover:bg-[#fff]/10" onClick={() => { setRate(r); setMenu(null); }}><span>{r === 1 ? "Normal" : r + "×"}</span>{r === rate && <Icon n="check" size={15} />}</button>)}
                {menu === "quality" && <div className="px-3 py-2"><button type="button" role="menuitemradio" aria-checked className="flex w-full items-center justify-between py-1"><span>{height ? `${height}p` : "Original"} · original</span><Icon n="check" size={15} /></button><p className="mt-1 text-[11px] leading-snug opacity-70">This upload has one rendition, so it always plays at its original quality. Extra sizes are created when videos are processed on a server.</p></div>}
              </div>
            )}
          </div>
          {canPip && <Ctl label="Picture in picture (i)" onClick={pip}><Icon n="pip" size={19} /></Ctl>}
          {onTheater && <span className="hidden lg:inline"><Ctl label={theater ? "Default view (t)" : "Theater mode (t)"} onClick={onTheater} on={theater}><Icon n="theater" size={20} /></Ctl></span>}
          <Ctl label={full ? "Exit full screen (f)" : "Full screen (f)"} onClick={goFull}><Icon n={full ? "shrink" : "expand"} size={19} /></Ctl>
        </div>
      </div>
    </div>
  );
});

function Ctl({ label, onClick, children, on }: { label: string; onClick: () => void; children: React.ReactNode; on?: boolean }) {
  return <button type="button" onClick={onClick} title={label} aria-label={label} aria-pressed={on} className={`press grid h-9 min-w-9 place-items-center rounded-full px-1.5 transition-colors hover:bg-[#fff]/15 ${on ? "text-orange" : ""}`}>{children}</button>;
}
