// Battle characters are image sprites (AI-redrawn from the menu portraits,
// chroma-keyed and sliced), never code-drawn figures — the portrait likeness
// (face, scar, hanafuda earring, checkered haori / the demon's wrapped arms)
// only survives as artwork. Code only adds motion: bob, lean, squash,
// afterimages, slash trails and shadows.

import idle1Src from "../assets/tanjiro-idle-1.webp";
import idle2Src from "../assets/tanjiro-idle-2.webp";
import idle3Src from "../assets/tanjiro-idle-3.webp";
import idle4Src from "../assets/tanjiro-idle-4.webp";
import run1Src from "../assets/tanjiro-run-1.webp";
import run2Src from "../assets/tanjiro-run-2.webp";
import run3Src from "../assets/tanjiro-run-3.webp";
import run4Src from "../assets/tanjiro-run-4.webp";
import run5Src from "../assets/tanjiro-run-5.webp";
import run6Src from "../assets/tanjiro-run-6.webp";
import jump1Src from "../assets/tanjiro-jump-1.webp";
import jump2Src from "../assets/tanjiro-jump-2.webp";
import jump3Src from "../assets/tanjiro-jump-3.webp";
import atk11Src from "../assets/tanjiro-atk1-1.webp";
import atk12Src from "../assets/tanjiro-atk1-2.webp";
import atk13Src from "../assets/tanjiro-atk1-3.webp";
import atk21Src from "../assets/tanjiro-atk2-1.webp";
import atk22Src from "../assets/tanjiro-atk2-2.webp";
import atk23Src from "../assets/tanjiro-atk2-3.webp";
import atk31Src from "../assets/tanjiro-atk3-1.webp";
import atk32Src from "../assets/tanjiro-atk3-2.webp";
import atk33Src from "../assets/tanjiro-atk3-3.webp";
import dodge1Src from "../assets/tanjiro-dodge-1.webp";
import dodge2Src from "../assets/tanjiro-dodge-2.webp";
import dodge3Src from "../assets/tanjiro-dodge-3.webp";
import hurt1Src from "../assets/tanjiro-hurt-1.webp";
import hurt2Src from "../assets/tanjiro-hurt-2.webp";
import winSrc from "../assets/tanjiro-win.webp";
import loseSrc from "../assets/tanjiro-lose.webp";
import handIdle1Src from "../assets/hand-idle-1.webp";
import handIdle2Src from "../assets/hand-idle-2.webp";
import handIdle3Src from "../assets/hand-idle-3.webp";
import handIdle4Src from "../assets/hand-idle-4.webp";
import handMove1Src from "../assets/hand-move-1.webp";
import handMove2Src from "../assets/hand-move-2.webp";
import handMove3Src from "../assets/hand-move-3.webp";
import handMove4Src from "../assets/hand-move-4.webp";
import handGrab1Src from "../assets/hand-grab-1.webp";
import handGrab2Src from "../assets/hand-grab-2.webp";
import handGrab3Src from "../assets/hand-grab-3.webp";
import handSweep1Src from "../assets/hand-sweep-1.webp";
import handSweep2Src from "../assets/hand-sweep-2.webp";
import handSweep3Src from "../assets/hand-sweep-3.webp";
import handSlam1Src from "../assets/hand-slam-1.webp";
import handSlam2Src from "../assets/hand-slam-2.webp";
import handSlam3Src from "../assets/hand-slam-3.webp";
import handHurt1Src from "../assets/hand-hurt-1.webp";
import handHurt2Src from "../assets/hand-hurt-2.webp";
import handRoar1Src from "../assets/hand-roar-1.webp";
import handRoar2Src from "../assets/hand-roar-2.webp";
import handDead1Src from "../assets/hand-dead-1.webp";
import handDead2Src from "../assets/hand-dead-2.webp";
import handDead3Src from "../assets/hand-dead-3.webp";
import handDead4Src from "../assets/hand-dead-4.webp";
import spikeSrc from "../assets/hand-spike.webp";
import waveSrc from "../assets/fx-wave.webp";
import wheelSrc from "../assets/fx-wheel.webp";
import splashSrc from "../assets/fx-splash.webp";
import cutin1Src from "../assets/cutin-skill1.webp";
import cutin2Src from "../assets/cutin-skill2.webp";
// 富冈义勇逐帧（素材并行生成中，文件名按约定引用；缺失时走占位剪影降级）
import giyuIdle1Src from "../assets/giyu-idle-1.webp";
import giyuIdle2Src from "../assets/giyu-idle-2.webp";
import giyuIdle3Src from "../assets/giyu-idle-3.webp";
import giyuIdle4Src from "../assets/giyu-idle-4.webp";
import giyuRun1Src from "../assets/giyu-run-1.webp";
import giyuRun2Src from "../assets/giyu-run-2.webp";
import giyuRun3Src from "../assets/giyu-run-3.webp";
import giyuRun4Src from "../assets/giyu-run-4.webp";
import giyuRun5Src from "../assets/giyu-run-5.webp";
import giyuRun6Src from "../assets/giyu-run-6.webp";
import giyuJump1Src from "../assets/giyu-jump-1.webp";
import giyuJump2Src from "../assets/giyu-jump-2.webp";
import giyuJump3Src from "../assets/giyu-jump-3.webp";
import giyuAtk11Src from "../assets/giyu-atk1-1.webp";
import giyuAtk12Src from "../assets/giyu-atk1-2.webp";
import giyuAtk13Src from "../assets/giyu-atk1-3.webp";
import giyuAtk21Src from "../assets/giyu-atk2-1.webp";
import giyuAtk22Src from "../assets/giyu-atk2-2.webp";
import giyuAtk23Src from "../assets/giyu-atk2-3.webp";
import giyuAtk31Src from "../assets/giyu-atk3-1.webp";
import giyuAtk32Src from "../assets/giyu-atk3-2.webp";
import giyuAtk33Src from "../assets/giyu-atk3-3.webp";
import giyuDodge1Src from "../assets/giyu-dodge-1.webp";
import giyuDodge2Src from "../assets/giyu-dodge-2.webp";
import giyuDodge3Src from "../assets/giyu-dodge-3.webp";
import giyuHurt1Src from "../assets/giyu-hurt-1.webp";
import giyuHurt2Src from "../assets/giyu-hurt-2.webp";
import giyuWinSrc from "../assets/giyu-win.webp";
import giyuLoseSrc from "../assets/giyu-lose.webp";
import giyuThrust1Src from "../assets/giyu-thrust-1.webp";
import giyuThrust2Src from "../assets/giyu-thrust-2.webp";
import giyuThrust3Src from "../assets/giyu-thrust-3.webp";
import giyuVortex1Src from "../assets/giyu-vortex-1.webp";
import giyuVortex2Src from "../assets/giyu-vortex-2.webp";
import giyuVortex3Src from "../assets/giyu-vortex-3.webp";
import giyuFalls1Src from "../assets/giyu-falls-1.webp";
import giyuFalls2Src from "../assets/giyu-falls-2.webp";
import giyuFalls3Src from "../assets/giyu-falls-3.webp";
import giyuRain1Src from "../assets/giyu-rain-1.webp";
import giyuRain2Src from "../assets/giyu-rain-2.webp";
import giyuRain3Src from "../assets/giyu-rain-3.webp";

function load(src: string): HTMLImageElement {
  const img = new Image();
  img.src = src;
  return img;
}

export type CharacterId = "tanjiro" | "giyu";
export type TanjiroFrame =
  | "idle1" | "idle2" | "idle3" | "idle4"
  | "run1" | "run2" | "run3" | "run4" | "run5" | "run6"
  | "jump1" | "jump2" | "jump3"
  | "atk11" | "atk12" | "atk13" | "atk21" | "atk22" | "atk23"
  | "atk31" | "atk32" | "atk33"
  | "dodge1" | "dodge2" | "dodge3" | "hurt1" | "hurt2" | "win" | "lose";
// 义勇专属型帧：柒突刺 / 陆漩涡 / 捌泷壶 / 伍慈雨（其余型复用普攻/跳跃帧+特效）
export type GiyuFrame =
  | TanjiroFrame
  | "thrust1" | "thrust2" | "thrust3"
  | "vortex1" | "vortex2" | "vortex3"
  | "falls1" | "falls2" | "falls3"
  | "rain1" | "rain2" | "rain3";
export type PlayerFrame = GiyuFrame;

interface SpriteDef {
  img: HTMLImageElement;
  anchorX: number; // body-center x in source px (feet baseline = image bottom)
  // Per-frame proportion correction (2.0 anim acceptance, 2026-12-29):
  // only set where a measured body-size marker drifts from the set norm
  // (hand-demon eye spacing 45-48 source px; slam2 53 / slam3 51).
  // Height differences from pose / raised blade / water arc / raised arms
  // are legitimate and keep scaleMul = 1. anchorX is in source px and is
  // multiplied by the same effective scale, so the anchor stays put.
  scaleMul?: number;
}

// Anchors measured from the extracted poses so the body does not jump
// sideways when the frame changes (swords/haori extend past the anchor).
const TANJIRO: Record<TanjiroFrame, SpriteDef> = {
  // 2.0 stage-A sample: 4-frame breathing idle + 6-frame run cycle,
  // generated from the model sheet, chroma-keyed, anchors aligned on the
  // head/shoulder centroid so the body does not jump between frames.
  idle1: { img: load(idle1Src), anchorX: 59 },
  idle2: { img: load(idle2Src), anchorX: 67 },
  idle3: { img: load(idle3Src), anchorX: 68 },
  idle4: { img: load(idle4Src), anchorX: 66 },
  run1: { img: load(run1Src), anchorX: 187 },
  run2: { img: load(run2Src), anchorX: 118 },
  run3: { img: load(run3Src), anchorX: 183 },
  run4: { img: load(run4Src), anchorX: 83 },
  run5: { img: load(run5Src), anchorX: 186 },
  run6: { img: load(run6Src), anchorX: 87 },
  // 2.0 stage-A batch: jump/attack/dodge/hurt/win/lose frames from the
  // model sheet; anchors = measured torso center shifted to the idle/run
  // anchor convention so the body does not jump when actions switch.
  jump1: { img: load(jump1Src), anchorX: 109 },
  jump2: { img: load(jump2Src), anchorX: 126 },
  jump3: { img: load(jump3Src), anchorX: 134 },
  atk11: { img: load(atk11Src), anchorX: 122 },
  atk12: { img: load(atk12Src), anchorX: 168 },
  atk13: { img: load(atk13Src), anchorX: 148 },
  atk21: { img: load(atk21Src), anchorX: 110 },
  atk22: { img: load(atk22Src), anchorX: 155 },
  atk23: { img: load(atk23Src), anchorX: 205 },
  atk31: { img: load(atk31Src), anchorX: 120 },
  atk32: { img: load(atk32Src), anchorX: 199 },
  atk33: { img: load(atk33Src), anchorX: 85 },
  dodge1: { img: load(dodge1Src), anchorX: 132 },
  dodge2: { img: load(dodge2Src), anchorX: 170 },
  dodge3: { img: load(dodge3Src), anchorX: 128 },
  hurt1: { img: load(hurt1Src), anchorX: 90 },
  hurt2: { img: load(hurt2Src), anchorX: 81 },
  win: { img: load(winSrc), anchorX: 34 },
  lose: { img: load(loseSrc), anchorX: 100 },
};
// One shared scale for every pose: body proportions stay identical across
// frames. High-res sprite sheet (idle ~504 source px) shown ~222 game px
// tall so face, scar, earring and haori checks stay crisp on a phone.
const TANJIRO_SCALE = 0.44;

// 义勇帧表。idle/run 锚点按已落盘帧上半身质心实测后套炭治郎锚点约定
// （质心-62）；其余帧素材未齐，锚点暂按炭治郎同类动作类推，素材齐后须
// 逐帧实测校准（见集成汇报待验证项）。加载失败走占位剪影，不消失。
const GIYU: Record<GiyuFrame, SpriteDef> = {
  idle1: { img: load(giyuIdle1Src), anchorX: 48 },
  idle2: { img: load(giyuIdle2Src), anchorX: 84 },
  idle3: { img: load(giyuIdle3Src), anchorX: 44 },
  idle4: { img: load(giyuIdle4Src), anchorX: 29 },
  run1: { img: load(giyuRun1Src), anchorX: 96 },
  run2: { img: load(giyuRun2Src), anchorX: 105 },
  run3: { img: load(giyuRun3Src), anchorX: 93 },
  run4: { img: load(giyuRun4Src), anchorX: 99 },
  run5: { img: load(giyuRun5Src), anchorX: 97 },
  run6: { img: load(giyuRun6Src), anchorX: 96 },
  jump1: { img: load(giyuJump1Src), anchorX: 109 },
  jump2: { img: load(giyuJump2Src), anchorX: 126 },
  jump3: { img: load(giyuJump3Src), anchorX: 134 },
  atk11: { img: load(giyuAtk11Src), anchorX: 122 },
  atk12: { img: load(giyuAtk12Src), anchorX: 168 },
  atk13: { img: load(giyuAtk13Src), anchorX: 148 },
  atk21: { img: load(giyuAtk21Src), anchorX: 110 },
  atk22: { img: load(giyuAtk22Src), anchorX: 155 },
  atk23: { img: load(giyuAtk23Src), anchorX: 205 },
  atk31: { img: load(giyuAtk31Src), anchorX: 120 },
  atk32: { img: load(giyuAtk32Src), anchorX: 199 },
  atk33: { img: load(giyuAtk33Src), anchorX: 85 },
  dodge1: { img: load(giyuDodge1Src), anchorX: 132 },
  dodge2: { img: load(giyuDodge2Src), anchorX: 170 },
  dodge3: { img: load(giyuDodge3Src), anchorX: 128 },
  hurt1: { img: load(giyuHurt1Src), anchorX: 90 },
  hurt2: { img: load(giyuHurt2Src), anchorX: 81 },
  win: { img: load(giyuWinSrc), anchorX: 60 },
  lose: { img: load(giyuLoseSrc), anchorX: 100 },
  thrust1: { img: load(giyuThrust1Src), anchorX: 110 },
  thrust2: { img: load(giyuThrust2Src), anchorX: 150 },
  thrust3: { img: load(giyuThrust3Src), anchorX: 170 },
  vortex1: { img: load(giyuVortex1Src), anchorX: 120 },
  vortex2: { img: load(giyuVortex2Src), anchorX: 130 },
  vortex3: { img: load(giyuVortex3Src), anchorX: 120 },
  falls1: { img: load(giyuFalls1Src), anchorX: 120 },
  falls2: { img: load(giyuFalls2Src), anchorX: 130 },
  falls3: { img: load(giyuFalls3Src), anchorX: 120 },
  rain1: { img: load(giyuRain1Src), anchorX: 110 },
  rain2: { img: load(giyuRain2Src), anchorX: 150 },
  rain3: { img: load(giyuRain3Src), anchorX: 140 },
};
// 义勇成年水柱，略高于炭治郎（帧高同为 ~508 源像素，0.46≈234 游戏px）
const GIYU_SCALE = 0.46;

// Hand-demon frame set (2.0 stage A), drawn facing left; anchors are the
// body-base center so extended arms do not shift the mound.
export type BossFrame =
  | "idle1" | "idle2" | "idle3" | "idle4"
  | "move1" | "move2" | "move3" | "move4"
  | "grab1" | "grab2" | "grab3"
  | "sweep1" | "sweep2" | "sweep3"
  | "slam1" | "slam2" | "slam3"
  | "hurt1" | "hurt2" | "roar1" | "roar2"
  | "dead1" | "dead2" | "dead3" | "dead4";
const BOSS_FRAMES: Record<BossFrame, SpriteDef> = {
  idle1: { img: load(handIdle1Src), anchorX: 496 },
  idle2: { img: load(handIdle2Src), anchorX: 492 },
  idle3: { img: load(handIdle3Src), anchorX: 490 },
  idle4: { img: load(handIdle4Src), anchorX: 473 },
  move1: { img: load(handMove1Src), anchorX: 414 },
  move2: { img: load(handMove2Src), anchorX: 410 },
  move3: { img: load(handMove3Src), anchorX: 440 },
  move4: { img: load(handMove4Src), anchorX: 438 },
  grab1: { img: load(handGrab1Src), anchorX: 648 },
  grab2: { img: load(handGrab2Src), anchorX: 580 },
  grab3: { img: load(handGrab3Src), anchorX: 380 },
  sweep1: { img: load(handSweep1Src), anchorX: 540 },
  sweep2: { img: load(handSweep2Src), anchorX: 732 },
  sweep3: { img: load(handSweep3Src), anchorX: 457 },
  slam1: { img: load(handSlam1Src), anchorX: 443 },
  // eye spacing 53/51 vs set norm 45-48: body drawn ~13%/~9% large
  slam2: { img: load(handSlam2Src), anchorX: 522, scaleMul: 0.9 },
  slam3: { img: load(handSlam3Src), anchorX: 443, scaleMul: 0.94 },
  hurt1: { img: load(handHurt1Src), anchorX: 346 },
  hurt2: { img: load(handHurt2Src), anchorX: 419 },
  roar1: { img: load(handRoar1Src), anchorX: 502 },
  roar2: { img: load(handRoar2Src), anchorX: 497 },
  dead1: { img: load(handDead1Src), anchorX: 466 },
  dead2: { img: load(handDead2Src), anchorX: 556 },
  dead3: { img: load(handDead3Src), anchorX: 560 },
  dead4: { img: load(handDead4Src), anchorX: 552 },
};
const BOSS_SCALE = 0.5; // ~305 game px tall, ~440 wide mound

const SPIKE = load(spikeSrc);

// ---- Water-breathing effect artwork (AI-redrawn ukiyo-e waves, chroma-keyed).
// Deep indigo body, white foam curls, bubbles and droplets are baked into the
// art; code adds motion, ghosts, glow and particles around it. ----
const FX_WAVE = load(waveSrc); // 1150x435, crest surging right
const FX_WHEEL = load(wheelSrc); // 760x734, hollow-centered ring
const FX_SPLASH = load(splashSrc); // 620x605, radial foam burst

/** Wave sprite centered at (x,y) in current transform space, width w px. */
export function drawWaveImage(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  alpha: number,
  rot = 0,
  squashY = 1,
) {
  if (!FX_WAVE.complete || FX_WAVE.naturalWidth === 0 || alpha <= 0.01) return;
  const h = (w * FX_WAVE.naturalHeight) / FX_WAVE.naturalWidth;
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(1, squashY);
  g.globalAlpha *= alpha;
  g.drawImage(FX_WAVE, -w / 2, -h / 2, w, h);
  g.restore();
}

/**
 * Skill-1 travelling wave: layered ghosts + additive glow under the main
 * ukiyo-e crest so it reads as a wall of water sweeping the screen.
 * Caller sets facing via scale(dir,1); wave surges toward +x.
 */
export function drawTravellingWave(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  alpha: number,
  time: number,
) {
  const undulate = 1 + Math.sin(time * 16) * 0.045;
  const bob = Math.sin(time * 11) * 5;
  // afterimage ghosts trailing behind
  drawWaveImage(g, x - w * 0.16, y + bob + 6, w * 0.96, alpha * 0.22, 0.02, undulate);
  drawWaveImage(g, x - w * 0.08, y + bob + 3, w * 0.99, alpha * 0.38, 0.01, undulate);
  // luminous water glow
  g.save();
  g.globalCompositeOperation = "lighter";
  drawWaveImage(g, x, y + bob, w * 1.05, alpha * 0.32, 0, undulate * 1.06);
  g.restore();
  drawWaveImage(g, x, y + bob, w, alpha, 0, undulate);
}

/**
 * Skill-2 water wheel: outer foam ring spinning with the flip, a smaller
 * counter-rotating inner ring as the translucent water film, additive glow.
 */
export function drawWaterWheel(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  diameter: number,
  rot: number,
  alpha: number,
) {
  if (!FX_WHEEL.complete || FX_WHEEL.naturalWidth === 0 || alpha <= 0.01) return;
  const ratio = FX_WHEEL.naturalHeight / FX_WHEEL.naturalWidth;
  const drawRing = (d: number, r: number, a: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(r);
    g.globalAlpha *= a;
    g.drawImage(FX_WHEEL, -d / 2, (-d * ratio) / 2, d, d * ratio);
    g.restore();
  };
  g.save();
  g.globalCompositeOperation = "lighter";
  drawRing(diameter * 1.08, rot, alpha * 0.3);
  g.restore();
  drawRing(diameter * 0.74, -rot * 0.62, alpha * 0.38); // inner film, counter-flow
  drawRing(diameter, rot, alpha);
}

/** Radial foam splash for impacts and landings. size = diameter px. */
export function drawSplash(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha: number,
  rot = 0,
  squashY = 1,
) {
  if (!FX_SPLASH.complete || FX_SPLASH.naturalWidth === 0 || alpha <= 0.01) return;
  const h = (size * FX_SPLASH.naturalHeight) / FX_SPLASH.naturalWidth;
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(1, squashY);
  g.globalCompositeOperation = "lighter";
  g.globalAlpha *= alpha * 0.35;
  g.drawImage(FX_SPLASH, (-size * 1.12) / 2, (-h * 1.12) / 2, size * 1.12, h * 1.12);
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = alpha;
  g.drawImage(FX_SPLASH, -size / 2, -h / 2, size, h);
  g.restore();
}

// Silhouette overlays for hit flashes, built once per sprite+color.
const tintCache = new Map<string, HTMLCanvasElement>();
const imgIds = new WeakMap<HTMLImageElement, number>();
let nextImgId = 1;
function tinted(img: HTMLImageElement, color: string): HTMLCanvasElement | null {
  if (!img.complete || img.naturalWidth === 0) return null;
  let id = imgIds.get(img);
  if (id === undefined) {
    id = nextImgId++;
    imgIds.set(img, id);
  }
  const key = `${id}:${color}`;
  const cached = tintCache.get(key);
  if (cached) return cached;
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext("2d");
  if (!g) return null;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  tintCache.set(key, c);
  return c;
}

/**
 * Preload + decode every frame/FX image. Called from the menu (App mount)
 * and again in the Battle constructor; decode() on a loaded image is cheap,
 * so the second call is just a safety net for direct battle entry.
 */
export function preloadSprites() {
  const imgs: HTMLImageElement[] = [SPIKE, FX_WAVE, FX_WHEEL, FX_SPLASH];
  for (const def of Object.values(TANJIRO)) imgs.push(def.img);
  for (const def of Object.values(GIYU)) imgs.push(def.img);
  for (const def of Object.values(BOSS_FRAMES)) imgs.push(def.img);
  for (const img of imgs) {
    if (img.decode) void img.decode().catch(() => {});
  }
  preloadCutIns();
}

function drawSprite(
  g: CanvasRenderingContext2D,
  def: SpriteDef,
  scale: number,
  flash: number,
  flashColor: string,
  flashCap = 0.5,
  placeholder?: { w: number; h: number; color: string },
) {
  const { img } = def;
  if (!img.complete) return; // still loading: preloadSprites covers this
  if (img.naturalWidth === 0) {
    // Load failed: translucent placeholder silhouette so the character
    // never silently vanishes (position/size still readable).
    if (placeholder) {
      g.save();
      g.globalAlpha *= 0.4;
      g.fillStyle = placeholder.color;
      g.strokeStyle = "rgba(232,236,245,0.8)";
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(0, -placeholder.h * 0.42, placeholder.w / 2, placeholder.h * 0.42, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(0, -placeholder.h * 0.92, placeholder.w * 0.2, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.restore();
    }
    return;
  }
  const eff = scale * (def.scaleMul ?? 1);
  const w = img.naturalWidth * eff;
  const h = img.naturalHeight * eff;
  const dx = -def.anchorX * eff;
  const dy = -h;
  g.drawImage(img, dx, dy, w, h);
  if (flash > 0.02) {
    const t = tinted(img, flashColor);
    if (t) {
      g.save();
      g.shadowBlur = 0;
      g.globalAlpha *= Math.min(flashCap, flash * flashCap);
      g.drawImage(t, dx, dy, w, h);
      g.restore();
    }
  }
}

export interface TanjiroPose {
  x: number;
  y: number; // feet
  dir: 1 | -1;
  time: number;
  character?: CharacterId; // default tanjiro
  frame: PlayerFrame;
  bob: number; // px, negative = up
  lean: number; // radians, forward positive (in facing space)
  squashY: number; // 1 = neutral
  lungeX: number; // extra forward offset in facing space, px
  // mini ukiyo-e wave dragged behind the blade (normal attacks / skill 1 swing)
  trail: { rot: number; alpha: number; w: number; x: number; y: number } | null;
  flash: number;
  alpha: number;
  spin: number | null; // water-wheel rotation
}


const poolCache = new Map<string, CanvasGradient>();
function poolGradient(g: CanvasRenderingContext2D, kind: "tanjiro" | "boss"): CanvasGradient {
  const cached = poolCache.get(kind);
  if (cached) return cached;
  const grad = kind === "tanjiro"
    ? g.createRadialGradient(0, 4, 2, 0, 4, 62)
    : g.createRadialGradient(0, 5, 4, 0, 5, 175);
  grad.addColorStop(0, kind === "tanjiro" ? "rgba(167,139,250,0.30)" : "rgba(139,104,232,0.26)");
  grad.addColorStop(1, kind === "tanjiro" ? "rgba(167,139,250,0)" : "rgba(139,104,232,0)");
  poolCache.set(kind, grad);
  return grad;
}

export function drawTanjiro(g: CanvasRenderingContext2D, p: TanjiroPose) {
  g.save();
  g.globalAlpha = p.alpha;
  g.translate(p.x, p.y);
  // ground shadow (shrinks while airborne is handled by caller via bob sign;
  // keep it simple and stable under the feet point)
  // wisteria light pool under the feet: ties the sprite to the scene grade
  const pool = poolGradient(g, "tanjiro");
  g.save();
  g.translate(0, 4);
  g.scale(1, 0.2);
  g.translate(0, -4);
  g.fillStyle = pool;
  g.beginPath();
  g.arc(0, 4, 62, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillStyle = "rgba(0,0,0,0.45)";
  g.beginPath();
  g.ellipse(0, 4, 34, 7.5, 0, 0, Math.PI * 2);
  g.fill();

  g.scale(p.dir, 1);
  g.translate(p.lungeX, p.bob);

  // ukiyo-e wave dragged behind the blade, crest following the swing arc
  if (p.trail && p.trail.alpha > 0.02) {
    drawWaveImage(g, p.trail.x, p.trail.y, p.trail.w, p.trail.alpha, p.trail.rot);
    // bright blade edge line along the crest for sharpness
    g.save();
    g.translate(p.trail.x, p.trail.y);
    g.rotate(p.trail.rot);
    g.globalAlpha = p.trail.alpha * 0.85;
    g.strokeStyle = "rgba(235,252,255,0.95)";
    g.lineWidth = 3;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(-p.trail.w * 0.34, p.trail.w * 0.1);
    g.quadraticCurveTo(p.trail.w * 0.05, -p.trail.w * 0.16, p.trail.w * 0.46, -p.trail.w * 0.05);
    g.stroke();
    g.restore();
  }

  const isGiyu = p.character === "giyu";
  const def = isGiyu ? GIYU[p.frame] : TANJIRO[p.frame as TanjiroFrame];
  const spriteScale = isGiyu ? GIYU_SCALE : TANJIRO_SCALE;

  // dodge afterimages
  if (p.frame.startsWith("dodge") && p.spin === null) {
    for (const [off, a] of [[-26, 0.3], [-52, 0.18], [-80, 0.09]] as [number, number][]) {
      g.save();
      g.translate(off, 0);
      g.globalAlpha = p.alpha * a;
      drawSprite(g, def, spriteScale, 0, "#ff5a5a");
      g.restore();
    }
  }

  if (p.spin !== null) {
    g.translate(0, -88);
    g.rotate(p.spin);
    g.translate(0, 88);
  }
  g.rotate(p.lean);
  g.scale(1, p.squashY);
  // faint violet rim from the wisteria canopy behind him (back side)
  g.shadowColor = "rgba(167,139,250,0.55)";
  g.shadowBlur = 13;
  g.shadowOffsetX = -5;
  // hurt flash is white (brief), matching the boss heavy-hit flash
  drawSprite(g, def, spriteScale, p.flash, "#ffffff", 0.75, {
    w: 78, h: isGiyu ? 218 : 205, color: isGiyu ? "#7a1f2b" : "#3ecf7a",
  });
  g.restore();
}

/** Character-aware alias; drawTanjiro handles both frame sets. */
export const drawPlayer = drawTanjiro;

export type BossMode = "idle" | "raise" | "slam" | "sweep" | "lunge" | "roar" | "dead";

export interface BossPose {
  x: number;
  y: number; // ground
  dir: 1 | -1;
  time: number;
  mode: BossMode;
  frame: BossFrame;
  t: number; // 0..1 progress within the mode
  crouch: number; // 0..1
  flash: number;
  phase2: boolean;
  alpha: number;
  recoilX?: number; // visual-only knockback offset, world px (hitbox unmoved)
  flashWhite?: boolean; // crit / skill hit: stronger white flash
}

export function drawHandDemon(g: CanvasRenderingContext2D, p: BossPose) {
  g.save();
  g.globalAlpha = p.alpha;
  g.translate(p.x + (p.recoilX ?? 0), p.y);
  // wisteria light pool + ground shadow (shadow stays with the body offset;
  // recoil is small enough that the pair still reads as one mass)
  const pool = poolGradient(g, "boss");
  g.save();
  g.translate(0, 5);
  g.scale(1, 0.16);
  g.translate(0, -5);
  g.fillStyle = pool;
  g.beginPath();
  g.arc(0, 5, 175, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillStyle = "rgba(0,0,0,0.55)";
  g.beginPath();
  g.ellipse(6, 5, 104, 13, 0, 0, Math.PI * 2);
  g.fill();

  // phase-2 rage aura behind the body
  if (p.phase2 && p.mode !== "dead") {
    const pulse = 0.75 + Math.sin(p.time * 6) * 0.25;
    const aura = g.createRadialGradient(0, -150, 30, 0, -150, 215);
    aura.addColorStop(0, `rgba(229,72,77,${0.20 * pulse})`);
    aura.addColorStop(1, "rgba(229,72,77,0)");
    g.fillStyle = aura;
    g.beginPath();
    g.arc(0, -150, 215, 0, Math.PI * 2);
    g.fill();
  }

  g.scale(-p.dir, 1); // frames are drawn facing left
  const t = p.time;
  let rot = Math.sin(t * 1.5) * 0.012;
  let sx = 1 + p.crouch * 0.05;
  let sy = 1 - p.crouch * 0.1 + Math.sin(t * 1.7) * 0.011;
  let dx = 0;
  let dy = 0;

  switch (p.mode) {
    case "raise": {
      // rear back, claw lifted high before the slam/sweep
      const k = easeOut(p.t);
      rot -= 0.085 * k;
      sx += 0.03 * k;
      sy += 0.045 * k;
      dy -= 7 * k;
      dx -= 8 * k;
      break;
    }
    case "slam": {
      const k = easeIn(Math.min(1, p.t * 1.6));
      rot += -0.085 + 0.24 * k;
      dx += -8 + 34 * k;
      dy += -7 + 7 * k;
      sy -= 0.07 * Math.sin(Math.min(1, p.t) * Math.PI);
      sx += 0.05 * Math.sin(Math.min(1, p.t) * Math.PI);
      break;
    }
    case "sweep": {
      const k = Math.sin(Math.min(1, p.t) * Math.PI);
      rot += 0.13 * k;
      dx += 52 * k;
      sx += 0.07 * k;
      sy -= 0.04 * k;
      break;
    }
    case "lunge": {
      const k = Math.sin(Math.min(1, p.t) * Math.PI);
      rot += 0.15 * k;
      sx += 0.09 * k;
      sy -= 0.05 * k;
      break;
    }
    case "roar": {
      const shake = Math.sin(t * 42) * 0.012;
      rot += shake;
      sx += 0.045;
      sy += 0.05;
      dy -= 9;
      break;
    }
    case "dead": {
      const k = Math.min(1, p.t);
      rot += 0.16 * k;
      dy += 26 * k;
      sy -= 0.08 * k;
      break;
    }
    default:
      break;
  }

  g.translate(dx, dy);
  // recoil lean-back on heavy hits, proportional to the visual offset
  g.rotate(rot - (p.recoilX ?? 0) * 0.0016 * p.dir);
  g.scale(sx, sy);
  g.shadowColor = "rgba(139,104,232,0.38)";
  g.shadowBlur = 20;
  g.shadowOffsetX = -7;
  drawSprite(
    g, BOSS_FRAMES[p.frame], BOSS_SCALE, p.flash,
    p.flashWhite ? "#ffffff" : "#ff8a5e",
    p.flashWhite ? 0.85 : 0.5,
    { w: 310, h: 275, color: "#9b7ed9" },
  );
  g.shadowBlur = 0;
  g.shadowOffsetX = 0;

  // glowing eyes in phase 2 (head sits right of mound center in frame space)
  if (p.phase2 && p.mode !== "dead") {
    const glow = g.createRadialGradient(45, -238, 1, 45, -238, 32);
    glow.addColorStop(0, "rgba(255,214,64,0.55)");
    glow.addColorStop(1, "rgba(255,190,40,0)");
    g.fillStyle = glow;
    g.beginPath();
    g.arc(45, -238, 32, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

/** Erupting claw hand for the ground-spike attack (image, not code-drawn). */
export function drawSpikeHand(g: CanvasRenderingContext2D, x: number, groundY: number, heightFrac: number) {
  if (!SPIKE.complete || SPIKE.naturalWidth === 0 || heightFrac <= 0) return;
  const targetH = 148;
  const scale = targetH / SPIKE.naturalHeight;
  const w = SPIKE.naturalWidth * scale;
  const h = targetH;
  g.save();
  g.beginPath();
  g.rect(x - w, groundY - h - 6, w * 2, h + 8);
  g.clip();
  // rise from below ground; wrist/forearm stays buried
  const top = groundY + 14 - h * heightFrac;
  g.drawImage(SPIKE, x - w * 0.42, top, w, h);
  g.restore();
  // dirt mound at the base
  g.fillStyle = "rgba(24,20,44,0.85)";
  g.beginPath();
  g.ellipse(x, groundY + 5, 40, 9, 0, 0, Math.PI * 2);
  g.fill();
}

export function easeOut(x: number) {
  return 1 - Math.pow(1 - x, 3);
}
export function easeIn(x: number) {
  return x * x * x;
}
export function easeInOut(x: number) {
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

/**
 * Foreground wisteria strands hanging from the top corners only
 * (x within ~120px of each edge, never over the fighters).
 * One strand is pre-rendered once; per frame we only drawImage it with
 * sway + parallax offset — no gradient/cluster allocation in the loop.
 */
const FG_STRANDS: { edge: 0 | 1; x: number; len: number; phase: number; wdt: number }[] = [
  ...Array.from({ length: 5 }, (_, i) => ({
    edge: 0 as const, x: 10 + i * 27, len: 78 + ((i * 53) % 82), phase: i * 1.7, wdt: 34 - i * 3,
  })),
  ...Array.from({ length: 5 }, (_, i) => ({
    edge: 1 as const, x: 10 + i * 27, len: 78 + ((i * 41) % 82), phase: i * 2.3 + 1, wdt: 34 - i * 3,
  })),
];
let fgStrandCanvas: HTMLCanvasElement | null = null;
function strandCanvas(): HTMLCanvasElement {
  if (fgStrandCanvas) return fgStrandCanvas;
  const c = document.createElement("canvas");
  c.width = 56;
  c.height = 220;
  const g = c.getContext("2d")!;
  // stem
  g.strokeStyle = "rgba(46,32,74,0.9)";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(28, 0);
  g.quadraticCurveTo(24, 110, 28, 214);
  g.stroke();
  const clusters = 14;
  for (let i = 0; i < clusters; i++) {
    const k = i / clusters;
    const cy = 8 + i * 15;
    const r = 17 * (1 - k * 0.74);
    const cx = 28 + Math.sin(i * 2.1) * 5 * (1 - k);
    const grad = g.createRadialGradient(cx - 4, cy - 4, 1, cx, cy, r);
    grad.addColorStop(0, "rgba(214,188,255,0.96)");
    grad.addColorStop(0.55, "rgba(151,112,240,0.92)");
    grad.addColorStop(1, "rgba(92,60,186,0.88)");
    g.fillStyle = grad;
    g.beginPath();
    g.ellipse(cx, cy, r, r * 1.28, 0, 0, Math.PI * 2);
    g.fill();
  }
  fgStrandCanvas = c;
  return c;
}
export function drawWisteriaForeground(
  g: CanvasRenderingContext2D,
  w: number,
  time: number,
  offsetX: number, // parallax px, already scaled by caller (foreground = fastest)
) {
  const img = strandCanvas();
  g.save();
  g.globalAlpha = 0.82;
  for (const s of FG_STRANDS) {
    const baseX = s.edge === 0 ? s.x : w - s.x;
    const sway = Math.sin(time * 0.9 + s.phase) * 4;
    g.save();
    g.translate(baseX + offsetX, -6);
    g.rotate((sway + offsetX * 0.35) * 0.004);
    g.drawImage(img, -s.wdt / 2, 0, s.wdt, s.len);
    g.restore();
  }
  g.restore();
}

// ---- Skill cut-in: full-screen theatrical key frame ----
// AI-redrawn 2048x1152 key frames (not anime screenshots). On skill release
// the battle freezes briefly while this fills the screen with a slow push-in,
// letterbox bars and calligraphy skill name, then cuts back to the fight.
const CUTIN: Record<1 | 2, HTMLImageElement> = { 1: load(cutin1Src), 2: load(cutin2Src) };
// Cinematic kinds: 1/2 = 炭治郎壹/贰；g2/g9/g10/g11 = 义勇贰/玖/拾/拾壹。
// 义勇无 cutin 立绘素材，未缓冲回退用对应逐帧大图+横幅（见 drawCutIn）。
export type CinematicKind = 1 | 2 | "g2" | "g9" | "g10" | "g11";
const GIYU_CUTIN_FRAME: Record<"g2" | "g9" | "g10" | "g11", GiyuFrame> = {
  g2: "jump2", g9: "atk12", g10: "atk32", g11: "idle1",
};
const GIYU_CUTIN_NAME: Record<"g2" | "g9" | "g10" | "g11", string> = {
  g2: "贰之型 · 水车", g9: "玖之型 · 水流飞沫",
  g10: "拾之型 · 生生流转", g11: "拾壹之型 · 凪",
};
export function preloadCutIns() {
  for (const img of Object.values(CUTIN)) {
    if (img.decode) void img.decode().catch(() => {});
  }
}

export function drawCutIn(
  g: CanvasRenderingContext2D,
  kind: CinematicKind,
  t: number, // 0..1 progress
  dir: 1 | -1,
  w: number,
  h: number,
) {
  const img = kind === 1 || kind === 2 ? CUTIN[kind] : null;
  const fadeIn = Math.min(1, t / 0.1);
  const fadeOut = Math.min(1, (1 - t) / 0.14);
  const alpha = Math.min(fadeIn, fadeOut);
  g.save();
  g.globalAlpha = alpha;
  g.fillStyle = "#04060f";
  g.fillRect(0, 0, w, h);
  if (img && img.complete && img.naturalWidth > 0) {
    // slow cinematic push-in + slight pan toward the slash direction
    const zoom = 1.16 - 0.13 * easeOut(t);
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const panX = dir * (-26 + 26 * easeOut(t));
    g.save();
    g.translate(w / 2 + panX, h / 2);
    g.scale(dir, 1);
    g.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    g.restore();
  }
  if (!img) {
    // 义勇回退：静水深蓝底 + 对应逐帧放大推近 + 水纹环（拾壹凪为静水领域感）
    const bgGrad = g.createRadialGradient(w / 2, h * 0.46, 40, w / 2, h * 0.46, w * 0.62);
    bgGrad.addColorStop(0, kind === "g11" ? "#10283e" : "#0d2c46");
    bgGrad.addColorStop(1, "#04060f");
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const rr = 90 + i * 74 + easeOut(t) * 36;
      g.save();
      g.globalAlpha = alpha * (0.34 - i * 0.07);
      g.strokeStyle = "#7fd4f7";
      g.lineWidth = 2.4;
      g.beginPath();
      g.ellipse(w / 2, h * 0.72, rr * 1.7, rr * 0.34, 0, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
    const def = GIYU[GIYU_CUTIN_FRAME[kind as "g2" | "g9" | "g10" | "g11"]];
    const zoom = 1.1 - 0.08 * easeOut(t);
    g.save();
    g.translate(w / 2 + dir * (-18 + 18 * easeOut(t)), h * 0.86);
    g.scale(dir, 1);
    drawSprite(g, def, GIYU_SCALE * 1.85 * zoom, 0, "#ffffff", 0.5, {
      w: 150, h: 400, color: "#7a1f2b",
    });
    g.restore();
  }
  // radial speed lines converging off-center, anime impact framing
  g.save();
  g.globalAlpha = alpha * 0.16 * Math.sin(Math.min(1, t * 1.4) * Math.PI);
  g.strokeStyle = "#dff4ff";
  g.lineWidth = 2;
  const cx = w * (dir > 0 ? 0.68 : 0.32);
  const cy = h * 0.46;
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2 + ((i * 37) % 10) * 0.02;
    const r0 = 300 + ((i * 53) % 90);
    const r1 = r0 + 90 + ((i * 29) % 130);
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.62);
    g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.62);
    g.stroke();
  }
  g.restore();
  // letterbox bars sliding in
  const barH = 52 * easeOut(Math.min(1, t / 0.22));
  g.fillStyle = "#000000";
  g.fillRect(0, 0, w, barH);
  g.fillRect(0, h - barH, w, barH);
  // calligraphy skill name, ink-reveal, lower-left above the bar
  const name =
    kind === 1 ? "壹之型 · 水面斩击"
    : kind === 2 ? "贰之型 · 水车"
    : GIYU_CUTIN_NAME[kind];
  const reveal = Math.min(1, Math.max(0, (t - 0.14) / 0.34));
  if (reveal > 0) {
    g.save();
    g.globalAlpha = alpha;
    g.textAlign = "left";
    const nx = 44;
    const ny = h - barH - 34;
    g.font = "700 21px 'Noto Serif SC','Songti SC',serif";
    g.fillStyle = "#aee6ff";
    g.shadowColor = "rgba(0,0,0,0.9)";
    g.shadowBlur = 8;
    g.fillText("水 之 呼 吸", nx + 3, ny - 52);
    g.font = "900 54px 'Noto Serif SC','Songti SC','STSong',serif";
    const tw = g.measureText(name).width;
    g.beginPath();
    g.rect(nx - 6, ny - 62, (tw + 16) * easeOut(reveal), 78);
    g.clip();
    g.shadowColor = "rgba(56,182,232,0.9)";
    g.shadowBlur = 20;
    g.lineWidth = 8;
    g.strokeStyle = "rgba(4,14,32,0.95)";
    g.strokeText(name, nx, ny);
    const grad = g.createLinearGradient(0, ny - 50, 0, ny + 6);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.55, "#cdeffb");
    grad.addColorStop(1, "#54c8f0");
    g.fillStyle = grad;
    g.fillText(name, nx, ny);
    g.shadowBlur = 0;
    g.fillStyle = "rgba(84,200,240,0.95)";
    g.fillRect(nx, ny + 12, tw * easeOut(reveal), 3.5);
    g.restore();
  }
  // impact flash on entry
  if (t < 0.12) {
    g.fillStyle = `rgba(220,246,255,${(1 - t / 0.12) * 0.55})`;
    g.fillRect(0, 0, w, h);
  }
  g.restore();
}
