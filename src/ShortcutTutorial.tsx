import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, AudioLines, RotateCcw } from "lucide-react";
import { defaultKeys, keyLabel } from "./VoicePreferences";
import { localText } from "./interfaceText";

const pages = [
  {
    title: "语音听写",
    hint: "把光标放进输入框，按一次开始说话，再按一次结束。",
    action: "dictate",
    before: "",
    spoken: "嗯，明天下午三点开会",
    result: "明天下午三点开会。",
  },
  {
    title: "选区改写",
    hint: "先选中文字，再按快捷键说出修改要求，按同一快捷键结束。",
    action: "dictate",
    before: "周三下午开会。",
    spoken: "把周三改成周四",
    result: "周四下午开会。",
  },
  {
    title: "语音翻译",
    hint: "按一次开始，按同一组合键结束。目标语言在设置里选择。",
    action: "translate",
    before: "",
    spoken: "谢谢你的帮助",
    result: "Thanks for your help.",
  },
] as const;

export function ShortcutTutorial({
  keys,
  onDismiss,
}: {
  keys: typeof defaultKeys;
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const drag = useRef<number>();
  const [page, setPage] = useState(0);
  const [replay, setReplay] = useState(0);
  const last = page === pages.length - 1;
  const go = (direction: number) =>
    setPage(current => Math.min(pages.length - 1, Math.max(0, current + direction)));

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog ref={dialog} className="shortcut-tutorial" aria-labelledby="shortcut-tutorial-title"
      onCancel={event => { event.preventDefault(); event.stopPropagation(); onDismiss(); }}
      onKeyDown={event => {
        if (event.key === "Escape") event.stopPropagation();
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          go(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}>
      <header>
        <h2 id="shortcut-tutorial-title">{localText("使用教程")}</h2>
        <span>{page + 1} / {pages.length}</span>
      </header>
      <div className="tutorial-viewport"
        onPointerDown={event => {
          drag.current = event.clientX;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerCancel={() => { drag.current = undefined; }}
        onPointerUp={event => {
          const start = drag.current;
          drag.current = undefined;
          if (start === undefined) return;
          const delta = event.clientX - start;
          if (Math.abs(delta) > 45) go(delta < 0 ? 1 : -1);
        }}>
        <div className="tutorial-track" style={{ transform: `translateX(-${page * 100}%)` }}>
          {pages.map((item, index) => (
            <section key={item.title} className="tutorial-page" aria-hidden={index !== page}>
              <h3>{localText(item.title)}</h3>
              <p>{localText(item.hint)}</p>
              <div key={index === page ? replay : "idle"} className="tutorial-demo"
                data-playing={index === page} aria-hidden="true">
                <div className="tutorial-field">
                  <span className="tutorial-before">{item.before ? <mark>{localText(item.before)}</mark> : <i />}</span>
                  <span className="tutorial-result">{localText(item.result)}</span>
                </div>
                <div className="tutorial-voice">
                  <AudioLines size={19} />
                  <span>{localText(item.spoken)}</span>
                </div>
                <div className="tutorial-keys">
                  <kbd>{keyLabel(keys[item.action])}</kbd>
                  <span className="tutorial-press">
                    <span>{localText("开始")}</span>
                    <span>{localText("结束")}</span>
                  </span>
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>
      <nav className="tutorial-controls" aria-label={localText("使用教程")}>
        <button type="button" aria-label={localText("上一页")} title={localText("上一页")}
          disabled={page === 0} onClick={() => go(-1)}><ArrowLeft size={16} /></button>
        <div className="tutorial-dots">
          {pages.map((item, index) => (
            <button key={item.title} type="button" aria-label={localText(item.title)}
              aria-current={index === page ? "step" : undefined} onClick={() => setPage(index)} />
          ))}
        </div>
        <button type="button" aria-label={localText("重播演示")} title={localText("重播演示")}
          onClick={() => setReplay(value => value + 1)}><RotateCcw size={15} /></button>
      </nav>
      <footer>
        <button type="button" onClick={onDismiss}>{localText("跳过")}</button>
        <button type="button" className="primary" onClick={() => last ? onDismiss() : go(1)}>
          {localText(last ? "开始使用" : "下一页")}{!last && <ArrowRight size={15} />}
        </button>
      </footer>
    </dialog>
  );
}
