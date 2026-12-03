import { localText } from "./interfaceText";
import auraLogo from "../src-tauri/icons/32x32.png";
import {
  VoicePreferences,
  RewriteSkills,
  defaultKeys,
} from "./VoicePreferences";
import { invoke } from "@tauri-apps/api/core";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getVersion } from "@tauri-apps/api/app";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { openUrl } from "@tauri-apps/plugin-opener";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { useTranslation } from "react-i18next";
import {
  AudioLines,
  BookOpen,
  Download,
  Eye,
  EyeOff,
  Upload,
  Check,
  ChevronRight,
  Copy,
  History,
  Github,
  RefreshCw,
  Keyboard,
  Mic,
  Monitor,
  Pencil,
  Plus,
  Search,
  Settings2,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import {
  api,
  autostart,
  copyText,
  ensureSidecar,
  hideMainWindow,
  setTrayLanguage,
  type AppState,
  type DeviceInfo,
  type HistoryEntry,
  type Settings,
} from "./api";
import { setUiLanguage, UI_LANGUAGES, type UiLanguage } from "./i18n";
import "./preferences.css";
import deepseekLogo from "./assets/deepseek-logo.svg";

const labels = {
  autoLaunchMismatch: [
    "系统未启用此启动项。打开此开关可重新登记。",
    "系統未啟用此啟動項目。開啟此開關可重新登記。",
    "The system startup entry is inactive. Turn this on to register it again.",
    "システムの自動起動が無効です。オンにすると再登録できます。",
  ],
  autoLaunchUnavailable: [
    "无法读取系统的自启动状态。",
    "無法讀取系統的自動啟動狀態。",
    "Could not read the system startup status.",
    "システムの自動起動状態を取得できませんでした。",
  ],
  installUpdate: ["更新并重启", "更新並重新啟動", "Update and restart", "更新して再起動"],
  downloadingUpdate: ["正在下载更新…", "正在下載更新…", "Downloading update…", "更新をダウンロード中…"],
  installingUpdate: ["正在安装更新…", "正在安裝更新…", "Installing update…", "更新をインストール中…"],
  updateInstallError: ["安装更新失败，请重试。", "安裝更新失敗，請重試。", "Could not install the update. Try again.", "更新をインストールできませんでした。再試行してください。"],
  inputLevel: ["输入检测", "輸入檢測", "Input check", "入力の確認"],
  skills: ["改写 Skill", "改寫 Skill", "Rewrite skills", "書き換えスキル"],
  skillsHint: [
    "在选区改写时，根据口述要求匹配已启用的 Skill。",
    "依口述要求選用改寫技能。",
    "Match enabled skills to spoken editing requests.",
    "編集の指示に応じてスキルを選択します。",
  ],
  general: ["通用设置", "一般設定", "Preferences", "一般設定"],
  history: ["听写历史", "聽寫記錄", "History", "履歴"],
  dictionary: ["个人词典", "個人詞典", "Dictionary", "ユーザー辞書"],
  service: ["模型服务", "模型服務", "Models", "モデル"],
  generalHint: [
    "调整听写、麦克风和桌面偏好。",
    "調整聽寫、麥克風和桌面偏好。",
    "Set up dictation, your microphone and desktop preferences.",
    "音声入力、マイク、表示を設定します。",
  ],
  dictate: ["语音输入", "語音輸入", "Dictate", "音声入力"],
  dictateHint: [
    "按一次开始，再按一次写入光标处。",
    "按一下開始，再按一下輸入。",
    "Press once to record and again to insert.",
    "一度押して録音、もう一度押して入力。",
  ],
  edit: ["选区改写", "選取改寫", "Edit selection", "選択範囲の編集"],
  editHint: [
    "选中文字，说出你想怎么改。",
    "選取文字，說出修改要求。",
    "Select text and say what to change.",
    "テキストを選び、変更を伝えます。",
  ],
  audio: ["音频输入", "音訊輸入", "Audio input", "音声入力デバイス"],
  preferences: ["桌面偏好", "桌面偏好", "Desktop", "デスクトップ"],
  saved: ["已保存", "已儲存", "Saved", "保存しました"],
  testing: ["正在测试…", "正在測試…", "Testing…", "テスト中…"],
  micOk: [
    "已收到麦克风声音",
    "已收到麥克風聲音",
    "Microphone signal detected",
    "音声を検出しました",
  ],
  micLow: [
    "音量偏低，请检查输入设备",
    "音量偏低，請檢查輸入裝置",
    "Low signal. Check the input device.",
    "入力音量が低いです",
  ],
  dictionaryHint: [
    "添加人名、项目名和术语，帮助语音识别采用正确拼写。",
    "新增人名、專案名稱和術語，協助語音辨識採用正確拼寫。",
    "Add names and terms to guide spelling during speech recognition.",
    "名前や専門用語を登録し、音声認識で正しい表記を優先します。",
  ],
  word: [
    "输入一个词，例如 WebView2",
    "輸入詞語，例如 WebView2",
    "Add a term, e.g. WebView2",
    "用語を入力（例 WebView2）",
  ],
  emptyWords: [
    "词典里还没有词条",
    "詞典尚無詞條",
    "Your dictionary is empty",
    "辞書に単語がありません",
  ],
  search: [
    "搜索原话或整理结果",
    "搜尋原話或整理結果",
    "Search transcripts and results",
    "発話や結果を検索",
  ],
  emptyHistory: [
    "没有找到听写记录",
    "沒有找到聽寫記錄",
    "No matching entries",
    "該当する履歴はありません",
  ],
  more: ["加载更多", "載入更多", "Load more", "さらに表示"],
  original: ["查看原话", "查看原話", "Show original", "元の発話を見る"],
  historyHint: [
    "找回、搜索和复制你说过的话。",
    "找回、搜尋和複製說過的話。",
    "Find and copy something you dictated.",
    "過去の音声入力を検索・コピーできます。",
  ],
  clear: [
    "清空所有历史？",
    "清空所有記錄？",
    "Clear all history?",
    "履歴をすべて消去しますか？",
  ],
  delete: [
    "删除这条记录？",
    "刪除這筆記錄？",
    "Delete this entry?",
    "この履歴を削除しますか？",
  ],
  cancel: ["取消", "取消", "Cancel", "キャンセル"],
  recognition: ["语音识别", "語音辨識", "Speech recognition", "音声認識"],
  text: [
    "文字整理与改写",
    "文字整理與改寫",
    "Text cleanup and editing",
    "文章の整形と編集",
  ],
  serviceHint: [
    "选择将录音转成文字、再整理成稿的服务。",
    "選擇轉錄與文字整理服務。",
    "Choose how to transcribe recordings and edit the resulting text.",
    "音声の文字起こしと文章の編集に使うサービスを選びます。",
  ],
  backend: ["设置", "設定", "Settings", "設定"],
  provider: ["服务提供方", "服務提供者", "Provider", "プロバイダー"],
  ready: ["已连接", "已連線", "Connected", "接続済み"],
} as const;
type Page = "skills" | "general" | "history" | "dictionary" | "service";
type Label = keyof typeof labels;
type Words = (key: Label) => string;
const pages = {
  general: Settings2,
  history: History,
  dictionary: BookOpen,
  skills: Pencil,
  service: SlidersHorizontal,
};
const message = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

function Row({
  title,
  detail,
  children,
}: {
  title: string;
  detail?: string;
  children: ReactNode;
}) {
  return (
    <div className="pref-row">
      <div>
        <strong>{title}</strong>
        {detail && <small>{detail}</small>}
      </div>
      <div className="pref-control">{children}</div>
    </div>
  );
}
function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="pref-section">
      <h2>
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}
function Toggle({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="pref-switch"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      disabled={disabled}
      onClick={onChange}
    >
      <i />
    </button>
  );
}

export default function App() {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState<Page>("general");
  const [state, setState] = useState<AppState>();
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [version, setVersion] = useState("");
  const [autoLaunchEnabled, setAutoLaunchEnabled] = useState<boolean | null>(null);
  const [updateCheck, setUpdateCheck] = useState<{
    message: string; update?: Update; pending?: boolean; progress?: number; transient?: boolean;
  }>();
  useEffect(() => {
    if (!updateCheck?.transient) return;
    const timer = window.setTimeout(() => {
      setUpdateCheck(current => current === updateCheck ? undefined : current);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [updateCheck]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mic, setMic] = useState("");
  const [micTesting, setMicTesting] = useState(false);
  const [micBusy, setMicBusy] = useState(false);
  const [micSamples, setMicSamples] = useState<number[]>([]);
  useEffect(() => {
    if (!micTesting) return;
    const controller = new AbortController();
    let timer: number | undefined;
    async function sample() {
      try {
        const { mic_test_volume = 0 } = await api.status(controller.signal, 1);
        if (!controller.signal.aborted) {
          setMicSamples((values) => [...values.slice(-19), mic_test_volume]);
        }
      } catch {
        // The recording request reports microphone errors.
      }
      if (!controller.signal.aborted) timer = window.setTimeout(sample, 65);
    }
    timer = window.setTimeout(sample, 100);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [micTesting]);
  async function toggleMicTest() {
    setMicBusy(true);
    setMic(micTesting ? "正在结束测试…" : "正在打开麦克风…");
    try {
      if (micTesting) {
        await api.stopMicrophoneTest();
        setMicTesting(false);
        setMicSamples([]);
        setMic("测试已结束");
      } else {
        setMicSamples([]);
        await api.startMicrophoneTest();
        setMicTesting(true);
        setMic("请说话，观察波形是否随声音变化");
      }
    } catch (e) {
      setMic(`${localText("麦克风测试失败")} · ${message(e)}`);
    } finally {
      setMicBusy(false);
    }
  }
  const dictionaryFile = useRef<HTMLInputElement>(null);
  const [word, setWord] = useState("");
  const [wordDescription, setWordDescription] = useState("");
  const [wordDomain, setWordDomain] = useState("");
  const [editingWord, setEditingWord] = useState("");
  const resetWord = () => {
    setWord("");
    setWordDescription("");
    setWordDomain("");
    setEditingWord("");
  };
  const [refreshId, setRefreshId] = useState(0);
  const generation = useRef(0);
  const saving = useRef(false);
  const s = state?.settings;
  const lang =
    ({ "zh-CN": 0, "zh-TW": 1, en: 2, ja: 3 } as Record<string, number>)[
      s?.ui_language || i18n.language
    ] ?? 0;
  const w: Words = (key) => labels[key][lang];
  const checking = useRef(false);
  const startupChecked = useRef(false);
  useEffect(() => {
    if (version && !startupChecked.current) {
      startupChecked.current = true;
      void checkUpdates(true);
    }
  }, [version]);
  async function checkUpdates(quiet = false) {
    if (checking.current) return;
    checking.current = true;
    if (!quiet) setUpdateCheck({ message: t("general.checking"), pending: true });
    try {
      await updateCheck?.update?.close();
      const update = await check({ timeout: 15_000 });
      setUpdateCheck(update
        ? { message: "", update }
        : quiet ? undefined : { message: t("general.latest"), transient: true });
    } catch {
      if (!quiet) setUpdateCheck({ message: t("general.updateError") });
    } finally {
      checking.current = false;
    }
  }
  async function installUpdate(update: Update) {
    let received = 0;
    let total: number | undefined;
    const downloading = w("downloadingUpdate");
    setUpdateCheck({ message: downloading, pending: true });
    try {
      await update.downloadAndInstall((event) => {
        if (event.event === "Started") total = event.data.contentLength;
        if (event.event === "Progress") {
          received += event.data.chunkLength;
          if (total) {
            setUpdateCheck({
              message: downloading, pending: true,
              progress: Math.min(100, Math.floor(received * 100 / total)),
            });
          }
        }
        if (event.event === "Finished") {
          setUpdateCheck({ message: w("installingUpdate"), pending: true });
        }
      });
    } catch {
      setUpdateCheck({ message: w("updateInstallError"), update });
    }
  }
  const refresh = useCallback(async () => {
    const id = ++generation.current;
    try {
      await ensureSidecar();
      const [next, inputs, systemAutoLaunch] = await Promise.all([
        api.state(),
        api.devices().catch(() => ({ devices: [] })),
        autostart.isEnabled().catch(() => null),
      ]);
      if (id !== generation.current || saving.current) return;
      setState(next);
      setDevices(inputs.devices);
      setAutoLaunchEnabled(systemAutoLaunch);
      setError("");
      setRefreshId((n) => n + 1);
    } catch (e) {
      if (id === generation.current) setError(message(e));
    }
  }, []);
  useEffect(() => {
    void refresh();
    void getVersion()
      .then(setVersion)
      .catch(() => undefined);
    const listener = listen("aura://shown", () => {
      void refresh();
    });
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") void hideMainWindow();
    };
    window.addEventListener("keydown", esc);
    return () => {
      generation.current++;
      void listener.then((stop) => stop()).catch(() => undefined);
      window.removeEventListener("keydown", esc);
    };
  }, [refresh]);
  useEffect(() => {
    if (!s) return;
    void setUiLanguage(s.ui_language);
    void setTrayLanguage(s.ui_language).catch(() => undefined);
  }, [s?.ui_language]);
  useEffect(() => {
    if (!s) return;
    const theme = s.ui_theme === "night" ? "dark" : "light";
    document.documentElement.style.colorScheme = theme;
    void getCurrentWindow().setTheme(theme).catch((error) => {
      console.error("Aura could not set the native window theme", error);
    });
  }, [s?.ui_theme]);

  const bindings = JSON.stringify(s?.voice_shortcuts ?? defaultKeys);
  useEffect(() => {
    if (s)
      void invoke("configure_shortcuts", {
        shortcuts: JSON.parse(bindings),
      }).catch((e) => setError(message(e)));
  }, [bindings, !!s]);

  const dictateShortcut = s?.voice_shortcuts?.dictate ?? defaultKeys.dictate;
  useEffect(() => {
    if (dictateShortcut !== "RightAlt") return;
    let rightAltPressed = false;
    const clear = () => { rightAltPressed = false; };
    const keydown = (event: KeyboardEvent) => {
      if (event.code !== "AltRight" || event.defaultPrevented || event.shiftKey || event.metaKey) {
        clear();
        return;
      }
      if (!event.repeat) rightAltPressed = true;
      event.preventDefault();
    };
    const keyup = (event: KeyboardEvent) => {
      if (event.code !== "AltRight" || !rightAltPressed) return;
      clear();
      event.preventDefault();
      // The system hook consumes a handled tap, so this only runs when
      // Windows delivered the physical tap to the focused settings window.
      void invoke("focused_right_alt").catch((error) => setError(message(error)));
    };
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", clear);
    };
  }, [dictateShortcut]);

  async function run(action: () => Promise<void>) {
    if (saving.current) return;
    saving.current = true;
    generation.current++;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(message(e));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  const general = async (values: Partial<Settings>) =>
    setState((await api.saveGeneral(values)).state);
  const speech = async (values: Partial<Settings>) =>
    setState((await api.saveSpeech(values)).state);
  const words = s?.vocabulary || [];
  const wordDetails = s?.vocabulary_details || {};
  const validWord = !!word.trim() &&
    (word.trim() === editingWord || !words.includes(word.trim())) &&
    (!!editingWord || words.length < 200);
  const description = {
    general: "generalHint",
    history: "historyHint",
    dictionary: "dictionaryHint",
    skills: "skillsHint",
    service: "serviceHint",
  } as const;
  return (
    <main className="preferences" data-dark={s?.ui_theme === "night"}>
      <aside className="pref-sidebar">
        <div className="pref-brand">
          <span>
            <AudioLines size={21} />
          </span>
          Aura
        </div>
        <nav aria-label={w("backend")}>
          {(Object.keys(pages) as Page[]).map((id) => {
            const Icon = pages[id];
            return (
              <button
                key={id}
                aria-current={page === id ? "page" : undefined}
                onClick={() => {
                  setPage(id);
                  setError("");
                }}
              >
                <Icon size={17} />
                {w(id)}
              </button>
            );
          })}
        </nav>
        <footer>
          <div className="footer-brand"><img src={auraLogo} alt="" /><span><strong>Aura</strong><small>{version && `v${version}`}</small></span></div>
          <button
            className="pref-github"
            aria-label="Aura GitHub"
            title="Aura GitHub"
            onClick={() => void openUrl("https://github.com/kgnbkgnb666/Aura").catch((e) => setError(message(e)))}
          >
            <Github size={14} />
          </button>
          <button
            className="pref-update" data-available={!!updateCheck?.update}
            aria-label={t("general.checkUpdates")}
            title={t("general.checkUpdates")}
            disabled={!version || updateCheck?.pending}
            onClick={() => void checkUpdates()}
          >
            <RefreshCw size={14} />
          </button>
        </footer>
        {updateCheck && (
          <div className="pref-update-result" data-transient={updateCheck.transient} aria-live="polite">
            <span>{updateCheck.message || (updateCheck.update && t("general.available", {version: updateCheck.update.version}))}</span>
            {updateCheck.progress !== undefined && (
              <progress max={100} value={updateCheck.progress} aria-label={w("downloadingUpdate")} />
            )}
            {updateCheck.update && (
              <button onClick={() => {
                if (updateCheck.update) void installUpdate(updateCheck.update);
              }}>{w("installUpdate")}</button>
            )}
          </div>
        )}
      </aside>
      <article className="pref-content" key={page}>
        <header>
          <h1>{w(page)}</h1>
          <p>{w(description[page])}</p>
        </header>
        {error && (
          <div role="alert" className="pref-alert">
            {error}
            {!s && (
              <button onClick={() => void refresh()}>
                {t("common.refresh")}
              </button>
            )}
          </div>
        )}
        {!s ? (
          <p role="status">…</p>
        ) : (
          <fieldset disabled={busy} className="pref-fields">
            {page === "general" && (
              <>
                <Section
                  title={t("tabs.shortcuts")}
                  icon={<Keyboard size={16} />}
                >
                  <VoicePreferences
                    settings={s}
                    save={(v) => void run(() => general(v))}
                  />
                </Section>
                <Section title={w("audio")} icon={<Mic size={16} />}>
                  <Row title={t("speech.microphone")}>
                    <select
                      aria-label={t("speech.microphone")}
                      value={devices.find((device) =>
                        device.index === s.input_device_index ||
                        (s.input_device_index != null && device.legacy_indexes?.includes(s.input_device_index)),
                      )?.index ?? ""}
                      onChange={(e) => {
                        const v = e.target.value;
                        void run(async () => {
                          await speech({
                            input_device_index: v === "" ? null : Number(v),
                          });
                          setMic("");
                        });
                      }}
                    >
                      <option value="">{t("speech.defaultInput")}</option>
                      {devices.map((d) => (
                        <option key={d.index} value={d.index}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </Row>
                  <Row title={w("inputLevel")} detail={localText(mic, s.ui_language) || undefined}>
                    <div className="mic-wave" role="img" aria-label={localText("麦克风实时音量", s.ui_language)}>
                      {Array.from({ length: 20 }, (_, index) => {
                        const level = micSamples[index - 20 + micSamples.length] || 0;
                        return <i key={index} style={{ height: 2 + Math.min(1, Math.sqrt(level / 1800)) * 22 }} />;
                      })}
                    </div>
                    <button
                      disabled={micBusy}
                      onClick={() => void toggleMicTest()}
                    >
                      <AudioLines size={14} />
                      {micTesting ? localText("结束测试", s.ui_language) : t("speech.testMic")}
                    </button>
                  </Row>
                </Section>
                <Section title={w("preferences")} icon={<Monitor size={16} />}>
                  <Row title={t("general.style")}>
                    <select
                      aria-label={t("general.style")}
                      value={s.ui_theme}
                      onChange={(e) =>
                        void run(() =>
                          general({
                            ui_theme: e.target.value as Settings["ui_theme"],
                          }),
                        )
                      }
                    >
                      <option value="morning">{t("general.morning")}</option>
                      <option value="night">{t("general.night")}</option>
                    </select>
                  </Row>
                  <Row title={t("general.language")}>
                    <select
                      aria-label={t("general.language")}
                      value={s.ui_language}
                      onChange={(e) =>
                        void run(() =>
                          general({
                            ui_language: e.target.value as UiLanguage,
                          }),
                        )
                      }
                    >
                      {UI_LANGUAGES.map((l) => (
                        <option key={l.value} value={l.value}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                  </Row>
                  <Row
                    title={t("general.autoLaunch")}
                    detail={autoLaunchEnabled === null
                      ? w("autoLaunchUnavailable")
                      : s.auto_launch && !autoLaunchEnabled
                        ? w("autoLaunchMismatch")
                        : undefined}
                  >
                    <Toggle
                      label={t("general.autoLaunch")}
                      checked={autoLaunchEnabled === true}
                      disabled={autoLaunchEnabled === null}
                      onChange={() =>
                        void run(async () => {
                          const next = !autoLaunchEnabled;
                          const previous = await autostart.isEnabled();
                          try {
                            if (next !== previous) {
                              await (next ? autostart.enable() : autostart.disable());
                            }
                            try {
                              await general({ auto_launch: next });
                            } catch (e) {
                              if (next !== previous) {
                                await (previous ? autostart.enable() : autostart.disable());
                              }
                              throw e;
                            }
                          } finally {
                            setAutoLaunchEnabled(await autostart.isEnabled().catch(() => null));
                          }
                        })
                      }
                    />
                  </Row>
                </Section>
              </>
            )}
            {page === "skills" && (
              <RewriteSkills
                settings={s}
                save={async (skills) => {
                  setBusy(true);
                  try {
                    await general({ rewrite_skills: skills });
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            )}
            {page === "dictionary" && (
              <>
                <div className="skill-tools">
                  <button type="button" onClick={() => dictionaryFile.current?.click()}>
                    <Upload size={14} />
                    {localText("导入")} TXT
                  </button>
                  <button type="button" disabled={!words.length} onClick={() => void run(() => invoke("export_dictionary", {words}))}>
                    <Download size={14} />
                    {localText("导出")} TXT
                  </button>
                  <input ref={dictionaryFile} hidden type="file" accept=".txt,text/plain" onChange={e => {
                    const file = e.target.files?.[0]; e.target.value = "";
                    if (file) void run(async () => {
                      if (file.size > 1024 * 1024) throw Error("TXT ≤ 1 MB");
                      const terms = (await file.text()).split(/\r\n|\n|\r/).map(v => v.trim()).filter(Boolean);
                      await general({vocabulary: Array.from(new Set([...words, ...terms]))});
                    });
                  }} />
                </div>
                <form
                  className="dictionary-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const v = word.trim();
                    if (!validWord) return;
                    void run(async () => {
                      const details = { ...wordDetails };
                      if (editingWord) delete details[editingWord];
                      if (wordDescription.trim() || wordDomain.trim()) {
                        details[v] = { description: wordDescription.trim(), domain: wordDomain.trim() };
                      }
                      const vocabulary = editingWord
                        ? words.map(item => item === editingWord ? v : item)
                        : [...words, v];
                      await general({
                        vocabulary,
                        vocabulary_details: details,
                      });
                      resetWord();
                    });
                  }}
                >
                  <div className="pref-add">
                    <input aria-label={w("word")} placeholder={w("word")}
                      value={word} maxLength={80} onChange={(e) => setWord(e.target.value)} />
                    {editingWord && <button type="button" onClick={resetWord}>{t("common.cancel")}</button>}
                    <button className="primary" disabled={!validWord}>
                      {!editingWord && <Plus size={15} />}
                      {t(editingWord ? "common.save" : "common.add")}
                    </button>
                  </div>
                  <div className="pref-add dictionary-details">
                    <input aria-label={localText("词条说明（可选）")} placeholder={localText("词条说明（可选）")}
                      value={wordDescription} maxLength={160} onChange={(e) => setWordDescription(e.target.value)} />
                    <input aria-label={localText("相关领域（可选）")} placeholder={localText("相关领域（可选）")}
                      value={wordDomain} maxLength={48} onChange={(e) => setWordDomain(e.target.value)} />
                  </div>
                </form>
                <div className="pref-list dictionary-list">
                  {words.length === 0 ? (
                    <div className="pref-empty">
                      <BookOpen />
                      {w("emptyWords")}
                    </div>
                  ) : (
                    words.map((v) => (
                      <Row key={v} title={v} detail={wordDetails[v]?.domain}>
                        <button type="button" aria-label={localText("编辑词条") + " " + v}
                          onClick={() => {
                            setEditingWord(v);
                            setWord(v);
                            setWordDescription(wordDetails[v]?.description ?? "");
                            setWordDomain(wordDetails[v]?.domain ?? "");
                          }}>
                          <Pencil size={14} />
                        </button>
                        <button
                          aria-label={t("common.delete") + " " + v}
                          onClick={() =>
                            void run(() =>
                              general({ vocabulary: words.filter((x) => x !== v) }).then(() => {
                                if (editingWord === v) resetWord();
                              }),
                            )
                          }
                        >
                          <X size={14} />
                        </button>
                      </Row>
                    ))
                  )}
                </div>
              </>
            )}
            {page === "history" && (
              <HistoryPage
                w={w}
                state={state!}
                refreshId={refreshId}
                run={run}
                update={setState}
                toggle={() =>
                  void run(() => general({ save_history: !s.save_history }))
                }
              />
            )}
            {page === "service" && (
              <Services
                w={w}
                s={s}
                run={run}
                update={setState}
              />
            )}
          </fieldset>
        )}
      </article>
    </main>
  );
}

type Run = (action: () => Promise<void>) => Promise<void>;
type ApiKeyField = "qwen_api_key" | "deepseek_api_key" | "custom_api_key";

function ApiKeyInput({ field, label, value, onChange, onError }: {
  field: ApiKeyField;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onError: (error: unknown) => void;
}) {
  const [visible, setVisible] = useState(false);
  const [revealed, setRevealed] = useState("");
  const [loading, setLoading] = useState(false);
  const request = useRef<AbortController>();
  const stored = value === "********";
  useEffect(() => {
    return () => request.current?.abort();
  }, []);

  async function toggle() {
    if (visible) {
      setVisible(false);
      setRevealed("");
      return;
    }
    if (stored) {
      const controller = new AbortController();
      request.current = controller;
      setLoading(true);
      try {
        const result = await api.revealApiKey(field, controller.signal);
        if (controller.signal.aborted) return;
        setRevealed(result.value);
      } catch (error) {
        if (!controller.signal.aborted) onError(error);
        return;
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    setVisible(true);
  }

  const action = localText(visible ? "隐藏密钥" : "显示密钥");
  return (
    <div className="api-key-input">
      <input type={visible ? "text" : "password"} aria-label={label}
        autoComplete="off" spellCheck={false} readOnly={loading}
        value={visible && stored ? revealed : value} onFocus={e => e.target.select()}
        onChange={e => onChange(e.target.value)} />
      <button type="button" disabled={loading || !value} aria-label={action}
        aria-pressed={visible} title={action} onClick={() => void toggle()}>
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

function Services({
  w,
  s,
  run,
  update,
}: {
  w: Words;
  s: Settings;
  run: Run;
  update: (v: AppState) => void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(s);
  const [keyRevision, setKeyRevision] = useState(0);
  const [feedback, setFeedback] = useState({ text: "", transient: false });
  const setStatus = (text: string, transient = false) => setFeedback({ text, transient });
  useEffect(() => {
    if (!feedback.transient) return;
    const timer = window.setTimeout(() => setFeedback(current =>
      current === feedback ? { text: "", transient: false } : current), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);
  const l = (key: string) => localText(key, s.ui_language);
  const notice = useRef<HTMLDivElement>(null);
  useEffect(() => { if (feedback.text) notice.current?.scrollIntoView({ block: "nearest" }); }, [feedback]);
  const [textProvider, setTextProvider] = useState(s.llm_provider === "deepseek" ? "deepseek" : "custom");
  const custom = textProvider === "custom";
  const deepseek = textProvider === "deepseek";
  const savedCustomUrl = custom ? s.llm_base_url : s.custom_base_url;
  const [customUrl, setCustomUrl] = useState(savedCustomUrl || "");
  const [customModel, setCustomModel] = useState((custom ? s.llm_model : s.custom_model) || "");
  const keyField = deepseek ? "deepseek_api_key" : "custom_api_key";
  const keyLabel = "API Key";
  const field = (key: keyof Settings, value: string) => {
    setStatus("");
    setDraft((v) => ({ ...v, [key]: value }));
  };
  async function save(test: boolean) {
    for (const url of [custom ? customUrl : null]) {
      if (url === null) continue;
      try {
        const parsed = new URL(url);
        if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash) throw Error();
      } catch { setStatus(l("请填写服务商的有效 URL")); return; }
    }
    if (custom && !customModel.trim()) {
      setStatus(l("请填写模型名称")); return;
    }
    setStatus(test ? w("testing") : "");
    const next = await api.saveLlm({
      [keyField]: draft[keyField] || "",
      qwen_api_key: draft.qwen_api_key,
      llm_provider: textProvider,
      ...(deepseek ? {llm_thinking_enabled: false} : {}),
      llm_base_url: deepseek ? "https://api.deepseek.com" : customUrl.trim(),
      llm_model: deepseek ? "deepseek-flash" : customModel.trim(),
    });
    update(next.state);
    setDraft(next.state.settings);
    setKeyRevision(value => value + 1);
    if (test) {
      const result = await api.testLlm();
      const summary = (r: {ok: boolean; error?: string}) => {
        if (r.ok) return w("ready");
        const error = r.error || "";
        if (/请填写|请先填写|notConfigured/.test(error)) return l("缺少密钥");
        if (/拒绝访问|invalidKey/.test(error)) return l("检查密钥");
        if (/超时|timeout/i.test(error)) return l("连接超时");
        return l("连接失败");
      };
      setStatus(`${l("语音")} · ${summary(result.asr)}　 ${l("文字")} · ${summary(result.llm)}`, true);
    } else setStatus(w("saved"));
  }
  async function submit(test: boolean) {
    try { await save(test); }
    catch (e) { setStatus(test ? l("连接失败") : message(e), test); }
  }
  return (
    <div className="services" onChangeCapture={() => setStatus("")}>
      {feedback.text && <div ref={notice} className="pref-alert" data-transient={feedback.transient} role="status">{feedback.text}</div>}
      <Section title={w("recognition")} icon={<Mic size={16} />}>
        <Row title={t("speech.model")} detail={localText("实时字幕与转写由千问提供")}>
          <span className="model-fixed">Qwen-Audio 3.1 ASR Message</span>
        </Row>
        <Row title="API Key">
          <ApiKeyInput key={keyRevision} field="qwen_api_key" label="ASR API Key" value={draft.qwen_api_key || ""}
            onChange={value => field("qwen_api_key", value)} onError={e => setStatus(message(e))} />
        </Row>
      </Section>
      <Section title={w("text")} icon={<SlidersHorizontal size={16} />}>
        <Row title={w("provider")} detail={localText("用于听写润色、翻译和选区改写")}>
          <div className="provider-select">
            {deepseek && <img className="deepseek-logo" src={deepseekLogo} alt="" />}
            <select aria-label={w("text")} value={textProvider} onChange={e => setTextProvider(e.target.value)}>
              <option value="deepseek">DeepSeek</option>
              <option value="custom">{l("自定义")}</option>
            </select>
          </div>
        </Row>
        {custom && <Row title="Base URL" detail={t("llm.customNote")}>
          <input aria-label="Base URL" value={customUrl} placeholder={l("服务商提供的 Base URL")}
            onChange={e => { setCustomUrl(e.target.value); field("custom_api_key", ""); }} />
        </Row>}
        <Row title={t("llm.modelName")}>
          <input aria-label={t("llm.modelName")} placeholder={t("llm.modelPlaceholder")}
            readOnly={deepseek} value={deepseek ? "deepseek-flash" : customModel}
            onChange={e => { setCustomModel(e.target.value); setStatus(""); }} />
        </Row>
        <Row key={keyField} title={keyLabel}>
          <ApiKeyInput key={keyRevision} field={keyField} label={keyLabel} value={draft[keyField] || ""}
            onChange={value => field(keyField, value)} onError={e => setStatus(message(e))} />
        </Row>
        <div className="pref-actions">

          <button onClick={() => void run(() => submit(true))}>
            {t("llm.testConnection")}
          </button>
          <button
            className="primary"
            onClick={() => void run(() => submit(false))}
          >
            {t("common.save")}
          </button>
        </div>
      </Section>
    </div>
  );
}

function HistoryPage({
  w,
  state,
  refreshId,
  run,
  update,
  toggle,
}: {
  w: Words;
  state: AppState;
  refreshId: number;
  run: Run;
  update: (s: AppState) => void;
  toggle: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState("");
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [more, setMore] = useState(false);
  const [pending, setPending] = useState("");
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);
  useEffect(() => {
    const n = ++seq.current;
    setLoading(true);
    setMore(false);
    const timer = window.setTimeout(() => {
      void api
        .entries(query, 0)
        .then((r) => {
          if (seq.current === n) {
            setEntries(r.entries);
            setMore(r.more);
            setError("");
          }
        })
        .catch((e) => {
          if (seq.current === n) setError(message(e));
        })
        .finally(() => {
          if (seq.current === n) setLoading(false);
        });
    }, 100);
    return () => {
      seq.current++;
      window.clearTimeout(timer);
    };
  }, [query, revision, refreshId]);
  const copy = (id: string, text: string) =>
    void run(async () => {
      await copyText(text);
      setCopied(id);
    });
  return (
    <>
      <Row title={t("general.saveHistory")}>
        <Toggle
          label={t("general.saveHistory")}
          checked={state.settings.save_history}
          onChange={toggle}
        />
      </Row>
      <div className="pref-search">
        <Search size={16} />
        <input
          aria-label={w("search")}
          placeholder={w("search")}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPending("");
          }}
        />
        <button
          disabled={!entries.length && !query}
          onClick={() => setPending("all")}
        >
          {t("common.clear")}
        </button>
      </div>
      {pending && (
        <div className="pref-confirm" role="alert">
          {w(pending === "all" ? "clear" : "delete")}
          <button onClick={() => setPending("")}>{w("cancel")}</button>
          <button
            onClick={() =>
              void run(async () => {
                update(
                  (pending === "all"
                    ? await api.clearHistory()
                    : await api.deleteEntry(pending)
                  ).state,
                );
                setPending("");
                setRevision((v) => v + 1);
              })
            }
          >
            {t("common.delete")}
          </button>
        </div>
      )}
      {error && <div role="alert">{error}</div>}
      {loading ? (
        <p>…</p>
      ) : entries.length === 0 ? (
        <div className="pref-empty">
          <History />
          {w("emptyHistory")}
        </div>
      ) : (
        entries.map((e) => (
          <section key={e.id} className="pref-entry">
            <header>
              <time>
                {new Date(e.created_at).toLocaleString(i18n.language)}
              </time>
              <div>
                <button
                  aria-label={t("common.copy")}
                  onClick={() =>
                    copy(e.id, e.compiled_text || e.raw_transcript)
                  }
                >
                  {copied === e.id ? <Check size={15} /> : <Copy size={15} />}
                </button>
                <button
                  aria-label={t("common.delete")}
                  onClick={() => setPending(e.id)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </header>
            <p>{e.compiled_text || e.raw_transcript}</p>
            {e.raw_transcript &&
              e.compiled_text &&
              e.compiled_text !== e.raw_transcript && (
                <details>
                  <summary>{w("original")}</summary>
                  <p>{e.raw_transcript}</p>
                </details>
              )}
          </section>
        ))
      )}
      {more && (
        <button
          onClick={() =>
            void run(async () => {
              const n = seq.current;
              const r = await api.entries(query, entries.length);
              if (n === seq.current) {
                setEntries((v) => [...v, ...r.entries]);
                setMore(r.more);
              }
            })
          }
        >
          {w("more")}
          <ChevronRight size={14} />
        </button>
      )}
    </>
  );
}
