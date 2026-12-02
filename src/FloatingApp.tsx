import { invoke } from "@tauri-apps/api/core";
import { useCallback, useEffect, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { Check, Copy, Undo2, LoaderCircle, Mic, X } from "lucide-react";
import { api, AppState, ensureSidecar, insertText, copyText } from "./api";

import { localText } from "./interfaceText";
import { languageNames } from "./VoicePreferences";
import { pollProcessingJob } from "./workflows/sidecar";

async function hasFocusedDictationTarget() {
  let timer: number | undefined;
  try {
    return await Promise.race([
      invoke<boolean>("dictation_target_is_focused").catch(() => false),
      new Promise<boolean>(resolve => {
        timer = window.setTimeout(() => resolve(false), 350);
      }),
    ]);
  } finally {
    window.clearTimeout(timer);
  }
}

function Waveform({ volume, active, locale }: { volume: number; active: boolean; locale: string }) {
  const speaking = active && volume >= 50;
  const level = Math.min(1, Math.sqrt(Math.max(0, volume) / 650));
  return (
    <div
      className={`float-wave${active ? " active" : ""}${speaking ? " speaking" : ""}`}
      aria-label={localText(active ? "正在录音" : "音量", locale)}
    >
      {Array.from({ length: 15 }, (_, index) => {
        const shape = 0.3 + Math.abs(Math.sin((index + 1) * 1.9)) * 0.7;
        return (
          <i
            key={index}
            style={{
              height: `${speaking ? 4 + (5 + level * 14) * shape : active ? 3 : 2}px`,
            }}
          />
        );
      })}
    </div>
  );
}

function DraftText({
  text,
  inline = false,
}: {
  text: string;
  inline?: boolean;
}) {
  const node = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!node.current) return;
    if (inline) node.current.scrollTop = node.current.scrollHeight;
    else node.current.scrollLeft = node.current.scrollWidth;
  }, [text, inline]);
  return (
    <span
      ref={node}
      className={inline ? "inline-draft" : "draft-line"}
      title={text}
    >
      {text}
    </span>
  );
}

export function InlinePreview() {
  const [text, setText] = useState("");
  useEffect(() => {
    const p = listen<string>("aura://draft", (e) => setText(e.payload));
    return () => {
      void p.then((stop) => stop());
    };
  }, []);
  return <DraftText text={text} inline />;
}

export function RecordingBar() {
  const [state, setState] = useState<AppState | null>(null);
  const locale = state?.settings.ui_language || document.documentElement.lang;
  const l = (value: string) => localText(value, locale);
  const settingsRef = useRef<AppState["settings"] | null>(null);
  const [phase, setPhase] = useState<
    "idle" | "starting" | "recording" | "processing" | "recover" | "done" | "error"
  >("idle");
  const busy = useRef(false);
  const dismissed = useRef(false);
  const [message, setMessage] = useState("右 Alt 开始");
  const recording = useRef(false);
  const queuedFinish = useRef(false);
  const starting = useRef(false);
  const [mode, setMode] = useState<"dictate" | "edit" | "translate">("dictate");
  const [language, setLanguage] = useState("en");
  const [recordId, setRecordId] = useState("");
  const [preview, setPreview] = useState("");
  const [retryListening, setRetryListening] = useState(false);
  const [placement, setPlacement] = useState<"input" | "bar">("bar");
  const session = useRef(0);
  const latestPreview = useRef("");
  const caption = useCallback((text: string) =>
    invoke("inline_preview", { text }).catch(() => undefined), []);
  const selection = useRef("");
  const pending = useRef("");
  const hideTimer = useRef<number | undefined>(undefined);
  const clearHideTimer = () => window.clearTimeout(hideTimer.current);
  useEffect(() => clearHideTimer, []);

  const complete = useCallback((label: string) => {
    setMessage(label);
    setPhase("done");
    clearHideTimer();
    hideTimer.current = window.setTimeout(
      () => {
        void invoke("set_bar_visible", { visible: false });
        setPhase("idle");
      },
      label === "撤销改写" ? 3000 : 650,
    );
  }, []);

  const refresh = useCallback(async () => {
    const next = await api.state();
    settingsRef.current = next.settings;
    setState(next);
    return next;
  }, []);

  useEffect(() => {
    void ensureSidecar()
      .then(refresh)
      .then(({ settings }) => {
        if (settings.voice_shortcuts) {
          return invoke("configure_shortcuts", { shortcuts: settings.voice_shortcuts });
        }
      })
      .catch((error) => {
        setPhase("error");
        setMessage(String(error));
      });
  }, [refresh]);

  useEffect(() => {
    if (phase !== "recording") return;
    const currentSession = session.current;
    const id = window.setInterval(
      () =>
        void api
          .status(undefined, 1)
          .then((runtime) => {
            if (session.current !== currentSession || !recording.current) return;
            setState((current) =>
              current ? { ...current, runtime } : current,
            );
          })
          .catch(() => undefined),
      90,
    );
    return () => window.clearInterval(id);
  }, [phase, recordId]);

  useEffect(() => {
    if (phase !== "recording" || !recordId) return;
    const controller = new AbortController();
    const current = session.current;
    let timer = 0;
    let accumulated = "";
    const streaming = state?.settings.stt_provider === "qwen-message";
    async function fetchChunk() {
      try {
        const { text, snapshot } = await api.previewRecording(
          recordId,
          controller.signal,
        );
        if (
          controller.signal.aborted ||
          session.current !== current ||
          !recording.current
        )
          return;
        if (snapshot) {
          setPreview(text);
        } else if (text.trim()) {
          accumulated = (accumulated + " " + text.trim()).trim();
          setPreview(accumulated);
        }
      } catch {
        /* Final recognition uses the entire recording even if a partial request fails. */
      }
      if (!controller.signal.aborted)
        timer = window.setTimeout(() => void fetchChunk(), streaming ? 120 : 550);
    }
    timer = window.setTimeout(() => void fetchChunk(), streaming ? 120 : 1500);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [phase, recordId, state?.settings.stt_provider]);

  useEffect(() => {
    latestPreview.current = preview;
  }, [preview]);

  useEffect(() => {
    if (phase !== "recording" || placement !== "input" || mode === "edit") return;
    let stopped = false;
    let timer = 0;
    async function position() {
      if (stopped || !recording.current) return;
      await caption(latestPreview.current);
      if (!stopped) timer = window.setTimeout(() => void position(), 150);
    }
    void position();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      void caption("");
    };
  }, [phase, placement, mode, caption]);

  useEffect(() => {
    if (retryListening && phase === "recording" &&
        (preview.trim() || (state?.runtime.volume ?? 0) >= 50)) {
      setRetryListening(false);
    }
  }, [retryListening, phase, preview, state?.runtime.volume]);

  const start = useCallback(
    async (action: "dictate" | "translate" = "dictate", retry = false) => {
      if (recording.current || busy.current) return;
      busy.current = true;
      try {
        // Capture a possible selection for the default Right Alt action too.
        // With a selection it becomes rewrite, without one it remains dictation.
        const captureSelection = action !== "translate";
        starting.current = true;
        queuedFinish.current = false;
        session.current++;
        dismissed.current = false;
        clearHideTimer();
        const settings = settingsRef.current;
        if (!retry) setMode(action);
        setPlacement(settings?.preview_mode ?? "bar");
        latestPreview.current = "";
        setPreview("");
        setRetryListening(retry);
        setRecordId("");
        pending.current = "";
        if (!retry) selection.current = "";
        setPhase("starting");
        setMessage(retry ? "未听清" : "正在启动录音");
        const [target, started] = await Promise.allSettled([
          retry ? Promise.resolve(selection.current) : invoke<string | null>("set_bar_visible", {
            visible: true,
            editing: captureSelection,
            translating: action === "translate",
          }),
          settings ? api.startRecording() : ensureSidecar().then(api.startRecording),
        ]);
        if (dismissed.current) {
          if (started.status === "fulfilled") await api.cancelRecording();
          await invoke("set_bar_visible", { visible: false });
          return;
        }
        if (started.status === "rejected") throw started.reason;
        const payload = started.value;
        selection.current = target.status === "fulfilled" ? target.value || "" : "";
        settingsRef.current = payload.state.settings;
        setLanguage(payload.state.settings.translation_language ?? "en");
        setPlacement(payload.state.settings.preview_mode ?? "bar");
        const effectiveMode =
          action === "translate"
            ? "translate"
            : selection.current
              ? "edit"
              : "dictate";
        setMode(effectiveMode);
        setMessage(effectiveMode === "edit" ? "说出修改要求" : "正在聆听");
        recording.current = true;
        setState(payload.state);
        setRecordId(payload.recording_id);
        setPhase("recording");
      } catch (error) {
        recording.current = false;
        if (!dismissed.current) {
          setRetryListening(false);
          setPhase("error");
          setMessage(error instanceof Error ? error.message : String(error));
        }
      } finally {
        starting.current = false;
        busy.current = false;
      }
    },
    [],
  );

  const finish = useCallback(async () => {
    if (!recording.current || busy.current) return;
    busy.current = true;
    recording.current = false;
    setPhase("processing");
    setMessage("正在转写…");
    let retry = false;
    try {
      // Check at the end shortcut, before recognition or editing can finish.
      // If focus is lost, returning to the field later must not trigger a paste.
      const target = placement === "input" ? hasFocusedDictationTarget() : Promise.resolve(true);
      void caption("");
      const stopped = await api.stopRecording(
        true,
        selection.current,
        mode === "translate" ? language : "",
      );
      setState(stopped.state);
      const payload = await pollProcessingJob({
        jobId: stopped.job.id,
        getJob: api.job,
        onUpdate: (result) => setState(result.state),
        signal: new AbortController().signal,
        pollIntervalMs: 45,
      });
      if (dismissed.current) return;
      if (payload.job.error) throw new Error(payload.job.error);
      const output = payload.job.compiled;
      if (!output.trim()) throw new Error("没有可输入的文字");
      pending.current = output;
      const copied = await copyText(output).then(() => true, () => false);
      const canInsert = await target;
      if (dismissed.current) return;
      if (canInsert && await insertText(output).catch(() => false)) {
        if (!dismissed.current)
          complete(selection.current ? "撤销改写" : "已输入");
      } else if (copied && !dismissed.current) {
        complete("已复制");
      } else if (!dismissed.current) {
        setPhase("recover");
        setMessage("复制失败，点击重试");
      }
    } catch (error) {
      if (!dismissed.current) {
        const detail = error instanceof Error ? error.message : String(error);
        retry = /recordingTooQuiet|^Recording volume is too low:|^No audio was recorded\./i.test(detail);
        if (!retry) {
          setPhase("error");
          setMessage(detail);
        }
      }
    } finally {
      busy.current = false;
    }
    if (retry && !dismissed.current) {
      await start(mode === "translate" ? "translate" : "dictate", true);
    }
  }, [complete, mode, language, placement, caption, start]);

  useEffect(() => {
    if (phase === "recording" && queuedFinish.current) {
      queuedFinish.current = false;
      void finish();
    }
  }, [phase, finish]);

  const cancel = useCallback(async () => {
    clearHideTimer();
    dismissed.current = true;
    session.current++;
    queuedFinish.current = false;
    void caption("");
    await invoke("set_bar_visible", { visible: false });
    selection.current = "";
    if (!busy.current && recording.current) {
      busy.current = true;
      try {
        await api.cancelRecording();
      } finally {
        recording.current = false;
        busy.current = false;
      }
    }
    setPhase("idle");
    setMessage("右 Alt 开始");
  }, [caption]);

  const toggle = useCallback(
    (action: "dictate" | "translate" = "dictate") => {
      if (starting.current) {
        queuedFinish.current = true;
        return;
      }
      return recording.current ? finish() : start(action);
    },
    [finish, start],
  );

  const toggleRef = useRef(toggle);
  useEffect(() => {
    toggleRef.current = toggle;
  }, [toggle]);

  useEffect(() => {
    let disposed = false;
    let draining = false;
    async function drain() {
      if (draining || disposed) return;
      draining = true;
      try {
        while (!disposed) {
          const action = await invoke<string | null>("take_overlay_shortcut");
          if (!action || disposed) break;
          void toggleRef.current(action === "aura://record-translate" ? "translate" : "dictate");
        }
      } catch (error) {
        if (!disposed) console.error("Aura shortcut retrieval failed", error);
      } finally {
        draining = false;
      }
    }
    const listener = listen("aura://shortcut-ready", drain);
    void listener.then(drain).catch(() => undefined);
    // The recording WebView starts hidden. Read pending shortcuts even if
    // it missed the event that would have started the first recording.
    const poll = window.setInterval(() => void drain(), 250);
    return () => {
      disposed = true;
      window.clearInterval(poll);
      void listener.then(stop => stop()).catch(() => undefined);
    };
  }, []);

  const copyPending = async () => {
    try {
      await copyText(pending.current);
      complete("已复制");
    } catch {
      setMessage("复制失败，点击重试");
    }
  };

  const undo = async () => {
    if (busy.current) return;
    busy.current = true;
    clearHideTimer();
    const restored = await invoke<boolean>("undo_edit").catch(() => false);
    busy.current = false;
    if (!dismissed.current) complete(restored ? "已撤销" : "选区已变");
  };
  const canUndo = phase === "done" && message === "撤销改写";
  const active = phase === "recording";
  const noSpeech = retryListening && (phase === "starting" || active);
  let action = toggle;
  let actionLabel = active
    ? "完成听写"
    : `${l("开始听写")}（${state?.settings.voice_shortcuts?.dictate ?? "RightAlt"}）`;
  if (phase === "recover") {
    action = copyPending;
    actionLabel = "复制结果";
  } else if (canUndo) {
    action = undo;
    actionLabel = "撤销改写";
  }
  return (
    <div className="voice-shell">
      {mode === "translate" && (
        <div className="translation-strip">
          <span>文 A</span>{l("翻译为")}{" "}
          <strong className="translation-target">
            {languageNames(locale).find(([id]) => id === language)?.[1] ?? language}
          </strong>
        </div>
      )}
      <main className={`recording-float ${noSpeech ? "error" : phase}`}>
        <button
          className="float-action cancel"
          title={l("取消并隐藏")}
          aria-label={l("取消并隐藏")}
          onClick={() => void cancel()}
        >
          <X size={15} />
        </button>
        <button
          className="float-wave-button"
          title={l(noSpeech ? "未听清" : message)}
          aria-label={l(noSpeech ? "未听清" : message)}
          disabled={phase === "processing"}
          onClick={() => void action()}
        >
          {phase === "processing" ? (
            <span className="float-status"><LoaderCircle size={13} className="float-spinner" />{l("处理中")}</span>
          ) : noSpeech ? (
            <small>{l("未听清")}</small>
          ) : phase === "starting" ? (
            <span className="float-status"><LoaderCircle size={13} className="float-spinner" />{l("启动中")}</span>
          ) : phase === "recover" ? (
            <small>{l("点此复制")}</small>
          ) : phase === "error" ? (
            <small>
              {l(/volume is too low|recordingTooQuiet|No audio/i.test(message)
                ? "未听清"
                : /too short/i.test(message)
                  ? "录音太短"
                  : message.includes("选中")
                    ? "先选文字"
                    : selection.current
                      ? "改写失败"
                      : "转写失败")}
            </small>
          ) : phase === "done" ? (
            <small>{l(message)}</small>
          ) : active && preview && placement === "bar" ? (
            <DraftText text={preview} />
          ) : (
            <Waveform locale={locale} volume={state?.runtime.volume || 0} active={active} />
          )}
        </button>
        <button
          className="float-action confirm"
          disabled={phase === "processing"}
          title={l(actionLabel)}
          aria-label={l(actionLabel)}
          onClick={() => void action()}
        >
          {canUndo ? (
            <Undo2 size={14} />
          ) : phase === "recover" ? (
            <Copy size={14} />
          ) : active ? (
            <Check size={16} />
          ) : (
            <Mic size={14} />
          )}
        </button>
      </main>
    </div>
  );
}
