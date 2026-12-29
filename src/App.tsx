import { useCallback, useEffect, useRef, useState } from "react";
import {
  Battle,
  type CharacterId,
  type CinematicKind,
  type HudState,
  type InputName,
} from "./game/engine";
import { ensureAudio, setMuted as setAudioMuted, sfx } from "./game/audio";
import tanjiroImg from "./assets/tanjiro.webp";
import giyuImg from "./assets/giyu.webp";
import handDemonImg from "./assets/hand-demon.webp";
import wisteriaBg from "./assets/wisteria-scene-v2.webp";
import { preloadSprites } from "./game/draw";
import skill1Clip from "./assets/skill1-cinematic.mp4";
import skill2Clip from "./assets/skill2-cinematic.mp4";
import cutin1Poster from "./assets/cutin-skill1.webp";
import cutin2Poster from "./assets/cutin-skill2.webp";
import giyuSkill2Clip from "./assets/giyu-skill2-cinematic.mp4";
import giyuSkill9Clip from "./assets/giyu-skill9-cinematic.mp4";
import giyuSkill10Clip from "./assets/giyu-skill10-cinematic.mp4";
import giyuSkill11Clip from "./assets/giyu-skill11-cinematic.mp4";

type Stats = {
  attempts: number;
  victories: number;
  bestTimeMs: number | null;
  lastResult: "victory" | "defeat" | null;
  lastDurationMs: number | null;
};

const STATS_KEY = "fujikasane-night-stats-v1";
// 战绩按角色分开存；旧键即炭治郎战绩（兼容归炭治郎），义勇用新键
const statsKey = (c: CharacterId) => (c === "giyu" ? `${STATS_KEY}-giyu` : STATS_KEY);
const EMPTY_STATS: Stats = {
  attempts: 0,
  victories: 0,
  bestTimeMs: null,
  lastResult: null,
  lastDurationMs: null,
};

function loadStats(character: CharacterId): Stats {
  try {
    const raw = localStorage.getItem(statsKey(character));
    if (!raw) return EMPTY_STATS;
    const parsed = JSON.parse(raw) as Partial<Stats>;
    return {
      attempts: typeof parsed.attempts === "number" ? parsed.attempts : 0,
      victories: typeof parsed.victories === "number" ? parsed.victories : 0,
      bestTimeMs: typeof parsed.bestTimeMs === "number" ? parsed.bestTimeMs : null,
      lastResult: parsed.lastResult === "victory" || parsed.lastResult === "defeat" ? parsed.lastResult : null,
      lastDurationMs: typeof parsed.lastDurationMs === "number" ? parsed.lastDurationMs : null,
    };
  } catch {
    return EMPTY_STATS;
  }
}

function saveStats(character: CharacterId, stats: Stats) {
  try {
    localStorage.setItem(statsKey(character), JSON.stringify(stats));
  } catch {
    // storage unavailable (private mode etc.): the game still runs
  }
}
type Screen = "menu" | "dialogue" | "battle" | "result";

function formatTime(ms: number | null): string {
  if (ms === null) return "—";
  const secs = Math.floor(ms / 1000);
  return `${Math.floor(secs / 60)}分${String(secs % 60).padStart(2, "0")}秒`;
}

type DialogueLine = { speaker: string; side: "left" | "right" | "none"; text: string };
const DIALOGUE: DialogueLine[] = [
  { speaker: "旁白", side: "none", text: "最终选拔之夜。藤袭山紫藤花开，山中囚着一只活了数十年的异形之鬼——手鬼。" },
  { speaker: "手鬼", side: "right", text: "嘿嘿嘿……花札耳饰的小鬼，又是鳞泷的弟子。他的弟子，我已经吃掉十三个了。" },
  { speaker: "灶门炭治郎", side: "left", text: "（这股气味浓得让人喘不过气……但是，我不能在这里停下。）" },
  { speaker: "灶门炭治郎", side: "left", text: "为了祢豆子，为了不再让任何人失去家人——我一定要活着回去！" },
  { speaker: "手鬼", side: "right", text: "来吧，小鬼！让我看看，你的脖子到底有多硬！" },
];

const DIALOGUE_GIYU: DialogueLine[] = [
  { speaker: "旁白", side: "none", text: "藤袭山紫藤花开。这一夜踏入山中的，不是选拔的少年，而是水柱——富冈义勇。" },
  { speaker: "手鬼", side: "right", text: "嘿嘿嘿……柱？柱的肉，一定比鳞泷的弟子们更补！" },
  { speaker: "富冈义勇", side: "left", text: "……吵死了。" },
  { speaker: "富冈义勇", side: "left", text: "生杀予夺之权，不在他人手中。水之呼吸——全十一型，葬送你。" },
  { speaker: "手鬼", side: "right", text: "来啊！让我看看柱的脖子，到底有多硬！" },
];

const CHARACTERS: {
  id: CharacterId; name: string; role: string; desc: string; img: string; alt: string;
}[] = [
  {
    id: "tanjiro", name: "灶门炭治郎", role: "最终选拔 · 少年剑士",
    desc: "壹之型水面斩击 + 贰之型水车，均衡好上手",
    img: tanjiroImg,
    alt: "灶门炭治郎立绘：酒红发、额头疤痕、花札耳饰、绿黑市松纹羽织，手持黑色日轮刀立于紫藤花下",
  },
  {
    id: "giyu", name: "富冈义勇", role: "水柱 · 全十一型",
    desc: "方向组合 + 长按拾壹凪，技能多、单发克制",
    img: giyuImg,
    alt: "富冈义勇立绘：黑发低马尾、左红右黄绿龟甲纹拼色羽织，冷峻持刀立于紫藤花下",
  },
];

export function App() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [battleKey, setBattleKey] = useState(0);
  const [lastRun, setLastRun] = useState<{ result: "victory" | "defeat"; durationMs: number } | null>(null);
  const [muted, setMutedState] = useState(() => localStorage.getItem("wisteria-muted") === "1");
  const [cutin, setCutinState] = useState(() => localStorage.getItem("wisteria-cutin") !== "0");
  const [showHelp, setShowHelp] = useState(false);
  const recordedRef = useRef(false);

  const [character, setCharacter] = useState<CharacterId>(() =>
    localStorage.getItem("wisteria-character") === "giyu" ? "giyu" : "tanjiro",
  );
  const [statsByChar, setStatsByChar] = useState<Record<CharacterId, Stats>>(() => ({
    tanjiro: loadStats("tanjiro"),
    giyu: loadStats("giyu"),
  }));
  const stats = statsByChar[character];

  const selectCharacter = useCallback((c: CharacterId) => {
    ensureAudio();
    sfx.ui();
    setCharacter(c);
    localStorage.setItem("wisteria-character", c);
  }, []);

  const recordRun = useCallback(
    (result: "victory" | "defeat", durationMs: number) => {
      setStatsByChar((prev) => {
        const cur = prev[character];
        const next: Stats = {
          attempts: cur.attempts + 1,
          victories: cur.victories + (result === "victory" ? 1 : 0),
          bestTimeMs:
            result === "victory"
              ? cur.bestTimeMs === null
                ? durationMs
                : Math.min(cur.bestTimeMs, durationMs)
              : cur.bestTimeMs,
          lastResult: result,
          lastDurationMs: durationMs,
        };
        saveStats(character, next);
        return { ...prev, [character]: next };
      });
    },
    [character],
  );

  const clearStats = useCallback(() => {
    saveStats(character, EMPTY_STATS);
    setStatsByChar((prev) => ({ ...prev, [character]: EMPTY_STATS }));
  }, [character]);

  // decode all battle sprites while the player is in the menu/dialogue,
  // so the first battle frame never waits on image loading
  useEffect(() => {
    preloadSprites();
  }, []);

  useEffect(() => {
    setAudioMuted(muted);
    localStorage.setItem("wisteria-muted", muted ? "1" : "0");
  }, [muted]);

  useEffect(() => {
    localStorage.setItem("wisteria-cutin", cutin ? "1" : "0");
  }, [cutin]);

  const startDialogue = useCallback(() => {
    ensureAudio();
    sfx.ui();
    setScreen("dialogue");
  }, []);

  const startBattle = useCallback(() => {
    ensureAudio();
    recordedRef.current = false;
    setBattleKey((k) => k + 1);
    setScreen("battle");
  }, []);

  const handleBattleEnd = useCallback(
    (result: "victory" | "defeat", durationMs: number) => {
      setLastRun({ result, durationMs });
      setScreen("result");
      if (!recordedRef.current) {
        recordedRef.current = true;
        recordRun(result, durationMs);
      }
    },
    [recordRun],
  );

  if (screen === "battle") {
    return (
      <BattleView
        key={`${battleKey}-${character}`}
        character={character}
        muted={muted}
        cutin={cutin}
        onToggleCutin={() => setCutinState((c) => !c)}
        onToggleMute={() => setMutedState((m) => !m)}
        onEnd={handleBattleEnd}
        onRestart={startBattle}
        onExit={() => setScreen("menu")}
      />
    );
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[var(--bg)] text-[var(--text)]">
      <img src={wisteriaBg} alt="" className="absolute inset-0 h-full w-full object-cover" />
      {/* skill cinematics preload during menu/dialogue so casting never waits */}
      <video src={skill1Clip} preload="auto" muted playsInline aria-hidden tabIndex={-1} className="hidden" />
      <video src={skill2Clip} preload="auto" muted playsInline aria-hidden tabIndex={-1} className="hidden" />
      <video src={giyuSkill2Clip} preload="auto" muted playsInline aria-hidden tabIndex={-1} className="hidden" />
      <video src={giyuSkill9Clip} preload="auto" muted playsInline aria-hidden tabIndex={-1} className="hidden" />
      <video src={giyuSkill10Clip} preload="auto" muted playsInline aria-hidden tabIndex={-1} className="hidden" />
      <video src={giyuSkill11Clip} preload="auto" muted playsInline aria-hidden tabIndex={-1} className="hidden" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0b0e1a]/55 via-[#0b0e1a]/35 to-[#0b0e1a]/88" />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 pb-safe pt-4 sm:px-8">
        {screen === "menu" && (
          <MenuView
            character={character}
            onSelectCharacter={selectCharacter}
            stats={stats}
            statsLoading={false}
            muted={muted}
            showHelp={showHelp}
            onToggleHelp={() => setShowHelp((v) => !v)}
            onToggleMute={() => setMutedState((m) => !m)}
            onStart={startDialogue}
            onClearStats={clearStats}
            clearing={false}
          />
        )}
        {screen === "dialogue" && (
          <DialogueView character={character} onDone={startBattle} onSkip={startBattle} />
        )}
        {screen === "result" && lastRun && (
          <ResultView
            character={character}
            run={lastRun}
            stats={stats}
            onRetry={startBattle}
            onMenu={() => setScreen("menu")}
          />
        )}
      </div>
    </div>
  );
}

function MenuView(props: {
  character: CharacterId;
  onSelectCharacter: (c: CharacterId) => void;
  stats: Stats | undefined;
  statsLoading: boolean;
  muted: boolean;
  showHelp: boolean;
  onToggleHelp: () => void;
  onToggleMute: () => void;
  onStart: () => void;
  onClearStats: () => void;
  clearing: boolean;
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  const s = props.stats;
  return (
    <div className="flex flex-1 flex-col lg:flex-row lg:items-center lg:gap-10">
      <div className="rise-in flex-1 pt-6 lg:pt-0">
        <p className="text-sm tracking-[0.35em] text-[#c4a4ff]">鬼灭之刃 · 同人游戏</p>
        <h1 className="font-serif-cn mt-3 text-5xl font-black leading-tight drop-shadow-[0_4px_18px_rgba(0,0,0,0.8)] sm:text-6xl">
          藤袭山之夜
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-[#d6dbf2]">
          {props.character === "giyu"
            ? "水柱富冈义勇踏入藤袭山，以水之呼吸全十一型对多臂手鬼——方向组合出招，长按壹+贰蓄力拾壹之型·凪。选义勇时手鬼血量提升。含开场对话一局约 5–8 分钟。"
            : "最终选拔之夜，灶门炭治郎独自面对多臂手鬼。用水之呼吸壹之型与贰之型，在紫藤花下斩断它的脖子。含开场对话一局约 5–8 分钟。"}
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={props.onStart}
            className="min-h-14 rounded-full bg-[#38b6e8] px-9 text-lg font-black text-[#06222f] shadow-[0_8px_30px_rgba(56,182,232,0.45)] transition hover:bg-[#54c8f0] active:scale-95"
          >
            开始战斗
          </button>
          <button
            type="button"
            onClick={props.onToggleHelp}
            aria-expanded={props.showHelp}
            className="min-h-14 rounded-full border border-[#9b7ed9]/60 bg-[#141b33]/70 px-6 font-bold text-[#e8ecf5] backdrop-blur transition hover:bg-[#1d2749]/80 active:scale-95"
          >
            操作说明
          </button>
          <button
            type="button"
            onClick={props.onToggleMute}
            aria-label={props.muted ? "取消静音" : "静音"}
            className="min-h-14 rounded-full border border-[#9b7ed9]/60 bg-[#141b33]/70 px-5 font-bold backdrop-blur transition hover:bg-[#1d2749]/80 active:scale-95"
          >
            {props.muted ? "🔇 已静音" : "🔊 音效开"}
          </button>
        </div>

        {props.showHelp && (
          <div className="dialogue-in mt-5 max-w-xl rounded-2xl border border-[#9b7ed9]/40 bg-[#0e1330]/85 p-5 text-sm leading-7 backdrop-blur">
            <p><b className="text-[#aee6ff]">电脑键盘</b>：A/D 或 ←/→ 移动 · 空格/W 跳跃 · J 普攻（三连段）· K/Shift 闪避（无敌帧）· U 壹之型·水面斩击 · I 贰之型·水车 · Esc/P 暂停</p>
            <p><b className="text-[#aee6ff]">手机触控</b>：左下 ◀ ▶ 移动，右下按钮普攻 / 跳 / 闪 / 壹 / 贰，横屏体验更佳。</p>
            <p><b className="text-[#aee6ff]">义勇全十一型</b>：普攻三连=叁流流舞→肆击打潮→壹水面斩击；壹=柒雫波纹突（打断蓄力），按住朝手鬼方向+壹=拾生生流转，背向+壹=陆扭转漩涡；贰=贰水车，朝向+贰=玖水流飞沫，空中贰=捌泷壶；闪避后立刻按攻=伍干天慈雨（命中回血）；同时按住壹+贰蓄力 1.2 秒=拾壹凪（松开/受击/闪避取消蓄力）。方向以按键瞬间为准，键盘 U/I + A/D 同理。</p>
            <p><b className="text-[#ffd94d]">诀窍</b>：跳起来砍中手鬼脖子是弱点暴击；红色光圈是落点预警，闪避或跳开；6 秒不受击会靠全集中呼吸缓慢回血。手鬼半血狂怒后出招更快，但会给你回一口气。放技能会全屏播放带喊招的动画演出，伤害在爆发点结算，点击任意处或按键可跳过（右上角「特写」可关，关后立即释放）。技能按钮带冷却秒数，冷却中点按会抖动提示；提前点按会被预输入记住，冷却一好或动作一结束立即释放，动画刚切回时也能马上接下一个技能。</p>
          </div>
        )}

        <div className="mt-7 flex max-w-xl flex-wrap gap-x-8 gap-y-2 text-sm text-[#c9d1ee]">
          {props.statsLoading ? (
            <span>战绩读取中…</span>
          ) : s && s.attempts > 0 ? (
            <>
              <span>{props.character === "giyu" ? "义勇" : "炭治郎"}挑战 <b className="text-white">{s.attempts}</b> 次</span>
              <span>通关 <b className="text-white">{s.victories}</b> 次</span>
              <span>最快通关 <b className="text-[#aee6ff]">{formatTime(s.bestTimeMs)}</b></span>
              {confirmClear ? (
                <span className="inline-flex items-center gap-2">
                  确定清空战绩？
                  <button type="button" disabled={props.clearing} onClick={() => { props.onClearStats(); setConfirmClear(false); }} className="min-h-8 rounded-full bg-[#e5484d] px-3 font-bold text-white">
                    清空
                  </button>
                  <button type="button" onClick={() => setConfirmClear(false)} className="min-h-8 rounded-full border border-[#9b7ed9]/60 px-3">
                    取消
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmClear(true)} className="min-h-8 text-[#9aa3c4] underline-offset-4 hover:underline">
                  清空战绩
                </button>
              )}
            </>
          ) : (
            <span>尚无战绩——第一战，等你来打。</span>
          )}
        </div>
        <p className="mt-8 text-xs text-[#8b93b8]">私人非商用同人作品 · 画面为 AI 重绘、音效为程序合成，不含原作素材</p>
      </div>

      <div className="rise-in relative mx-auto mt-8 w-full max-w-md shrink-0 lg:mt-0" style={{ animationDelay: "0.12s" }}>
        <p className="font-serif-cn mb-3 text-sm font-bold tracking-[0.3em] text-[#c4a4ff]">选择剑士</p>
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="选择角色">
          {CHARACTERS.map((c) => {
            const selected = props.character === c.id;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => props.onSelectCharacter(c.id)}
                className={`group overflow-hidden rounded-3xl border text-left backdrop-blur transition active:scale-[0.98] ${
                  selected
                    ? "border-[#54c8f0] shadow-[0_0_0_2px_rgba(84,200,240,0.85),0_18px_50px_rgba(56,182,232,0.35)]"
                    : "border-[#9b7ed9]/45 opacity-80 hover:opacity-100"
                }`}
              >
                <span className="relative block">
                  <img src={c.img} alt={c.alt} className="aspect-[4/5] w-full object-cover" />
                  {selected && (
                    <span className="font-serif-cn absolute right-2 top-2 rounded-lg bg-[#38b6e8] px-2.5 py-1 text-xs font-black text-[#06222f]">
                      出战
                    </span>
                  )}
                </span>
                <span className="block bg-[#0e1330]/88 p-3">
                  <span className="font-serif-cn block text-base font-black text-[#eef1fb]">{c.name}</span>
                  <span className="mt-0.5 block text-xs font-bold text-[#aee6ff]">{c.role}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-[#c9d1ee]">{c.desc}</span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-[#e5484d]/40 bg-[#2a0d14]/70 p-3 backdrop-blur">
          <img
            src={handDemonImg}
            alt="手鬼：多条手臂缠绕身体的巨型鬼，黄眼睛咧嘴露出尖牙"
            className="h-14 w-14 shrink-0 rounded-xl border border-[#e5484d]/50 object-cover"
          />
          <p className="text-sm text-[#f3d9d9]">
            <b className="font-serif-cn text-[#ffd94d]">BOSS · 手鬼</b>
            <span className="mt-0.5 block text-xs text-[#e8c9c9]">
              {props.character === "giyu" ? "面对水柱，它的血量提升至 980，半血狂怒。" : "血量 760，半血狂怒，出招加速。"}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

function DialogueView({
  character, onDone, onSkip,
}: { character: CharacterId; onDone: () => void; onSkip: () => void }) {
  const lines = character === "giyu" ? DIALOGUE_GIYU : DIALOGUE;
  const hero = CHARACTERS.find((c) => c.id === character) ?? CHARACTERS[0]!;
  const [idx, setIdx] = useState(0);
  const line = lines[idx] ?? lines[lines.length - 1]!;
  const isLast = idx >= lines.length - 1;

  const advance = useCallback(() => {
    ensureAudio();
    sfx.ui();
    if (isLast) onDone();
    else setIdx((i) => i + 1);
  }, [isLast, onDone]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Enter" || e.code === "Space") {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [advance]);

  return (
    <div className="flex flex-1 flex-col justify-end pb-4">
      <div className="pointer-events-none relative mx-auto flex w-full max-w-4xl items-end justify-between px-1">
        <img
          src={hero.img}
          alt={hero.name}
          className={`w-40 rounded-t-3xl object-cover object-top transition-all duration-500 sm:w-56 ${
            line.side === "left" ? "opacity-100" : "opacity-45 saturate-50"
          }`}
          style={{ aspectRatio: "4/4.4" }}
        />
        <img
          src={handDemonImg}
          alt="手鬼"
          className={`w-40 rounded-t-3xl object-cover object-top transition-all duration-500 sm:w-56 ${
            line.side === "right" ? "opacity-100" : "opacity-45 saturate-50"
          }`}
          style={{ aspectRatio: "4/4.4" }}
        />
      </div>
      <div className="relative mx-auto w-full max-w-4xl rounded-3xl border border-[#9b7ed9]/50 bg-[#0a0f28]/92 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.7)] backdrop-blur sm:p-7">
        <p className={`font-serif-cn text-lg font-black ${line.side === "right" ? "text-[#ff9a9a]" : line.side === "left" ? "text-[#aee6ff]" : "text-[#c4a4ff]"}`}>
          {line.speaker}
        </p>
        <p key={idx} className="dialogue-in mt-2 min-h-16 text-lg leading-relaxed text-[#eef1fb] sm:text-xl">
          {line.text}
        </p>
        <div className="mt-4 flex items-center justify-between">
          <div className="flex gap-1.5" aria-hidden>
            {lines.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === idx ? "w-6 bg-[#38b6e8]" : "w-2.5 bg-[#3a4470]"}`} />
            ))}
          </div>
          <div className="flex gap-3">
            {!isLast && (
              <button type="button" onClick={onSkip} className="min-h-11 rounded-full px-4 font-bold text-[#9aa3c4] transition hover:text-white">
                跳过剧情
              </button>
            )}
            <button
              type="button"
              onClick={advance}
              className="min-h-11 rounded-full bg-[#38b6e8] px-7 font-black text-[#06222f] transition hover:bg-[#54c8f0] active:scale-95"
            >
              {isLast ? "拔刀迎战" : "继续 ▸"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ResultView(props: {
  character: CharacterId;
  run: { result: "victory" | "defeat"; durationMs: number };
  stats: Stats | undefined;
  onRetry: () => void;
  onMenu: () => void;
}) {
  const victory = props.run.result === "victory";
  const hero = CHARACTERS.find((c) => c.id === props.character) ?? CHARACTERS[0]!;
  const s = props.stats;
  const isBest = victory && s?.bestTimeMs !== null && s?.bestTimeMs !== undefined && props.run.durationMs <= s.bestTimeMs;
  return (
    <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
      <img
        src={victory ? hero.img : handDemonImg}
        alt={victory ? hero.name : "手鬼"}
        className="rise-in aspect-[4/3] w-full max-w-md rounded-3xl border border-[#9b7ed9]/50 object-cover object-top shadow-[0_24px_70px_rgba(0,0,0,0.65)]"
      />
      <h2 className="font-serif-cn rise-in mt-7 text-4xl font-black drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] sm:text-5xl" style={{ animationDelay: "0.1s" }}>
        {victory ? "手鬼讨伐完成" : `${hero.name}倒下了`}
      </h2>
      <p className="rise-in mt-3 max-w-lg leading-relaxed text-[#d6dbf2]" style={{ animationDelay: "0.18s" }}>
        {victory
          ? `紫藤花瓣落在刀刃上。这一夜，${hero.name}活着走出了藤袭山。`
          : "红色光圈是落点预警，闪避带无敌帧；跳起来砍脖子伤害最高。再试一次——"}
      </p>
      <div className="rise-in mt-6 flex flex-wrap justify-center gap-x-8 gap-y-2 text-base" style={{ animationDelay: "0.26s" }}>
        <span>本局用时 <b className="text-[#aee6ff]">{formatTime(props.run.durationMs)}</b>{isBest && <b className="ml-2 text-[#ffd94d]">新纪录!</b>}</span>
        {s && <span>通关 <b>{s.victories}</b> / 挑战 <b>{s.attempts}</b> 次</span>}
        {s && <span>最快通关 <b className="text-[#aee6ff]">{formatTime(s.bestTimeMs)}</b></span>}
      </div>
      <div className="rise-in mt-8 flex flex-wrap justify-center gap-3" style={{ animationDelay: "0.34s" }}>
        <button type="button" onClick={props.onRetry} className="min-h-14 rounded-full bg-[#38b6e8] px-9 text-lg font-black text-[#06222f] shadow-[0_8px_30px_rgba(56,182,232,0.45)] transition hover:bg-[#54c8f0] active:scale-95">
          {victory ? "再战一次" : "再次挑战"}
        </button>
        <button type="button" onClick={props.onMenu} className="min-h-14 rounded-full border border-[#9b7ed9]/60 bg-[#141b33]/70 px-7 font-bold backdrop-blur transition hover:bg-[#1d2749]/80 active:scale-95">
          返回菜单
        </button>
      </div>
    </div>
  );
}

const CINEMATIC_CLIPS: { kind: CinematicKind; src: string; poster?: string; label: string }[] = [
  { kind: 1, src: skill1Clip, poster: cutin1Poster, label: "壹之型·水面斩击动画演出" },
  { kind: 2, src: skill2Clip, poster: cutin2Poster, label: "贰之型·水车动画演出" },
  { kind: "g2", src: giyuSkill2Clip, poster: giyuImg, label: "义勇贰之型·水车动画演出" },
  { kind: "g9", src: giyuSkill9Clip, poster: giyuImg, label: "义勇玖之型·水流飞沫动画演出" },
  { kind: "g10", src: giyuSkill10Clip, poster: giyuImg, label: "义勇拾之型·生生流转动画演出" },
  { kind: "g11", src: giyuSkill11Clip, poster: giyuImg, label: "义勇拾壹之型·凪动画演出" },
];

function BattleView(props: {
  character: CharacterId;
  muted: boolean;
  cutin: boolean;
  onToggleCutin: () => void;
  onToggleMute: () => void;
  onEnd: (result: "victory" | "defeat", durationMs: number) => void;
  onRestart: () => void;
  onExit: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const battleRef = useRef<Battle | null>(null);
  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState<HudState | null>(null);
  const [cinematicKind, setCinematicKind] = useState<CinematicKind | 0>(0);
  const cinematicRef = useRef<CinematicKind | 0>(0);
  const videoRefs = useRef(new Map<CinematicKind, HTMLVideoElement>());
  const primedRef = useRef(false);
  const mutedRef = useRef(props.muted);
  mutedRef.current = props.muted;
  const bgRef = useRef<HTMLImageElement | null>(null);
  if (!bgRef.current) {
    const img = new Image();
    img.src = wisteriaBg;
    bgRef.current = img;
  }

  // iOS only lets a <video> play with sound after it has played inside a user
  // gesture once; prime both clips (muted, instantly paused) on first input.
  const primeVideos = useCallback(() => {
    if (primedRef.current || cinematicRef.current !== 0) return;
    primedRef.current = true;
    for (const video of videoRefs.current.values()) {
      if (!video) continue;
      video.muted = true;
      void video
        .play()
        .then(() => {
          if (cinematicRef.current === 0) {
            video.pause();
            video.currentTime = 0;
          }
          video.muted = mutedRef.current;
        })
        .catch(() => {
          video.muted = mutedRef.current;
        });
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !bgRef.current) return;
    const battle = new Battle(canvas, bgRef.current, {
      character: props.character,
      onEnd: props.onEnd,
      onHud: setHud,
      cutinEnabled: props.cutin,
      onCinematic: (kind) => {
        const video = videoRefs.current.get(kind);
        // not buffered yet or failed to load: engine falls back to the
        // static key-frame cut-in instead of showing a black screen
        if (!video || video.error || video.readyState < 3) return false;
        try {
          video.currentTime = 0;
          video.muted = mutedRef.current;
          cinematicRef.current = kind;
          setCinematicKind(kind);
          void video.play().catch(() => battleRef.current?.cinematicFailed());
          return true;
        } catch {
          cinematicRef.current = 0;
          setCinematicKind(0);
          return false;
        }
      },
      onCinematicEnd: () => {
        cinematicRef.current = 0;
        setCinematicKind(0);
        for (const v of videoRefs.current.values()) v.pause();
      },
    });
    battleRef.current = battle;
    battle.start();
    return () => {
      battle.destroy();
      battleRef.current = null;
      for (const v of videoRefs.current.values()) v.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    for (const v of videoRefs.current.values()) v.muted = props.muted;
  }, [props.muted]);

  useEffect(() => {
    battleRef.current?.setCutinEnabled(props.cutin);
  }, [props.cutin]);

  const togglePause = useCallback(() => {
    setPaused((prev) => {
      battleRef.current?.setPaused(!prev);
      return !prev;
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      primeVideos();
      // any key skips the skill cinematic (held-key repeats don't count)
      if (cinematicRef.current !== 0) {
        if (!e.repeat) {
          e.preventDefault();
          battleRef.current?.skipCinematic();
        }
        return;
      }
      if (e.code === "Escape" || e.code === "KeyP") {
        e.preventDefault();
        togglePause();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePause, primeVideos]);

  const press = useCallback((name: InputName, down: boolean) => {
    // input first: audio setup must never be able to swallow a press
    battleRef.current?.setInput(name, down);
    try {
      ensureAudio();
    } catch {
      // sound is optional; the press already landed
    }
  }, []);

  return (
    <div
      className="relative h-dvh w-full overflow-hidden bg-[#0b0e1a] text-[var(--text)]"
      onPointerDownCapture={primeVideos}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-label="藤袭山之夜战斗画面" />

      {/* top-right controls */}
      <div className="absolute right-3 top-3 z-20 flex gap-2 pt-safe">
        <button
          type="button"
          onClick={props.onToggleCutin}
          aria-label={props.cutin ? "关闭技能动画演出（特写）" : "开启技能动画演出（特写）"}
          aria-pressed={props.cutin}
          className={`game-btn flex h-11 items-center justify-center rounded-full border px-3.5 text-sm font-black backdrop-blur ${
            props.cutin
              ? "border-[#54c8f0]/80 bg-[#123a56]/85 text-[#aee6ff]"
              : "border-[#9b7ed9]/50 bg-[#0e1330]/75 text-[#9aa3c4]"
          }`}
        >
          特写{props.cutin ? "开" : "关"}
        </button>
        <button
          type="button"
          onClick={props.onToggleMute}
          aria-label={props.muted ? "取消静音" : "静音"}
          className="game-btn flex h-11 w-11 items-center justify-center rounded-full border border-[#9b7ed9]/50 bg-[#0e1330]/75 text-lg backdrop-blur"
        >
          {props.muted ? "🔇" : "🔊"}
        </button>
        <button
          type="button"
          onClick={togglePause}
          aria-label={paused ? "继续游戏" : "暂停游戏"}
          className="game-btn flex h-11 w-11 items-center justify-center rounded-full border border-[#9b7ed9]/50 bg-[#0e1330]/75 text-base font-black backdrop-blur"
        >
          {paused ? "▶" : "❚❚"}
        </button>
      </div>

      {/* touch controls */}
      <div className="absolute bottom-0 left-0 z-20 flex gap-3 p-4 pb-safe">
        <TouchButton label="◀" ariaLabel="向左移动" name="left" onPress={press} className="h-16 w-16 text-2xl" />
        <TouchButton label="▶" ariaLabel="向右移动" name="right" onPress={press} className="h-16 w-16 text-2xl" />
      </div>
      <div className="absolute bottom-0 right-0 z-20 flex items-end gap-2.5 p-4 pb-safe">
        <div className="flex flex-col gap-2.5">
          <TouchButton
            label="壹"
            ariaLabel={hud ? hud.skill1Label : "壹键技能"}
            name="skill1"
            onPress={press}
            className="h-14 w-14 text-lg"
            cooldownSeconds={hud ? hud.cd1 : 0}
            cooldownMax={hud ? hud.cd1Max : 6}
            accent
          />
          <TouchButton
            label="贰"
            ariaLabel={hud ? hud.skill2Label : "贰键技能"}
            name="skill2"
            onPress={press}
            className="h-14 w-14 text-lg"
            cooldownSeconds={hud ? hud.cd2 : 0}
            cooldownMax={hud ? hud.cd2Max : 10}
            accent
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <TouchButton label="闪" ariaLabel="闪避" name="dodge" onPress={press} className="h-14 w-14 text-lg" />
          <TouchButton label="跳" ariaLabel="跳跃" name="jump" onPress={press} className="h-14 w-14 text-lg" />
        </div>
        <TouchButton label="攻" ariaLabel="普攻" name="attack" onPress={press} className="h-20 w-20 text-2xl" primary />
      </div>

      <p className="pointer-events-none absolute left-1/2 top-24 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-full border border-[#9b7ed9]/40 bg-[#0e1330]/70 px-4 py-1.5 text-sm text-[#c9d1ee] portrait:block">
        ⟳ 横屏游玩画面更大
      </p>
      <p className="pointer-events-none absolute bottom-1 left-1/2 z-10 hidden -translate-x-1/2 text-xs text-[#8b93b8]/80 lg:block">
        {props.character === "giyu"
          ? "A/D 移动 · 空格 跳 · J 普攻三连 · K 闪避（后接 J 伍之型） · U 壹键（前拾/后陆/柒） · I 贰键（前玖/空捌/贰） · 长按 U+I 拾壹凪"
          : "A/D 移动 · 空格 跳 · J 普攻 · K 闪避 · U 壹之型 · I 贰之型"}
      </p>

      {/* skill cinematic: always mounted so both clips stay preloaded;
          16:9 fills landscape, letterboxes in portrait, click skips */}
      <div
        className={
          cinematicKind !== 0
            ? "absolute inset-0 z-40 bg-black"
            : "pointer-events-none absolute inset-0 z-40 hidden bg-black"
        }
        onClick={() => battleRef.current?.skipCinematic()}
        aria-hidden={cinematicKind === 0}
      >
        {CINEMATIC_CLIPS.map((clip) => (
          <video
            key={String(clip.kind)}
            ref={(el) => {
              if (el) videoRefs.current.set(clip.kind, el);
              else videoRefs.current.delete(clip.kind);
            }}
            src={clip.src}
            poster={clip.poster}
            preload="auto"
            playsInline
            aria-label={clip.label}
            className={`h-full w-full object-contain ${cinematicKind === clip.kind ? "block" : "hidden"}`}
            onEnded={() => battleRef.current?.finishCinematic()}
            onError={() => battleRef.current?.cinematicFailed()}
          />
        ))}
        {cinematicKind !== 0 && (
          <div className="absolute bottom-0 right-0 p-4 pb-safe">
            <button
              type="button"
              aria-label="跳过技能演出"
              onClick={(e) => {
                e.stopPropagation();
                battleRef.current?.skipCinematic();
              }}
              className="game-btn min-h-11 rounded-full border border-[#9b7ed9]/60 bg-[#0e1330]/75 px-5 font-bold text-[#e8ecf5] backdrop-blur"
            >
              跳过 ▸
            </button>
          </div>
        )}
      </div>

      {paused && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#070a1c]/78 backdrop-blur-sm">
          <div className="dialogue-in w-full max-w-xs rounded-3xl border border-[#9b7ed9]/50 bg-[#101736]/95 p-6 text-center">
            <h2 className="font-serif-cn text-2xl font-black">暂停</h2>
            <div className="mt-5 flex flex-col gap-3">
              <button type="button" onClick={togglePause} className="min-h-12 rounded-full bg-[#38b6e8] font-black text-[#06222f] active:scale-95">
                继续战斗
              </button>
              <button type="button" onClick={props.onRestart} className="min-h-12 rounded-full border border-[#9b7ed9]/60 font-bold active:scale-95">
                重新开始
              </button>
              <button type="button" onClick={props.onExit} className="min-h-12 rounded-full border border-[#9b7ed9]/60 font-bold active:scale-95">
                返回菜单
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TouchButton(props: {
  label: string;
  ariaLabel: string;
  name: InputName;
  onPress: (name: InputName, down: boolean) => void;
  className?: string;
  /** Seconds of cooldown remaining (skill buttons); 0 = ready. */
  cooldownSeconds?: number;
  cooldownMax?: number;
  accent?: boolean;
  primary?: boolean;
}) {
  const cdSeconds = props.cooldownSeconds ?? 0;
  const cdRatio = props.cooldownMax ? Math.min(1, cdSeconds / props.cooldownMax) : 0;
  const onCooldown = cdSeconds > 0.05;
  // Every press must visibly register, even on cooldown: pressed state is
  // driven from JS (preventDefault can suppress :active on iOS), a cooldown
  // press shakes and flashes the remaining seconds, and the button glows
  // for a beat when the cooldown finishes.
  const [pressedVisual, setPressedVisual] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [readyFlash, setReadyFlash] = useState(false);
  const wasOnCooldown = useRef(false);
  useEffect(() => {
    if (wasOnCooldown.current && !onCooldown) {
      setReadyFlash(true);
      const t = window.setTimeout(() => setReadyFlash(false), 650);
      wasOnCooldown.current = false;
      return () => window.clearTimeout(t);
    }
    wasOnCooldown.current = onCooldown;
  }, [onCooldown]);

  const release = () => {
    setPressedVisual(false);
    props.onPress(props.name, false);
  };

  return (
    <button
      type="button"
      aria-label={onCooldown ? `${props.ariaLabel}（冷却中，还剩${Math.ceil(cdSeconds)}秒）` : props.ariaLabel}
      className={`game-btn font-serif-cn relative overflow-hidden rounded-full border font-black backdrop-blur transition ${
        props.primary
          ? "border-[#54c8f0] bg-[#38b6e8]/85 text-[#06222f] shadow-[0_8px_26px_rgba(56,182,232,0.5)]"
          : props.accent
            ? onCooldown
              ? "border-[#54c8f0]/35 bg-[#123a56]/55 text-[#7fb8d8]"
              : "border-[#54c8f0]/80 bg-[#14507a]/85 text-[#dff4ff] shadow-[0_0_18px_rgba(84,200,240,0.45)]"
            : "border-[#9b7ed9]/60 bg-[#141b33]/75 text-[#e8ecf5]"
      } ${pressedVisual ? "scale-90 brightness-150" : ""} ${readyFlash ? "btn-ready" : ""} ${props.className ?? ""}`}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        setPressedVisual(true);
        if (onCooldown) setShakeKey((k) => k + 1);
        props.onPress(props.name, true);
      }}
      onPointerUp={(e) => {
        e.preventDefault();
        release();
      }}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
    >
      {cdRatio > 0 && (
        <span
          className="absolute inset-x-0 bottom-0 bg-[#0b0e1a]/72"
          style={{ height: `${cdRatio * 100}%` }}
          aria-hidden
        />
      )}
      <span key={shakeKey} className={`relative flex flex-col items-center leading-none ${shakeKey > 0 ? "btn-shake" : ""}`}>
        <span>{props.label}</span>
        {onCooldown && (
          <span className="mt-0.5 text-[11px] font-bold tabular-nums text-[#ffd94d]" aria-hidden>
            {cdSeconds.toFixed(1)}s
          </span>
        )}
      </span>
    </button>
  );
}
