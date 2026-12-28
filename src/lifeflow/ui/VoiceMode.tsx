import { useCallback, useEffect, useRef, useState } from "react";
import { actions, useData } from "../data/store";
import {
  createRecognizer, listVoices, pauseSpeech, recognitionErrorMessage, recognitionSupported, resumeSpeech, speak, stopSpeech, synthesisSupported,
  type Recognizer,
} from "../lib/speech";
import { Button } from "./Button";
import { Dialog } from "./Dialog";

type State = "ready" | "listening" | "review" | "processing" | "speaking" | "paused" | "error";
const STATE_LABEL: Record<State, string> = {
  ready: "Ready", listening: "Listening", review: "Check what I heard", processing: "Processing", speaking: "AI responding", paused: "Paused", error: "Error",
};
const BARS = 28;

/**
 * Voice conversation: browser speech recognition in, browser speech synthesis out, through the same assistant pipeline as typing.
 * The waveform is the real microphone level while listening. LifeFlow never records or stores audio.
 */
export function VoiceMode({ onClose, onSend }: { onClose: () => void; onSend: (text: string) => Promise<string | null> }) {
  const { settings } = useData();
  const [state, setState] = useState<State>("ready");
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0));
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => listVoices());
  const rec = useRef<Recognizer | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const raf = useRef(0);
  const ctx = useRef<AudioContext | null>(null);
  const alive = useRef(true);

  const stttOk = recognitionSupported();
  const ttsOk = synthesisSupported();

  const stopMeter = useCallback(() => {
    cancelAnimationFrame(raf.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    void ctx.current?.close().catch(() => undefined);
    ctx.current = null;
    setLevels(Array(BARS).fill(0));
  }, []);

  useEffect(() => {
    alive.current = true;
    if (ttsOk) {
      const on = () => setVoices(listVoices());
      window.speechSynthesis.addEventListener("voiceschanged", on);
      return () => { alive.current = false; window.speechSynthesis.removeEventListener("voiceschanged", on); rec.current?.abort(); stopMeter(); stopSpeech(); };
    }
    return () => { alive.current = false; rec.current?.abort(); stopMeter(); };
  }, [ttsOk, stopMeter]);

  const startMeter = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) { s.getTracks().forEach((t) => t.stop()); return; }
      stream.current = s;
      const ac = new AudioContext();
      ctx.current = ac;
      const an = ac.createAnalyser();
      an.fftSize = 128;
      ac.createMediaStreamSource(s).connect(an);
      const data = new Uint8Array(an.frequencyBinCount);
      const tick = () => {
        an.getByteFrequencyData(data);
        setLevels(Array.from({ length: BARS }, (_, i) => data[Math.floor((i / BARS) * data.length * 0.7)] / 255));
        raf.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      /* Meter is optional; recognition reports permission problems itself. */
    }
  };

  const startListening = () => {
    const r = createRecognizer();
    if (!r) return;
    stopSpeech();
    setError(null); setTranscript(""); setState("listening");
    r.lang = navigator.language || "en-US";
    r.continuous = false;
    r.interimResults = true;
    let heard = "";
    let failed = false;
    r.onresult = (e) => {
      let t = "";
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      heard = t;
      setTranscript(t);
    };
    r.onerror = (e) => {
      failed = true;
      const msg = recognitionErrorMessage(e.error);
      if (msg) { setError(msg); setState("error"); } else setState("ready");
    };
    r.onend = () => {
      stopMeter();
      if (!alive.current || failed) return;
      if (heard.trim()) setState("review");
      else { setError("I didn't catch anything. Try again, or type instead."); setState("error"); }
    };
    rec.current = r;
    try { r.start(); void startMeter(); } catch { setError("Could not start the microphone."); setState("error"); }
  };

  const speakReply = (text: string) => {
    if (muted || !ttsOk) { setState("ready"); return; }
    speak(text, {
      rate: settings.voiceRate, voiceURI: settings.voiceURI,
      onStart: () => alive.current && setState("speaking"),
      onEnd: () => alive.current && setState((s) => (s === "paused" ? s : "ready")),
      onError: () => alive.current && setState("ready"),
    });
  };

  const submit = async () => {
    const text = transcript.trim();
    if (!text) return;
    setState("processing"); setReply("");
    const out = await onSend(text);
    if (!alive.current) return;
    if (out === null) { setError("The assistant didn't answer. Check the Assistant screen for details."); setState("error"); return; }
    setReply(out);
    speakReply(out);
  };

  return (
    <Dialog title="Voice conversation" onClose={onClose} full>
      <div className="voice">
        <p className="voice-state" role="status"><span className="dot" data-state={state} /> {STATE_LABEL[state]}</p>

        {!stttOk && (
          <div className="banner banner--error" role="alert"><span className="grow">Speech recognition isn't available in this browser. Try Chrome, Edge or Safari, or use the text box on the Assistant screen.</span></div>
        )}

        {state === "ready" && stttOk && (
          <div className="voice-note">
            <p><strong>Before you start:</strong> pressing the button makes your browser ask for microphone access. LifeFlow only listens while the button says Listening, and does not record or keep any audio. Some browsers send speech to their provider to be turned into text.</p>
          </div>
        )}

        <div className="wave" aria-hidden="true" data-live={state === "listening"}>
          {levels.map((l, i) => <span key={i} style={{ height: `${6 + l * 94}%` }} />)}
        </div>
        {state === "speaking" && <p className="page-sub" aria-hidden="true">Speaking…</p>}

        <div className="voice-text" aria-live="polite">
          {state === "review" ? (
            <div className="field"><label htmlFor="heard">What I heard (edit if needed)</label>
              <textarea id="heard" className="input" rows={3} value={transcript} onChange={(e) => setTranscript(e.target.value)} /></div>
          ) : transcript && (
            <p><span className="eyebrow">You said</span><br />{transcript}</p>
          )}
          {reply && <p><span className="eyebrow">Assistant</span><br />{reply}</p>}
          {error && <p className="field-error" role="alert">{error}</p>}
        </div>

        <div className="actions-row">
          {(state === "ready" || state === "error") && stttOk && <Button variant="primary" onClick={startListening}>{state === "error" ? "Try again" : "Start listening"}</Button>}
          {state === "listening" && <Button variant="primary" onClick={() => rec.current?.stop()}>Done speaking</Button>}
          {state === "listening" && <Button onClick={() => { rec.current?.abort(); stopMeter(); setState("ready"); }}>Cancel</Button>}
          {state === "review" && <><Button variant="primary" onClick={() => void submit()} disabled={!transcript.trim()}>Send</Button><Button onClick={() => { setTranscript(""); setState("ready"); }}>Discard</Button><Button onClick={startListening}>Speak again</Button></>}
          {state === "processing" && <Button disabled>Waiting for the assistant…</Button>}
          {state === "speaking" && <><Button onClick={() => { pauseSpeech(); setState("paused"); }}>Pause</Button><Button onClick={() => { stopSpeech(); setState("ready"); }}>Stop</Button></>}
          {state === "paused" && <><Button variant="primary" onClick={() => { resumeSpeech(); setState("speaking"); }}>Resume</Button><Button onClick={() => { stopSpeech(); setState("ready"); }}>Stop</Button></>}
          {reply && (state === "ready" || state === "error") && ttsOk && <Button onClick={() => speakReply(reply)}>Replay</Button>}
          <Button variant="ghost" onClick={onClose}>Back to assistant</Button>
        </div>

        {ttsOk && (
          <fieldset className="voice-settings">
            <legend className="field-label">Voice settings</legend>
            <label className="check"><input type="checkbox" checked={muted} onChange={(e) => { setMuted(e.target.checked); if (e.target.checked) stopSpeech(); }} /> Mute spoken replies (read them instead)</label>
            <div className="form-grid">
              <div className="field"><label htmlFor="v-voice">Voice</label>
                <select id="v-voice" className="input" value={settings.voiceURI} onChange={(e) => actions.updateSettings({ voiceURI: e.target.value })}>
                  <option value="">Browser default</option>{voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}</select></div>
              <div className="field"><label htmlFor="v-rate">Speed: {settings.voiceRate.toFixed(1)}×</label>
                <input id="v-rate" type="range" min="0.5" max="2" step="0.1" value={settings.voiceRate} onChange={(e) => actions.updateSettings({ voiceRate: Number(e.target.value) })} /></div>
            </div>
          </fieldset>
        )}
      </div>
    </Dialog>
  );
}
