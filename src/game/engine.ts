import {
  drawCutIn,
  drawHandDemon,
  drawSplash,
  drawSpikeHand,
  drawTanjiro,
  drawTravellingWave,
  drawWaterWheel,
  drawWisteriaForeground,
  easeOut,
  preloadSprites,
  type BossFrame,
  type BossPose,
  type TanjiroFrame,
  type TanjiroPose,
} from "./draw";
import { sfx } from "./audio";

export const VIEW_W = 960;
export const VIEW_H = 540;
const GROUND_Y = 466;
const ARENA_MIN = 46;
const ARENA_MAX = 914;

export type InputName = "left" | "right" | "jump" | "attack" | "dodge" | "skill1" | "skill2";

export interface HudState {
  playerHp: number;
  playerMax: number;
  bossHp: number;
  bossMax: number;
  cd1: number;
  cd1Max: number;
  cd2: number;
  cd2Max: number;
  timeMs: number;
  phase2: boolean;
}

interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; maxLife: number; size: number; color: string; gravity: number;
  shape: "circle" | "petal" | "spark" | "drop" | "mist";
}
interface Floater {
  x: number; y: number; vy: number; life: number; text: string; color: string; size: number;
}
interface Projectile {
  x: number; y: number; dir: 1 | -1; life: number; age: number; hitDone: boolean;
}
/** Foam splash artwork burst (skill impacts, wheel ticks, landings). */
interface SplashFx {
  x: number; y: number; t: number; dur: number; size: number; rot: number; squashY: number;
}
/** Ground shockwave ring (boss slam impact). t may start negative = delay. */
interface RingFx {
  x: number; y: number; t: number; dur: number; maxR: number;
}

// 壹之型 presentation timing (damage/cooldown unchanged): breath windup,
// then the wave launches on the slash.
const SKILL1_DUR = 0.55;
const SKILL1_LAUNCH = 0.2;
const SKILL2_DUR = 0.68;

// Full-screen animated skill cinematics (AI-redrawn clips with voice, trimmed
// to ~4.3s: windup close-up -> shout -> burst -> settle). Damage settles at
// the burst moment inside the clip; the battle stays frozen and the player
// invulnerable until the clip ends or is skipped. Clip timeline seconds:
// skill 1 slash wave bursts at 2.15; skill 2 wheel is fully formed at 2.45
// and ticks 4 segments 0.2s apart (17 each, same numbers as the arena wheel).
const CLIP: Record<1 | 2, { dur: number; burst: number }> = {
  1: { dur: 4.29, burst: 2.15 },
  2: { dur: 4.42, burst: 2.45 },
};
const WATER_COLORS = ["#dff6ff", "#aee6ff", "#54c8f0", "#2f9fd8", "#ffffff"];
interface Spike {
  x: number; warn: number; erupt: number; hitDone: boolean;
}

type BossAttack = "slam" | "sweep" | "spikes" | "lunge";

const IDLE_FRAMES: TanjiroFrame[] = ["idle1", "idle2", "idle3", "idle4"];
const RUN_FRAMES: TanjiroFrame[] = ["run1", "run2", "run3", "run4", "run5", "run6"];
const ATK_FRAMES: TanjiroFrame[][] = [
  ["atk11", "atk12", "atk13"],
  ["atk21", "atk22", "atk23"],
  ["atk31", "atk32", "atk33"],
];
const BOSS_IDLE_FRAMES: BossFrame[] = ["idle1", "idle2", "idle3", "idle4"];
const BOSS_MOVE_FRAMES: BossFrame[] = ["move1", "move2", "move3", "move4"];
const BOSS_DEAD_FRAMES: BossFrame[] = ["dead1", "dead2", "dead3", "dead4"];

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

export class Battle {
  private canvas: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private bg: HTMLImageElement;
  private onEnd: (result: "victory" | "defeat", durationMs: number) => void;
  private onHud: (hud: HudState) => void;
  private raf = 0;
  private lastTs = 0;
  private destroyed = false;
  paused = false;

  private held = new Set<InputName>();
  private pressed = new Set<InputName>();
  // Input buffering: an action press stays valid for a short real-time window
  // so taps landing during dodge / skill recovery / the cinematic cut-back
  // fire as soon as they legally can instead of being swallowed.
  private realT = 0;
  private bufferUntil: Partial<Record<InputName, number>> = {};
  private time = 0;
  private battleMs = 0;
  private shake = 0;
  private hitstop = 0;
  private slowmo = 0;
  private endTimer = -1;
  private endResult: "victory" | "defeat" = "victory";
  private banner = "";
  private bannerT = 0;
  private bannerDur = 1;
  private bannerKind: "info" | "skill" = "info";
  private dimAlpha = 0; // scene darkens during skill windup
  // skill cut-in: battle freezes while the key frame fills the screen
  private cutin: { kind: 1 | 2; t: number; dur: number } | null = null;
  private pendingSkill: 1 | 2 | null = null;
  cutinEnabled = true;
  // animated skill cinematic: React owns the <video>, the engine owns the
  // timeline (damage at burst, skip/fail handling, safety timeout).
  private cinematic: {
    kind: 1 | 2; t: number; ticksDone: number; anyHit: boolean; phaseTriggered: boolean;
  } | null = null;
  private onCinematic: ((kind: 1 | 2) => boolean) | null = null;
  private onCinematicEnd: (() => void) | null = null;
  private flashAlpha = 0; // release flash
  private hurtVignette = 0;
  // hit combo: counts every landed normal/skill hit, 2.5s without a hit
  // or taking damage clears it
  private combo = 0;
  private comboTimer = 0;
  private comboPop = 0; // 1 -> 0 scale-pop animation on each new hit
  private rings: RingFx[] = [];
  // cached static gradients / sprites (avoid per-frame allocation)
  private gradCache: { grade?: CanvasGradient; vignette?: CanvasGradient } = {};
  private canopyCanvas: HTMLCanvasElement | null = null;
  private fogSprite: HTMLCanvasElement | null = null;
  private mistSprite: HTMLCanvasElement | null = null;
  private hudTimer = 0;

  // player
  private p = {
    x: 200, y: GROUND_Y, vx: 0, vy: 0, dir: 1 as 1 | -1,
    hp: 130, maxHp: 130, grounded: true,
    attackT: -1, attackIdx: 0, attackHitDone: false, comboWindow: 0,
    dodgeT: -1, dodgeCd: 0, iframes: 0, hurtT: 0, flash: 0,
    cd1: 0, cd2: 0, skillT: -1, skillKind: 0, wheelTick: 0,
    skillLaunched: false, wheelRot: 0, wasGrounded: true, wheelAfterT: 0,
    // post-cinematic follow-through is visual only: skills/attacks may
    // interrupt it immediately instead of waiting out the recovery
    skillVisualOnly: false,
    runPhase: 0, sinceHurt: 99, dead: false,
  };
  // boss
  private b = {
    x: 720, dir: -1 as 1 | -1, hp: 760, maxHp: 760,
    state: "move" as "move" | "telegraph" | "attack" | "recover" | "roar" | "dead",
    stateT: 0, attackCd: 1.7, attack: "slam" as BossAttack,
    impactDone: false, flash: 0, phase2: false, lungeVx: 0, alpha: 1,
    recoil: 0, recoilVx: 0, flashWhiteT: 0,
  };

  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private projectiles: Projectile[] = [];
  private splashes: SplashFx[] = [];
  private spikes: Spike[] = [];
  private petalTimer = 0;

  constructor(
    canvas: HTMLCanvasElement,
    bg: HTMLImageElement,
    opts: {
      onEnd: (result: "victory" | "defeat", durationMs: number) => void;
      onHud: (hud: HudState) => void;
      cutinEnabled?: boolean;
      /** Start the animated clip; return false if it is not ready to play. */
      onCinematic?: (kind: 1 | 2) => boolean;
      onCinematicEnd?: () => void;
    },
  ) {
    this.canvas = canvas;
    const g = canvas.getContext("2d");
    if (!g) throw new Error("canvas 2d unavailable");
    this.g = g;
    this.bg = bg;
    this.onEnd = opts.onEnd;
    this.onHud = opts.onHud;
    this.cutinEnabled = opts.cutinEnabled ?? true;
    this.onCinematic = opts.onCinematic ?? null;
    this.onCinematicEnd = opts.onCinematicEnd ?? null;
    preloadSprites();
    window.addEventListener("keydown", this.keyDown);
    window.addEventListener("keyup", this.keyUp);
    this.showBanner("藤袭山 · 手鬼", 1.8);
    // Test/debug hook: lets verification read live battle state.
    (window as unknown as { __battle?: Battle }).__battle = this;
  }

  snapshot() {
    return {
      playerHp: this.p.hp, bossHp: this.b.hp, playerX: Math.round(this.p.x),
      bossX: Math.round(this.b.x), bossState: this.b.state, timeMs: Math.round(this.battleMs),
      phase2: this.b.phase2, paused: this.paused,
      cutin: this.cutin ? this.cutin.kind : 0, skillKind: this.p.skillKind,
      cinematic: this.cinematic ? this.cinematic.kind : 0,
      cinematicT: this.cinematic ? Math.round(this.cinematic.t * 100) / 100 : 0,
      cd1: Math.round(this.p.cd1 * 10) / 10, cd2: Math.round(this.p.cd2 * 10) / 10,
      skillVisualOnly: this.p.skillVisualOnly,
      combo: this.combo, bossRecoil: Math.round(this.b.recoil),
      buffered: (["skill1", "skill2", "attack", "dodge", "jump"] as InputName[]).filter(
        (n) => (this.bufferUntil[n] ?? 0) > this.realT,
      ),
    };
  }

  start() {
    this.lastTs = performance.now();
    const loop = (ts: number) => {
      if (this.destroyed) return;
      const dt = clamp((ts - this.lastTs) / 1000, 0, 1 / 30);
      this.lastTs = ts;
      if (!this.paused) this.update(dt);
      this.render();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("keydown", this.keyDown);
    window.removeEventListener("keyup", this.keyUp);
  }

  setCutinEnabled(enabled: boolean) {
    this.cutinEnabled = enabled;
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.lastTs = performance.now();
    if (paused) {
      // never let a press made under the pause overlay fire on resume
      this.pressed.clear();
      this.bufferUntil = {};
    }
  }

  setInput(name: InputName, down: boolean) {
    if (down) {
      if (!this.held.has(name)) this.pressed.add(name);
      this.held.add(name);
      if (name !== "left" && name !== "right") {
        this.bufferUntil[name] = this.realT + 0.5;
      }
    } else {
      this.held.delete(name);
    }
  }

  /** Fresh press or still-valid buffered press (see bufferUntil). */
  private want(name: InputName): boolean {
    return this.pressed.has(name) || (this.bufferUntil[name] ?? 0) > this.realT;
  }

  private consume(name: InputName) {
    this.pressed.delete(name);
    this.bufferUntil[name] = 0;
  }

  private keyMap: Record<string, InputName> = {
    ArrowLeft: "left", KeyA: "left",
    ArrowRight: "right", KeyD: "right",
    ArrowUp: "jump", KeyW: "jump", Space: "jump",
    KeyJ: "attack", KeyZ: "attack",
    KeyK: "dodge", KeyX: "dodge", ShiftLeft: "dodge", ShiftRight: "dodge",
    KeyU: "skill1", KeyC: "skill1",
    KeyI: "skill2", KeyV: "skill2",
  };

  private keyDown = (e: KeyboardEvent) => {
    const name = this.keyMap[e.code];
    if (!name) return;
    e.preventDefault();
    if (!e.repeat) this.setInput(name, true);
  };
  private keyUp = (e: KeyboardEvent) => {
    const name = this.keyMap[e.code];
    if (!name) return;
    e.preventDefault();
    this.setInput(name, false);
  };

  private showBanner(text: string, dur = 1.4, kind: "info" | "skill" = "info") {
    this.banner = text;
    this.bannerT = dur;
    this.bannerDur = dur;
    this.bannerKind = kind;
  }

  private addSplash(x: number, y: number, size: number, dur = 0.42, squashY = 1) {
    this.splashes.push({ x, y, t: 0, dur, size, rot: rand(-0.5, 0.5), squashY });
    if (this.splashes.length > 10) this.splashes.shift();
  }

  /** Water droplets with foam palette, biased along dirX when given. */
  private droplets(x: number, y: number, n: number, speed: number, dirX = 0, upBias = 0) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * rand(0.3, 1.05);
      this.particles.push({
        x: x + rand(-8, 8), y: y + rand(-8, 8),
        vx: Math.cos(a) * v + dirX * speed * 0.55,
        vy: Math.sin(a) * v - upBias,
        life: 0, maxLife: rand(0.4, 0.95), size: rand(1.9, 4.4),
        color: WATER_COLORS[Math.floor(Math.random() * WATER_COLORS.length)] ?? "#aee6ff",
        gravity: 980, shape: "drop",
      });
    }
    if (this.particles.length > 680) this.particles.splice(0, this.particles.length - 680);
  }

  // ---------------- update ----------------
  private update(rawDt: number) {
    this.realT += rawDt;
    if (this.cinematic) {
      this.cinematic.t += rawDt;
      this.settleCinematicDamage(false);
      this.pressed.clear();
      // Cooldowns keep ticking through the clip (6s/10s mean 6s/10s, not
      // clip-length + cooldown) and the HUD keeps refreshing so the skill
      // buttons visibly count down instead of looking dead.
      this.p.cd1 = Math.max(0, this.p.cd1 - rawDt);
      this.p.cd2 = Math.max(0, this.p.cd2 - rawDt);
      this.tickHud(rawDt);
      // Safety net only: the video 'ended' event normally finishes the clip.
      // If playback stalls and no event arrives, never freeze the battle.
      if (this.cinematic && this.cinematic.t >= CLIP[this.cinematic.kind].dur + 2.5) {
        this.finishCinematic();
      }
      return;
    }
    if (this.cutin) {
      this.cutin.t += rawDt;
      this.pressed.clear();
      this.p.cd1 = Math.max(0, this.p.cd1 - rawDt);
      this.p.cd2 = Math.max(0, this.p.cd2 - rawDt);
      this.tickHud(rawDt);
      if (this.cutin.t >= this.cutin.dur) {
        const kind = this.pendingSkill;
        this.cutin = null;
        this.pendingSkill = null;
        if (kind) this.activateSkill(kind);
      }
      return;
    }
    let dt = rawDt;
    if (this.hitstop > 0) {
      this.hitstop -= rawDt;
      dt *= 0.12;
    }
    if (this.slowmo > 0) {
      this.slowmo -= rawDt;
      dt *= 0.35;
    }
    this.time += dt;
    if (this.endTimer < 0) this.battleMs += dt * 1000;
    this.shake = Math.max(0, this.shake - rawDt * 26);
    this.hurtVignette = Math.max(0, this.hurtVignette - rawDt * 1.8);
    this.bannerT = Math.max(0, this.bannerT - rawDt);
    this.tickCombo(rawDt);
    this.flashAlpha = Math.max(0, this.flashAlpha - rawDt * 1.1);
    // dim holds through the 壹之型 windup, then releases with the slash
    const winding = this.p.skillT >= 0 && this.p.skillKind === 1 && !this.p.skillLaunched;
    this.dimAlpha = clamp(this.dimAlpha + (winding ? rawDt * 1.6 : -rawDt * 2.4), 0, 0.34);
    for (const s of this.splashes) s.t += dt;
    this.splashes = this.splashes.filter((s) => s.t < s.dur);
    for (const r of this.rings) r.t += dt;
    this.rings = this.rings.filter((r) => r.t < r.dur);

    this.updatePlayer(dt);
    this.updateBoss(dt);
    this.updateProjectiles(dt);
    this.updateSpikes(dt);
    this.updateParticles(dt);
    this.pressed.clear();

    this.tickHud(rawDt);

    if (this.endTimer >= 0) {
      this.endTimer -= rawDt;
      if (this.endTimer < 0) {
        this.onEnd(this.endResult, Math.round(this.battleMs));
        this.destroy();
      }
    }
  }

  private tickHud(rawDt: number) {
    this.hudTimer -= rawDt;
    if (this.hudTimer <= 0) {
      this.hudTimer = 0.08;
      this.onHud(this.hud());
    }
  }

  private tickCombo(rawDt: number) {
    this.comboPop = Math.max(0, this.comboPop - rawDt * 5);
    if (this.combo > 0) {
      this.comboTimer -= rawDt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
  }

  private addRing(x: number, y: number, maxR: number, dur = 0.5, delay = 0) {
    this.rings.push({ x, y, t: -delay, dur, maxR });
    if (this.rings.length > 12) this.rings.shift();
  }

  private hud(): HudState {
    return {
      playerHp: Math.max(0, Math.ceil(this.p.hp)), playerMax: this.p.maxHp,
      bossHp: Math.max(0, Math.ceil(this.b.hp)), bossMax: this.b.maxHp,
      cd1: Math.max(0, this.p.cd1), cd1Max: 6,
      cd2: Math.max(0, this.p.cd2), cd2Max: 10,
      timeMs: Math.round(this.battleMs), phase2: this.b.phase2,
    };
  }

  private updatePlayer(dt: number) {
    const p = this.p;
    p.cd1 = Math.max(0, p.cd1 - dt);
    p.cd2 = Math.max(0, p.cd2 - dt);
    p.wheelAfterT = Math.max(0, p.wheelAfterT - dt);
    p.dodgeCd = Math.max(0, p.dodgeCd - dt);
    p.iframes = Math.max(0, p.iframes - dt);
    p.flash = Math.max(0, p.flash - dt * 5);
    p.hurtT = Math.max(0, p.hurtT - dt);
    p.sinceHurt += dt;
    // 全集中呼吸: slow regen after 6s without taking damage (forgiving difficulty)
    if (!p.dead && p.sinceHurt > 6 && p.hp > 0 && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + dt * 2.2);
    }
    if (p.dead) {
      p.vy += 1900 * dt;
      p.y = Math.min(GROUND_Y, p.y + p.vy * dt);
      return;
    }

    const busy = p.attackT >= 0 || p.skillT >= 0;
    const moveDir = (this.held.has("right") ? 1 : 0) - (this.held.has("left") ? 1 : 0);

    // dodge
    if (this.want("dodge") && p.dodgeCd <= 0 && p.dodgeT < 0) {
      this.consume("dodge");
      p.dodgeT = 0.22;
      p.dodgeCd = 0.85;
      p.iframes = Math.max(p.iframes, 0.32);
      if (moveDir !== 0) p.dir = moveDir as 1 | -1;
      p.attackT = -1;
      p.skillT = -1;
      p.skillVisualOnly = false;
      sfx.dodge();
      this.burst(p.x, p.y - 40, 10, "#9fd8f2", 130, "spark");
      this.droplets(p.x - p.dir * 20, p.y - 46, 8, 170, -p.dir, 30);
    }
    if (p.dodgeT >= 0) {
      p.dodgeT -= dt;
      p.vx = p.dir * 730;
      if (p.dodgeT < 0) p.vx = 0;
    } else if (p.skillT >= 0 && p.skillKind === 2) {
      // water wheel: surge forward, hover
      p.vx = p.dir * 400;
      p.vy = Math.min(p.vy, 60);
    } else if (!busy || !p.grounded) {
      const speed = p.grounded ? 305 : 285;
      p.vx = moveDir * speed;
      if (moveDir !== 0 && p.attackT < 0) p.dir = moveDir as 1 | -1;
    } else {
      p.vx *= Math.pow(0.001, dt); // plant feet while swinging on ground
    }

    // jump
    if (this.want("jump") && p.grounded && p.dodgeT < 0) {
      this.consume("jump");
      p.vy = -800;
      p.grounded = false;
      sfx.jump();
      this.burst(p.x, GROUND_Y, 6, "#b9a8e8", 80, "circle");
    }

    // skills (damage / cooldowns unchanged). A press fires when the skill is
    // off cooldown and the player is free — or in a cancel window: the
    // post-cinematic follow-through (visual only), 壹之型 after its wave has
    // launched, or the second half of the water wheel. Presses outside those
    // windows stay buffered briefly (see want()) instead of being dropped.
    const skillFree =
      p.skillT < 0 ||
      p.skillVisualOnly ||
      (p.skillKind === 1 && p.skillLaunched) ||
      (p.skillKind === 2 && p.skillT < SKILL2_DUR / 2);
    if (this.want("skill1") && p.cd1 <= 0 && skillFree && p.dodgeT < 0 && this.endTimer < 0) {
      this.consume("skill1");
      this.requestSkill(1);
    } else if (this.want("skill2") && p.cd2 <= 0 && skillFree && p.dodgeT < 0 && this.endTimer < 0) {
      this.consume("skill2");
      this.requestSkill(2);
    }
    if (p.skillT >= 0) {
      p.skillT -= dt;
      if (p.skillKind === 1) {
        const age = SKILL1_DUR - p.skillT;
        if (!p.skillLaunched && age < SKILL1_LAUNCH) {
          // breath windup: mist and droplets stream in toward the blade
          for (let i = 0; i < 3; i++) {
            const a = rand(0, Math.PI * 2);
            const r = rand(70, 150);
            const sx = p.x + Math.cos(a) * r;
            const sy = p.y - 92 + Math.sin(a) * r * 0.72;
            this.particles.push({
              x: sx, y: sy,
              vx: (p.x + p.dir * 34 - sx) * 3.4,
              vy: (p.y - 104 - sy) * 3.4,
              life: 0, maxLife: 0.3, size: rand(3, 7),
              color: WATER_COLORS[Math.floor(Math.random() * 3)] ?? "#aee6ff",
              gravity: 0, shape: i === 0 ? "mist" : "drop",
            });
          }
        } else if (!p.skillLaunched) {
          // release: horizontal slash, the wave face unfolds off the blade
          p.skillLaunched = true;
          this.flashAlpha = 0.15;
          this.shake = Math.max(this.shake, 3);
          p.x = clamp(p.x + p.dir * 26, ARENA_MIN, ARENA_MAX);
          this.projectiles.push({
            x: p.x + p.dir * 92, y: p.y - 100, dir: p.dir, life: 1.1, age: 0, hitDone: false,
          });
          this.droplets(p.x + p.dir * 70, p.y - 100, 22, 300, p.dir, 60);
        }
      }
      if (p.skillKind === 2) {
        p.wheelTick -= dt;
        p.wheelAfterT = 0.55;
        p.wheelRot += dt * 17.5 * p.dir;
        // droplets flung tangentially off the spinning rim
        const cy = p.y - 92;
        for (let i = 0; i < 7; i++) {
          const a = rand(0, Math.PI * 2);
          const r = rand(132, 172);
          const tx = -Math.sin(a) * p.dir;
          const ty = Math.cos(a) * p.dir;
          this.particles.push({
            x: p.x + Math.cos(a) * r, y: cy + Math.sin(a) * r,
            vx: tx * rand(240, 420) + Math.cos(a) * 90,
            vy: ty * rand(240, 420) + Math.sin(a) * 90,
            life: 0, maxLife: rand(0.35, 0.7), size: rand(2.4, 5.4),
            color: WATER_COLORS[Math.floor(Math.random() * WATER_COLORS.length)] ?? "#aee6ff",
            gravity: 980, shape: "drop",
          });
        }
        // spray where the wheel kisses the ground
        if (p.y > GROUND_Y - 46) {
          this.droplets(p.x + rand(-50, 50), GROUND_Y - 4, 3, 200, p.dir, 240);
        }
        if (p.wheelTick <= 0) {
          p.wheelTick = 0.17;
          const dx = (this.b.x - p.x) * p.dir;
          if (dx > -95 && dx < 135 && Math.abs(p.y - GROUND_Y) < 190) {
            this.damageBoss(17, p.x + p.dir * 60, p.y - 90, false);
            this.addSplash(p.x + p.dir * 92, p.y - 96, 182, 0.38);
            this.droplets(p.x + p.dir * 86, p.y - 96, 14, 320, p.dir, 80);
            sfx.splashHit(false);
            this.hitstop = Math.max(this.hitstop, 0.028);
            this.shake = Math.max(this.shake, 2.6);
          }
        }
      }
      if (p.skillT < 0) {
        p.skillKind = 0;
        p.skillVisualOnly = false;
      }
    }

    // normal attack combo (3 hits); buffered presses chain the combo and may
    // interrupt the post-cinematic follow-through
    p.comboWindow = Math.max(0, p.comboWindow - dt);
    if (this.want("attack") && p.attackT < 0 && (p.skillT < 0 || p.skillVisualOnly) && p.dodgeT < 0) {
      this.consume("attack");
      p.skillT = -1;
      p.skillKind = 0;
      p.skillVisualOnly = false;
      if (p.comboWindow <= 0) p.attackIdx = 0;
      p.attackT = 0;
      p.attackHitDone = false;
      if (moveDir !== 0) p.dir = moveDir as 1 | -1;
      if (p.attackIdx === 2) sfx.swingHeavy();
      else sfx.swing();
      this.droplets(p.x + p.dir * 58, p.y - 102, p.attackIdx === 2 ? 16 : 9, 260, p.dir, 40);
      if (p.grounded) p.x = clamp(p.x + p.dir * 14, ARENA_MIN, ARENA_MAX);
    }
    if (p.attackT >= 0) {
      const durations = [0.3, 0.3, 0.42];
      const dur = durations[p.attackIdx] ?? 0.3;
      p.attackT += dt;
      const active = p.attackT > dur * 0.32 && p.attackT < dur * 0.78;
      if (active && !p.attackHitDone) {
        const dx = (this.b.x - p.x) * p.dir;
        const reach = p.attackIdx === 2 ? 148 : 132;
        if (dx > -30 && dx < reach && p.y > GROUND_Y - 235) {
          p.attackHitDone = true;
          const crit = p.y < GROUND_Y - 85; // airborne strike at the neck
          const dmg = [15, 17, 24][p.attackIdx] ?? 15;
          this.damageBoss(crit ? dmg * 1.6 : dmg, p.x + p.dir * 78, p.y - (crit ? 118 : 78), crit);
          this.hitstop = Math.max(this.hitstop, p.attackIdx === 2 ? 0.07 : 0.045);
        }
      }
      if (p.attackT >= dur) {
        p.attackT = -1;
        p.attackIdx = (p.attackIdx + 1) % 3;
        p.comboWindow = 0.85;
      }
    }

    // physics
    p.vy += 1900 * dt;
    p.x = clamp(p.x + p.vx * dt, ARENA_MIN, ARENA_MAX);
    p.y += p.vy * dt;
    if (p.y >= GROUND_Y) {
      if (!p.wasGrounded && p.vy > 300) {
        this.burst(p.x, GROUND_Y, 7, "#8f83c4", 90, "circle");
        // water-wheel landing: foam splash flattened on the ground
        if (p.skillKind === 2 || p.wheelAfterT > 0) {
          this.addSplash(p.x, GROUND_Y - 14, 250, 0.45, 0.42);
          this.droplets(p.x, GROUND_Y - 8, 20, 300, 0, 300);
          sfx.splashHit(false);
        }
      }
      p.y = GROUND_Y;
      p.vy = 0;
      p.grounded = true;
    } else {
      p.grounded = false;
    }
    p.wasGrounded = p.grounded;
    if (p.grounded && Math.abs(p.vx) > 40 && p.dodgeT < 0) p.runPhase += dt * 13;
  }

  /**
   * Skill press. With 特写 on: full-screen animated clip (voice on the video
   * track, no synthesized shout layered over it); if the clip is not ready,
   * fall back to the static key-frame cut-in, then the arena skill. With
   * 特写 off: the arena skill fires immediately with its name banner.
   */
  private requestSkill(kind: 1 | 2) {
    if (this.cutinEnabled && !this.cutin && !this.cinematic) {
      if (this.onCinematic?.(kind)) {
        this.cinematic = { kind, t: 0, ticksDone: 0, anyHit: false, phaseTriggered: false };
        this.p.attackT = -1;
        this.p.skillT = -1;
        this.p.skillKind = 0;
        this.p.skillVisualOnly = false;
        this.p.vx = 0;
        if (kind === 1) this.p.cd1 = 6;
        else this.p.cd2 = 10;
        // invulnerable for the whole clip plus a beat to re-orient
        this.p.iframes = Math.max(this.p.iframes, CLIP[kind].dur + 0.6);
        return;
      }
      this.cutin = { kind, t: 0, dur: 0.88 };
      this.pendingSkill = kind;
      this.p.skillT = -1;
      this.p.skillKind = 0;
      this.p.skillVisualOnly = false;
      // fair play: no cheap hits while the key frame is on screen
      this.p.iframes = Math.max(this.p.iframes, 1.15);
      sfx.cutin();
      return;
    }
    this.activateSkill(kind);
  }

  /** Settle every damage segment whose burst moment has arrived. */
  private settleCinematicDamage(all: boolean) {
    const c = this.cinematic;
    if (!c) return;
    const p = this.p;
    const burst = CLIP[c.kind].burst;
    if (c.kind === 1) {
      if (c.ticksDone > 0 || (!all && c.t < burst)) return;
      c.ticksDone = 1;
      // same reach as the travelling wave: must face the demon, arena-wide
      const dx = (this.b.x - p.x) * p.dir;
      if (dx > -90 && dx < 800) {
        c.anyHit = true;
        this.damageBoss(36, this.b.x - p.dir * 46, p.y - 112, false);
        this.addSplash(this.b.x - p.dir * 40, p.y - 104, 320, 0.5);
        this.droplets(this.b.x - p.dir * 40, p.y - 104, 30, 400, p.dir, 150);
      } else {
        this.floaters.push({ x: p.x + p.dir * 130, y: p.y - 130, vy: -46, life: 0.9, text: "未命中", color: "#9aa3c4", size: 20 });
      }
      return;
    }
    // skill 2: 4 wheel segments; simulate the forward surge the arena wheel
    // would make, so range/facing still matter the same way.
    while (c.ticksDone < 4 && (all || c.t >= burst + c.ticksDone * 0.2)) {
      const simX = p.x + p.dir * c.ticksDone * 72;
      const dx = (this.b.x - simX) * p.dir;
      if (dx > -95 && dx < 150 && Math.abs(p.y - GROUND_Y) < 200) {
        c.anyHit = true;
        this.damageBoss(17, this.b.x - p.dir * 40, p.y - 96 - c.ticksDone * 14, false);
        this.addSplash(this.b.x - p.dir * 34, p.y - 96, 200, 0.42);
        this.droplets(this.b.x - p.dir * 34, p.y - 96, 16, 330, p.dir, 90);
      }
      c.ticksDone += 1;
    }
    if (c.ticksDone >= 4 && !c.anyHit) {
      c.anyHit = true; // only report the whiff once
      this.floaters.push({ x: p.x + p.dir * 130, y: p.y - 130, vy: -46, life: 0.9, text: "未命中", color: "#9aa3c4", size: 20 });
    }
  }

  /** Clip ended, was skipped, or timed out: settle damage, resume battle. */
  finishCinematic() {
    const c = this.cinematic;
    if (!c) return;
    this.settleCinematicDamage(true);
    const kind = c.kind;
    const phaseTriggered = c.phaseTriggered;
    this.cinematic = null;
    this.pressed.clear();
    const p = this.p;
    // iframes were granted for the whole clip and do not tick during it;
    // reset to a short re-orient window instead of carrying ~4s of leftover
    // invulnerability back into the fight
    p.iframes = 0.55;
    // brief arena follow-through so the cut back into the fight reads as one
    // motion (visual only — damage already settled inside the clip, and it
    // never blocks the next skill/attack: see skillVisualOnly)
    p.skillVisualOnly = true;
    if (kind === 1) {
      p.skillT = 0.34;
      p.skillKind = 1;
      p.skillLaunched = true;
      this.projectiles.push({ x: p.x + p.dir * 92, y: p.y - 100, dir: p.dir, life: 0.8, age: 0, hitDone: true });
      this.droplets(p.x + p.dir * 70, p.y - 100, 20, 300, p.dir, 60);
    } else {
      p.skillT = 0.42;
      p.skillKind = 2;
      p.wheelTick = 10; // no further ticks: segments settled in the clip
      if (p.grounded) p.vy = -330;
      p.grounded = false;
      this.droplets(p.x, p.y - 30, 24, 240, 0, 180);
      this.addSplash(p.x, GROUND_Y - 16, 230, 0.42, 0.45);
    }
    // sounds suppressed during the clip (voice track owns the audio) land now
    if (this.b.state === "dead" && this.endTimer >= 0) {
      sfx.roar();
      window.setTimeout(() => sfx.victory(), 700);
    } else if (phaseTriggered) {
      sfx.roar();
    }
    this.onCinematicEnd?.();
  }

  /** Player tapped / pressed a key to skip (guarded against the cast input). */
  skipCinematic() {
    // 0.3s guard only absorbs the cast tap's own click landing on the
    // overlay; anything later is a deliberate skip and must respond
    if (this.cinematic && this.cinematic.t > 0.3) this.finishCinematic();
  }

  /**
   * Clip failed to load/play. Before any damage settles, fall back to the
   * static key-frame cut-in + arena skill; after that, just resume.
   */
  cinematicFailed() {
    const c = this.cinematic;
    if (!c) return;
    if (c.t < 0.4 && c.ticksDone === 0) {
      const kind = c.kind;
      this.cinematic = null;
      // cooldown was charged at cast time; refund it so the fallback arena
      // skill charges it exactly once
      if (kind === 1) this.p.cd1 = 0;
      else this.p.cd2 = 0;
      this.cutin = { kind, t: 0, dur: 0.88 };
      this.pendingSkill = kind;
      this.p.iframes = Math.max(this.p.iframes, 1.15);
      sfx.cutin();
      this.onCinematicEnd?.();
      return;
    }
    this.finishCinematic();
  }

  private activateSkill(kind: 1 | 2) {
    const p = this.p;
    p.attackT = -1;
    p.skillVisualOnly = false;
    if (kind === 1) {
      p.skillT = SKILL1_DUR;
      p.skillKind = 1;
      p.skillLaunched = false;
      p.cd1 = 6;
      if (!this.cutinEnabled) this.showBanner("水之呼吸 壹之型 · 水面斩击", 1.15, "skill");
      sfx.waterSlash();
    } else {
      p.skillT = SKILL2_DUR;
      p.skillKind = 2;
      p.cd2 = 10;
      p.wheelTick = 0;
      if (p.grounded) p.vy = -330;
      p.grounded = false;
      if (!this.cutinEnabled) this.showBanner("水之呼吸 贰之型 · 水车", 1.15, "skill");
      sfx.waterWheel();
      this.droplets(p.x, p.y - 30, 26, 240, 0, 180);
      this.addSplash(p.x, GROUND_Y - 16, 230, 0.42, 0.45);
    }
  }

  private damageBoss(dmg: number, hx: number, hy: number, crit: boolean) {
    const b = this.b;
    if (b.state === "dead" || this.endTimer >= 0) return;
    b.hp -= dmg;
    b.flash = 1;
    this.combo += 1;
    this.comboTimer = 2.5;
    this.comboPop = 1;
    // heavy hits (crit / skill / 3rd combo strike) visibly rock the mound
    // back; offset is visual only, b.x (judgement) never moves
    const heavy = crit || dmg >= 24;
    if (heavy) b.flashWhiteT = 0.16;
    const away = Math.sign(b.x - this.p.x) || this.p.dir;
    b.recoilVx += away * (crit ? 300 : dmg >= 30 ? 260 : dmg >= 24 ? 190 : 70);
    // during a cinematic the video voice track owns the audio; synthesized
    // hit/phase/death sounds are suppressed and land when the clip ends
    const silent = this.cinematic !== null;
    if (!silent) {
      if (crit) sfx.crit();
      else sfx.hit();
    }
    this.floaters.push({
      x: hx + rand(-14, 14), y: hy, vy: -74, life: 0.85,
      text: crit ? `${Math.round(dmg)} 弱点!` : `${Math.round(dmg)}`,
      color: crit ? "#ffd94d" : "#eaf6ff", size: crit ? 27 : 21,
    });
    if (this.floaters.length > 24) this.floaters.splice(0, this.floaters.length - 24);
    this.burst(hx, hy, crit ? 16 : 10, crit ? "#ffd94d" : "#7fd4f7", 210, "spark");
    this.burst(hx, hy, 6, "#a33b3b", 150, "circle");
    this.droplets(hx, hy, crit ? 16 : 8, 300, 0, 90);
    if (crit) this.addSplash(hx, hy, 210, 0.4);
    this.shake = Math.max(this.shake, crit ? 5 : 2.5);

    if (b.hp <= b.maxHp * 0.5 && !b.phase2 && b.hp > 0) {
      b.phase2 = true;
      b.state = "roar";
      b.stateT = 0;
      if (this.cinematic) this.cinematic.phaseTriggered = true;
      else {
        sfx.roar();
        window.setTimeout(() => sfx.phase(), 350);
      }
      this.showBanner("手鬼狂怒了——小心它的手臂!", 1.6);
      this.shake = 8;
      // breather for the player
      this.p.hp = Math.min(this.p.maxHp, this.p.hp + 22);
      this.floaters.push({ x: this.p.x, y: this.p.y - 140, vy: -52, life: 1.3, text: "全集中呼吸 +22", color: "#8ff2b0", size: 20 });
      this.burst(this.p.x, this.p.y - 60, 22, "#8ff2b0", 150, "spark");
    }
    if (b.hp <= 0) {
      b.hp = 0;
      b.state = "dead";
      b.stateT = 0;
      this.slowmo = 1.1;
      this.endResult = "victory";
      this.endTimer = 2.0;
      if (!this.cinematic) {
        sfx.roar();
        window.setTimeout(() => sfx.victory(), 700);
      }
      this.showBanner("斩首——手鬼讨伐完成", 2.2);
      for (let i = 0; i < 5; i++) {
        this.burst(b.x + rand(-70, 70), GROUND_Y - rand(30, 230), 18, "#c9b8ff", 240, "petal");
      }
    }
  }

  private damagePlayer(dmg: number, fromX: number) {
    const p = this.p;
    if (p.dead || p.iframes > 0 || this.endTimer >= 0) return;
    p.hp -= dmg;
    this.combo = 0;
    this.comboTimer = 0;
    p.iframes = 0.9;
    p.hurtT = 0.32;
    p.flash = 1;
    p.sinceHurt = 0;
    p.attackT = -1;
    p.skillT = -1;
    p.skillKind = 0;
    p.skillVisualOnly = false;
    const kb = p.x < fromX ? -1 : 1;
    p.x = clamp(p.x + kb * 44, ARENA_MIN, ARENA_MAX);
    if (p.grounded) p.vy = -260;
    this.hurtVignette = 1;
    this.shake = Math.max(this.shake, 6);
    sfx.hurt();
    this.floaters.push({ x: p.x, y: p.y - 138, vy: -60, life: 0.9, text: `-${dmg}`, color: "#ff7a7a", size: 23 });
    this.burst(p.x, p.y - 70, 12, "#ff8a8a", 190, "spark");
    if (p.hp <= 0) {
      p.hp = 0;
      p.dead = true;
      p.vy = -380;
      this.slowmo = 1.0;
      this.endResult = "defeat";
      this.endTimer = 2.0;
      window.setTimeout(() => sfx.defeat(), 500);
      this.showBanner("炭治郎倒下了……", 2.2);
    }
  }

  private updateBoss(dt: number) {
    const b = this.b;
    const p = this.p;
    b.flash = Math.max(0, b.flash - dt * 4.5);
    b.flashWhiteT = Math.max(0, b.flashWhiteT - dt);
    // recoil spring back to rest, capped so the mound never slides away
    b.recoilVx += (-b.recoil * 110 - b.recoilVx * 15) * dt;
    b.recoil = clamp(b.recoil + b.recoilVx * dt, -28, 28);
    b.stateT += dt;
    const dist = Math.abs(p.x - b.x);
    if (b.state !== "dead") b.dir = p.x < b.x ? -1 : 1;

    switch (b.state) {
      case "dead": {
        b.alpha = Math.max(0.25, 1 - b.stateT * 0.4);
        if (Math.random() < 0.5) {
          this.burst(b.x + rand(-80, 80), GROUND_Y - rand(0, 240), 3, "#b7a6e8", 90, "petal");
        }
        break;
      }
      case "roar": {
        if (b.stateT > 1.15) {
          b.state = "move";
          b.stateT = 0;
          b.attackCd = 0.7;
        }
        break;
      }
      case "move": {
        const speed = b.phase2 ? 74 : 56;
        const preferred = 215;
        if (dist > preferred + 26) b.x += b.dir * speed * dt;
        else if (dist < 128) b.x -= b.dir * speed * 0.7 * dt;
        b.x = clamp(b.x, 120, 860);
        b.attackCd -= dt;
        if (b.attackCd <= 0 && !p.dead) {
          b.attack = this.chooseAttack(dist);
          b.state = "telegraph";
          b.stateT = 0;
          b.impactDone = false;
          if (b.attack === "spikes") this.spawnSpikes();
        }
        break;
      }
      case "telegraph": {
        const dur = b.attack === "slam" ? 0.58 : b.attack === "sweep" ? 0.5 : b.attack === "lunge" ? 0.52 : 0.3;
        if (b.stateT >= dur) {
          b.state = "attack";
          b.stateT = 0;
          if (b.attack === "lunge") {
            b.lungeVx = b.dir * (b.phase2 ? 560 : 480);
            sfx.roar();
          }
        }
        break;
      }
      case "attack": {
        if (b.attack === "slam") {
          if (!b.impactDone && b.stateT > 0.2) {
            b.impactDone = true;
            const impactX = b.x + b.dir * 168;
            sfx.slam();
            this.shake = Math.max(this.shake, 9);
            this.burst(impactX, GROUND_Y, 26, "#9a8cc9", 300, "circle");
            this.burst(impactX, GROUND_Y - 8, 14, "#d9c8ff", 220, "spark");
            // ground shockwave rings +碎石 kicked up and outward
            this.addRing(impactX, GROUND_Y + 4, 150, 0.45);
            this.addRing(impactX, GROUND_Y + 4, 215, 0.62, 0.09);
            for (let i = 0; i < 22; i++) {
              const side = i % 2 === 0 ? -1 : 1;
              this.particles.push({
                x: impactX + rand(-16, 16), y: GROUND_Y - rand(0, 6),
                vx: side * rand(90, 340), vy: -rand(140, 420),
                life: 0, maxLife: rand(0.45, 0.9), size: rand(2.2, 5),
                color: i % 3 === 0 ? "#c9b8ff" : "#6f6396",
                gravity: 1150, shape: "circle",
              });
            }
            if (this.particles.length > 680) this.particles.splice(0, this.particles.length - 680);
            if (Math.abs(p.x - impactX) < 86 && p.y > GROUND_Y - 60) {
              this.damagePlayer(b.phase2 ? 20 : 17, impactX);
            }
          }
          if (b.stateT > 0.42) this.toRecover();
        } else if (b.attack === "sweep") {
          if (!b.impactDone && b.stateT > 0.16) {
            b.impactDone = true;
            sfx.swingHeavy();
            const dx = (p.x - b.x) * b.dir;
            if (dx > 30 && dx < 238 && p.y > GROUND_Y - 150) {
              this.damagePlayer(b.phase2 ? 16 : 14, b.x);
            }
          }
          if (b.stateT > 0.44) this.toRecover();
        } else if (b.attack === "lunge") {
          b.x = clamp(b.x + b.lungeVx * dt, 110, 870);
          b.lungeVx *= Math.pow(0.12, dt);
          if (!b.impactDone && Math.abs(p.x - b.x) < 92 && p.y > GROUND_Y - 170) {
            b.impactDone = true;
            this.damagePlayer(b.phase2 ? 22 : 19, b.x);
          }
          if (b.stateT > 0.55) this.toRecover();
        } else {
          // spikes: warnings already placed; brief pause then recover
          if (b.stateT > 0.25) this.toRecover();
        }
        break;
      }
      case "recover": {
        const dur = b.phase2 ? 0.62 : 0.85;
        if (b.stateT >= dur) {
          b.state = "move";
          b.stateT = 0;
          b.attackCd = b.phase2 ? rand(0.75, 1.35) : rand(1.05, 1.8);
        }
        break;
      }
    }
  }

  private toRecover() {
    this.b.state = "recover";
    this.b.stateT = 0;
  }

  private chooseAttack(dist: number): BossAttack {
    const r = Math.random();
    if (dist < 235) return r < 0.55 ? "slam" : "sweep";
    if (dist < 360) return r < 0.4 ? "slam" : r < 0.7 ? "spikes" : "lunge";
    return r < 0.55 ? "spikes" : "lunge";
  }

  private spawnSpikes() {
    const count = this.b.phase2 ? 4 : 3;
    const base = this.p.x;
    const offsets = [0, -118, 118, this.p.dir * -210];
    for (let i = 0; i < count; i++) {
      const off = offsets[i] ?? 0;
      this.spikes.push({
        x: clamp(base + off + rand(-16, 16), ARENA_MIN + 10, ARENA_MAX - 10),
        warn: 0.78 + i * 0.13,
        erupt: 0,
        hitDone: false,
      });
    }
    sfx.spike();
  }

  private updateSpikes(dt: number) {
    for (const s of this.spikes) {
      if (s.warn > 0) {
        s.warn -= dt;
        if (s.warn <= 0) {
          s.erupt = 0.42;
          sfx.spike();
          this.burst(s.x, GROUND_Y, 12, "#8f83c4", 200, "circle");
        }
      } else if (s.erupt > 0) {
        s.erupt -= dt;
        if (!s.hitDone && Math.abs(this.p.x - s.x) < 44 && this.p.y > GROUND_Y - 54) {
          s.hitDone = true;
          this.damagePlayer(this.b.phase2 ? 17 : 15, s.x);
        }
      }
    }
    this.spikes = this.spikes.filter((s) => s.warn > 0 || s.erupt > 0);
  }

  private updateProjectiles(dt: number) {
    for (const pr of this.projectiles) {
      pr.x += pr.dir * 640 * dt;
      pr.life -= dt;
      pr.age += dt;
      // foam and droplets shed off the crest and tail as it travels
      this.droplets(pr.x + pr.dir * rand(120, 230), pr.y + rand(-80, 34), 4, 170, pr.dir, 100);
      this.droplets(pr.x - pr.dir * rand(140, 250), pr.y + rand(-34, 68), 3, 120, -pr.dir, 20);
      if (!pr.hitDone) {
        const dx = (this.b.x - pr.x) * pr.dir;
        if (dx > -86 && dx < 30) {
          pr.hitDone = true;
          pr.life = Math.min(pr.life, 0.1);
          const hx = pr.x + pr.dir * 60;
          this.damageBoss(36, hx, pr.y - 14, false);
          // the wave face bursts into foam on the demon
          this.addSplash(hx, pr.y - 6, 340, 0.5);
          this.droplets(hx, pr.y - 10, 34, 420, pr.dir, 160);
          sfx.splashHit(true);
          this.hitstop = Math.max(this.hitstop, 0.085);
          this.shake = Math.max(this.shake, 5.5);
          this.flashAlpha = Math.max(this.flashAlpha, 0.1);
        }
      }
      if (pr.life <= 0 && !pr.hitDone) {
        // spent wave dissolves into falling droplets
        this.droplets(pr.x, pr.y, 22, 240, pr.dir, 40);
      }
    }
    this.projectiles = this.projectiles.filter((pr) => pr.life > 0 && pr.x > -320 && pr.x < VIEW_W + 320);
  }

  private burst(x: number, y: number, n: number, color: string, speed: number, shape: Particle["shape"]) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * rand(0.25, 1);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
        life: 0, maxLife: rand(0.35, 0.85), size: rand(2, 5.2),
        color, gravity: shape === "petal" ? 46 : 520, shape,
      });
    }
    if (this.particles.length > 680) this.particles.splice(0, this.particles.length - 680);
  }

  private updateParticles(dt: number) {
    this.petalTimer -= dt;
    if (this.petalTimer <= 0) {
      this.petalTimer = 0.11;
      this.particles.push({
        x: rand(0, VIEW_W), y: -12, vx: rand(-26, 8), vy: rand(26, 58),
        life: 0, maxLife: rand(5, 9), size: rand(3.4, 6),
        color: "rgba(196,164,255,0.85)", gravity: 0, shape: "petal",
      });
    }
    for (const pt of this.particles) {
      pt.life += dt;
      pt.vy += pt.gravity * dt;
      if (pt.shape === "petal") pt.vx += Math.sin(this.time * 2.4 + pt.y * 0.05) * 22 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.y > GROUND_Y + 8 && pt.shape !== "petal") pt.life = pt.maxLife;
    }
    // in-place compaction: no fresh arrays per frame
    let pw = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i]!;
      if (pt.life < pt.maxLife && pt.y < VIEW_H + 20) this.particles[pw++] = pt;
    }
    this.particles.length = pw;
    let fw = 0;
    for (let i = 0; i < this.floaters.length; i++) {
      const f = this.floaters[i]!;
      f.life -= dt;
      f.y += f.vy * dt;
      f.vy *= Math.pow(0.05, dt);
      if (f.life > 0) this.floaters[fw++] = f;
    }
    this.floaters.length = fw;
  }

  // ---------------- render ----------------
  private render() {
    const { canvas, g } = this;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (cw === 0 || ch === 0) return;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = "#0b0e1a";
    g.fillRect(0, 0, cw, ch);
    const scale = Math.min(cw / VIEW_W, ch / VIEW_H);
    const ox = (cw - VIEW_W * scale) / 2;
    const oy = (ch - VIEW_H * scale) / 2;
    g.translate(ox, oy);
    g.scale(scale, scale);
    g.save();
    g.beginPath();
    g.rect(0, 0, VIEW_W, VIEW_H);
    g.clip();
    if (this.shake > 0.2) {
      g.translate(rand(-this.shake, this.shake), rand(-this.shake, this.shake) * 0.7);
    }
    this.drawScene(g);
    if (this.cutin) {
      drawCutIn(g, this.cutin.kind, Math.min(1, this.cutin.t / this.cutin.dur), this.p.dir, VIEW_W, VIEW_H);
    }
    g.restore();
    if (!this.cutin && !this.cinematic) this.drawHud(g);
  }

  /** Top canopy strip of the backdrop, alpha-masked once, for foreground parallax. */
  private canopy(): HTMLCanvasElement | null {
    if (this.canopyCanvas) return this.canopyCanvas;
    const img = this.bg;
    if (!img.complete || img.naturalWidth === 0) return null;
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 256;
    const cg = c.getContext("2d");
    if (!cg) return null;
    // source: top ~34% of the scene (wisteria canopy), stretched to strip
    cg.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight * 0.34, 0, 0, c.width, c.height);
    const mask = cg.createLinearGradient(0, 0, 0, c.height);
    mask.addColorStop(0, "rgba(0,0,0,1)");
    mask.addColorStop(0.55, "rgba(0,0,0,0.55)");
    mask.addColorStop(1, "rgba(0,0,0,0)");
    cg.globalCompositeOperation = "destination-in";
    cg.fillStyle = mask;
    cg.fillRect(0, 0, c.width, c.height);
    this.canopyCanvas = c;
    return c;
  }

  private radialSprite(kind: "fog" | "mist"): HTMLCanvasElement {
    const cached = kind === "fog" ? this.fogSprite : this.mistSprite;
    if (cached) return cached;
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const cg = c.getContext("2d")!;
    const grad = cg.createRadialGradient(64, 64, 2, 64, 64, 64);
    if (kind === "fog") {
      grad.addColorStop(0, "rgba(178,196,240,0.55)");
      grad.addColorStop(1, "rgba(178,196,240,0)");
    } else {
      grad.addColorStop(0, "rgba(174,230,255,0.5)");
      grad.addColorStop(1, "rgba(84,200,240,0)");
    }
    cg.fillStyle = grad;
    cg.fillRect(0, 0, 128, 128);
    if (kind === "fog") this.fogSprite = c;
    else this.mistSprite = c;
    return c;
  }

  private drawScene(g: CanvasRenderingContext2D) {
    // Layered backdrop (concept v2 wisteria path):
    // far layer = same art enlarged + darkened, slowest parallax;
    // main layer slightly translucent so the far layer breathes through
    // when the layers shift against each other; canopy strip + hanging
    // strands are the fast foreground (drawn after the fighters).
    const img = this.bg;
    const par = (this.p.x - VIEW_W / 2) * -0.028;
    if (img.complete && img.naturalWidth > 0) {
      const scale = Math.max((VIEW_W + 90) / img.naturalWidth, VIEW_H / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      // far layer
      g.drawImage(img, (VIEW_W - w * 1.22) / 2 + par * 0.35, (VIEW_H - h * 1.22) / 2 - 26, w * 1.22, h * 1.22);
      g.fillStyle = "rgba(16,10,44,0.52)";
      g.fillRect(0, 0, VIEW_W, VIEW_H);
      // main layer
      g.save();
      g.globalAlpha = 0.94;
      g.drawImage(img, (VIEW_W - w) / 2 + par, (VIEW_H - h) / 2 - 12, w, h);
      g.restore();
      // overall night grade so fighters pop against the bright canopy
      g.fillStyle = "rgba(10,8,32,0.16)";
      g.fillRect(0, 0, VIEW_W, VIEW_H);
    } else {
      const grad = g.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, "#1b2347");
      grad.addColorStop(1, "#0d1126");
      g.fillStyle = grad;
      g.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    // night grade + ground sheen (gradient cached: static geometry)
    if (!this.gradCache.grade) {
      const grade = g.createLinearGradient(0, VIEW_H * 0.45, 0, VIEW_H);
      grade.addColorStop(0, "rgba(10,12,30,0)");
      grade.addColorStop(1, "rgba(8,10,26,0.55)");
      this.gradCache.grade = grade;
    }
    g.fillStyle = this.gradCache.grade;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    g.fillStyle = "rgba(155,126,217,0.20)";
    g.fillRect(0, GROUND_Y + 4, VIEW_W, 2);
    // violet canopy glow spilling from the wisteria overhead
    const glow = g.createRadialGradient(VIEW_W * 0.5, 40, 8, VIEW_W * 0.5, 40, 420);
    glow.addColorStop(0, "rgba(196,164,255,0.16)");
    glow.addColorStop(1, "rgba(196,164,255,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, VIEW_W, VIEW_H * 0.8);
    // low drifting fog bands over the arena floor
    const fogImg = this.radialSprite("fog");
    for (let i = 0; i < 3; i++) {
      const fy = GROUND_Y - 26 - i * 34;
      const fx = ((this.time * (9 + i * 5) + i * 340) % (VIEW_W + 520)) - 260;
      g.save();
      g.globalAlpha = 0.2 - i * 0.045;
      g.drawImage(fogImg, fx - 300, fy - 48, 600, 96);
      g.restore();
    }
    // breath windup: the night dims, the swordsman stays lit
    if (this.dimAlpha > 0.01) {
      g.fillStyle = `rgba(4,6,20,${this.dimAlpha})`;
      g.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // spike telegraphs + erupted hands
    for (const s of this.spikes) {
      if (s.warn > 0) {
        const pulse = 0.55 + Math.sin(this.time * 18) * 0.3;
        g.fillStyle = `rgba(229,72,77,${0.28 * pulse + 0.14})`;
        g.beginPath();
        g.ellipse(s.x, GROUND_Y + 4, 46, 11, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = `rgba(255,110,110,${pulse})`;
        g.lineWidth = 2;
        g.stroke();
      } else {
        const rise = Math.min(1, (0.42 - s.erupt) / 0.12);
        const frac = rise * Math.min(1, s.erupt / 0.14 + 0.25);
        drawSpikeHand(g, s.x, GROUND_Y, frac);
      }
    }
    // slam telegraph marker
    if (this.b.state === "telegraph" && this.b.attack === "slam") {
      const impactX = this.b.x + this.b.dir * 168;
      const pulse = 0.5 + Math.sin(this.time * 16) * 0.3;
      g.fillStyle = `rgba(229,72,77,${0.16 + pulse * 0.14})`;
      g.beginPath();
      g.ellipse(impactX, GROUND_Y + 4, 88, 13, 0, 0, Math.PI * 2);
      g.fill();
    }

    // slam shockwave rings expanding along the ground
    for (const r of this.rings) {
      if (r.t < 0) continue;
      const k = r.t / r.dur;
      const rad = 18 + (r.maxR - 18) * easeOut(k);
      g.save();
      g.globalAlpha = (1 - k) * 0.75;
      g.strokeStyle = "#d9c8ff";
      g.lineWidth = 5 * (1 - k) + 1.5;
      g.beginPath();
      g.ellipse(r.x, r.y, rad, rad * 0.17, 0, 0, Math.PI * 2);
      g.stroke();
      g.globalAlpha = (1 - k) * 0.35;
      g.strokeStyle = "#8f83c4";
      g.lineWidth = 11 * (1 - k) + 2;
      g.beginPath();
      g.ellipse(r.x, r.y, rad * 0.92, rad * 0.15, 0, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }

    // boss
    drawHandDemon(g, this.bossPose());

    // water wheel behind/around the flipping swordsman (drawn under him so
    // his silhouette stays readable inside the hollow ring)
    if (this.p.skillT >= 0 && this.p.skillKind === 2) {
      const age = SKILL2_DUR - this.p.skillT;
      const grow = easeOut(clamp(age / 0.16, 0, 1));
      const fade = clamp(this.p.skillT / 0.14, 0, 1);
      const diameter = 356 * (0.55 + 0.45 * grow) * (1 + Math.sin(this.time * 18) * 0.012);
      drawWaterWheel(g, this.p.x, this.p.y - 92, diameter, this.p.wheelRot, 0.96 * fade);
    }
    // breath aura gathering around the blade during the 壹之型 windup
    if (this.p.skillT >= 0 && this.p.skillKind === 1 && !this.p.skillLaunched) {
      const k = clamp((SKILL1_DUR - this.p.skillT) / SKILL1_LAUNCH, 0, 1);
      const ax = this.p.x + this.p.dir * 36;
      const ay = this.p.y - 100;
      const aura = g.createRadialGradient(ax, ay, 4, ax, ay, 96 + k * 40);
      aura.addColorStop(0, `rgba(174,230,255,${0.4 * k})`);
      aura.addColorStop(0.55, `rgba(56,182,232,${0.2 * k})`);
      aura.addColorStop(1, "rgba(56,182,232,0)");
      g.save();
      g.globalCompositeOperation = "lighter";
      g.fillStyle = aura;
      g.beginPath();
      g.arc(ax, ay, 96 + k * 40, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    // player
    drawTanjiro(g, this.playerPose());
    // front lip of the wheel sweeping past him (thin, mostly transparent)
    if (this.p.skillT >= 0 && this.p.skillKind === 2) {
      const fade = clamp(this.p.skillT / 0.14, 0, 1);
      drawWaterWheel(g, this.p.x, this.p.y - 92, 356, this.p.wheelRot + 0.5, 0.16 * fade);
    }

    // 壹之型 travelling wave face
    for (const pr of this.projectiles) {
      const grow = easeOut(clamp(pr.age / 0.14, 0, 1));
      const fade = clamp(pr.life / 0.22, 0, 1);
      g.save();
      g.translate(pr.x, pr.y);
      g.scale(pr.dir, 1);
      drawTravellingWave(g, 0, 0, 575 * (0.6 + 0.4 * grow), fade, this.time);
      g.restore();
    }
    // foam splashes (impacts / landings): expand and dissolve
    for (const s of this.splashes) {
      const k = s.t / s.dur;
      const size = s.size * (0.45 + 0.75 * easeOut(k));
      drawSplash(g, s.x, s.y, size, (1 - k) * 0.95, s.rot + k * 0.35, s.squashY);
    }

    // particles
    for (const pt of this.particles) {
      const alpha = 1 - pt.life / pt.maxLife;
      g.globalAlpha = alpha;
      g.fillStyle = pt.color;
      if (pt.shape === "petal") {
        g.save();
        g.translate(pt.x, pt.y);
        g.rotate(pt.life * 2.6 + pt.x);
        g.beginPath();
        g.ellipse(0, 0, pt.size, pt.size * 0.55, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      } else if (pt.shape === "spark") {
        g.strokeStyle = pt.color;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(pt.x, pt.y);
        g.lineTo(pt.x - pt.vx * 0.03, pt.y - pt.vy * 0.03);
        g.stroke();
      } else if (pt.shape === "drop") {
        // teardrop stretched along its velocity, foam-white highlight
        const ang = Math.atan2(pt.vy, pt.vx);
        const stretch = 1 + Math.min(1.15, Math.hypot(pt.vx, pt.vy) / 420);
        g.save();
        g.translate(pt.x, pt.y);
        g.rotate(ang);
        g.beginPath();
        g.ellipse(0, 0, pt.size * stretch, pt.size * 0.72, 0, 0, Math.PI * 2);
        g.fill();
        g.globalAlpha = alpha * 0.9;
        g.fillStyle = "#ffffff";
        g.beginPath();
        g.ellipse(pt.size * stretch * 0.34, -pt.size * 0.24, pt.size * 0.34, pt.size * 0.2, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      } else if (pt.shape === "mist") {
        const r = pt.size * 3.2;
        g.drawImage(this.radialSprite("mist"), pt.x - r, pt.y - r, r * 2, r * 2);
      } else {
        g.beginPath();
        g.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.globalAlpha = 1;

    // foreground: canopy strip (fast parallax) + hanging strands at the
    // edges only — neither covers the fighters or the HUD (HUD draws later)
    const canopy = this.canopy();
    if (canopy) {
      g.save();
      g.globalAlpha = 0.55;
      g.drawImage(canopy, -70 + par * 2.4, -14, VIEW_W + 140, 190);
      g.restore();
    }
    drawWisteriaForeground(g, VIEW_W, this.time, par * 3.2);

    // floating damage text
    g.textAlign = "center";
    for (const f of this.floaters) {
      g.globalAlpha = clamp(f.life / 0.5, 0, 1);
      g.font = `800 ${f.size}px system-ui, sans-serif`;
      g.strokeStyle = "rgba(5,8,18,0.85)";
      g.lineWidth = 4;
      g.strokeText(f.text, f.x, f.y);
      g.fillStyle = f.color;
      g.fillText(f.text, f.x, f.y);
    }
    g.globalAlpha = 1;

    // hurt vignette
    if (this.hurtVignette > 0.02) {
      const vg = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.34, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
      vg.addColorStop(0, "rgba(200,30,40,0)");
      vg.addColorStop(1, `rgba(200,30,40,${this.hurtVignette * 0.42})`);
      g.fillStyle = vg;
      g.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // release / impact flash
    if (this.flashAlpha > 0.01) {
      g.fillStyle = `rgba(205,242,255,${this.flashAlpha})`;
      g.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // boss below 25%: pulsing tension vignette
    if (this.b.state !== "dead" && this.b.hp > 0 && this.b.hp < this.b.maxHp * 0.25) {
      const pulse = 0.1 + 0.055 * (0.5 + 0.5 * Math.sin(this.time * 4.2));
      const tv = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.36, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.92);
      tv.addColorStop(0, "rgba(90,10,40,0)");
      tv.addColorStop(1, `rgba(90,10,40,${pulse})`);
      g.fillStyle = tv;
      g.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // cinematic vignette + cool color grade (gradient cached)
    if (!this.gradCache.vignette) {
      const vig = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.98);
      vig.addColorStop(0, "rgba(4,6,18,0)");
      vig.addColorStop(1, "rgba(4,6,18,0.42)");
      this.gradCache.vignette = vig;
    }
    g.fillStyle = this.gradCache.vignette;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    g.fillStyle = "rgba(64,92,190,0.05)";
    g.fillRect(0, 0, VIEW_W, VIEW_H);

    // banner
    if (this.bannerT > 0 && this.bannerKind === "skill") {
      // anime-subtitle calligraphy: ink-reveal, gradient fill, vertical side note
      const age = this.bannerDur - this.bannerT;
      const alpha = clamp(Math.min(age / 0.12, this.bannerT / 0.32), 0, 1);
      const reveal = clamp(age / 0.34, 0, 1);
      g.save();
      g.globalAlpha = alpha;
      g.textAlign = "center";
      g.font = "900 43px 'Noto Serif SC','Songti SC','STSong',serif";
      const tw = g.measureText(this.banner).width;
      const scaleIn = 1.06 - 0.06 * easeOut(clamp(age / 0.3, 0, 1));
      g.translate(VIEW_W / 2, 138);
      g.scale(scaleIn, scaleIn);
      g.beginPath();
      g.rect(-tw / 2 - 14, -52, (tw + 28) * reveal, 72);
      g.clip();
      g.shadowColor = "rgba(56,182,232,0.85)";
      g.shadowBlur = 18;
      g.lineWidth = 7;
      g.strokeStyle = "rgba(6,18,38,0.92)";
      g.strokeText(this.banner, 0, 0);
      const grad = g.createLinearGradient(0, -40, 0, 8);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.55, "#cdeffb");
      grad.addColorStop(1, "#54c8f0");
      g.fillStyle = grad;
      g.fillText(this.banner, 0, 0);
      g.shadowBlur = 0;
      // brush underline sweeping with the reveal
      g.fillStyle = "rgba(84,200,240,0.9)";
      g.fillRect(-tw / 2, 14, tw * reveal, 3);
      g.restore();
      // vertical 「水の呼吸」 at the right edge, subtitle-style
      g.save();
      g.globalAlpha = alpha * 0.85;
      g.font = "700 25px 'Noto Serif SC','Songti SC',serif";
      g.textAlign = "center";
      g.fillStyle = "#aee6ff";
      g.shadowColor = "rgba(0,0,0,0.8)";
      g.shadowBlur = 6;
      "水の呼吸".split("").forEach((ch, i) => {
        g.fillText(ch, VIEW_W - 42, 118 + i * 32);
      });
      g.restore();
    } else if (this.bannerT > 0) {
      const alpha = clamp(this.bannerT / 0.4, 0, 1);
      g.globalAlpha = alpha;
      g.fillStyle = "rgba(8,10,24,0.55)";
      g.fillRect(0, 118, VIEW_W, 58);
      g.fillStyle = "#e8ecf5";
      g.font = "700 31px 'Noto Serif SC','Songti SC',serif";
      g.textAlign = "center";
      g.fillText(this.banner, VIEW_W / 2, 157);
      g.fillStyle = "rgba(155,126,217,0.9)";
      g.fillRect(VIEW_W / 2 - 150, 168, 300, 2);
      g.globalAlpha = 1;
    }
  }

  private playerPose(): TanjiroPose {
    const p = this.p;
    // 4-frame breathing idle (2.8s cycle); frames carry the motion, so
    // code bob/squash stays near-neutral to avoid double movement.
    let frame: TanjiroFrame = IDLE_FRAMES[Math.floor(this.time / 0.7) % 4]!;
    let lean = Math.sin(this.time * 2.2) * 0.006;
    let bob = 0;
    let squashY = 1;
    let lungeX = 0;
    let trail: TanjiroPose["trail"] = null;
    let spin: number | null = null;

    if (p.dead) {
      frame = "lose";
      lean = 0;
      bob = 0;
    } else if (this.endResult === "victory" && this.endTimer >= 0 && p.grounded) {
      frame = "win";
      lean = 0;
      bob = 0;
    } else if (p.dodgeT >= 0) {
      const age = 0.22 - p.dodgeT;
      frame = age < 0.07 ? "dodge1" : age < 0.15 ? "dodge2" : "dodge3";
      lean = 0.05;
      bob = 1;
      squashY = 0.98;
    } else if (p.skillT >= 0 && p.skillKind === 2) {
      frame = "jump2";
      spin = (SKILL2_DUR - p.skillT) * 17.5;
    } else if (p.skillT >= 0 && p.skillKind === 1) {
      const age = SKILL1_DUR - p.skillT;
      if (age < SKILL1_LAUNCH) {
        // breath windup: crouched, blade drawn back, body coiled
        const k = easeOut(age / SKILL1_LAUNCH);
        frame = "idle1";
        lean = -0.17 * k;
        bob = 7 * k;
        squashY = 1 - 0.13 * k;
        lungeX = -9 * k;
      } else {
        // horizontal slash burst, then settle into the follow-through
        const k = clamp((age - SKILL1_LAUNCH) / (SKILL1_DUR - SKILL1_LAUNCH), 0, 1);
        const burst = Math.sin(Math.min(1, k * 1.6) * Math.PI);
        frame = "atk12";
        lean = -0.17 + easeOut(Math.min(1, k * 2.2)) * 0.34;
        bob = 7 * (1 - Math.min(1, k * 2.4));
        squashY = 0.87 + 0.13 * Math.min(1, k * 2.4);
        lungeX = burst * 30;
        trail = {
          rot: -0.42 + easeOut(Math.min(1, k * 1.8)) * 0.55,
          alpha: Math.sin(Math.min(1, k * 1.25) * Math.PI) * 0.95,
          w: 385, x: 88, y: -102,
        };
      }
    } else if (p.attackT >= 0) {
      const durations = [0.3, 0.3, 0.42];
      const dur = durations[p.attackIdx] ?? 0.3;
      const k = clamp(p.attackT / dur, 0, 1);
      const swing = Math.sin(k * Math.PI);
      bob = p.grounded ? 0 : -2;
      // three-hit combo frames carry their own baked water arc, so no
      // extra code trail: atk1 horizontal, atk2 return, atk3 overhead chop
      const seq = ATK_FRAMES[p.attackIdx] ?? ATK_FRAMES[0]!;
      frame = k < 0.3 ? seq[0]! : k < 0.68 ? seq[1]! : seq[2]!;
      lean = -0.08 + k * 0.16;
      lungeX = swing * (p.attackIdx === 2 ? 20 : 14);
    } else if (!p.grounded) {
      frame = p.vy < -330 ? "jump1" : p.vy > 140 ? "jump3" : "jump2";
      lean = p.vy < 0 ? -0.04 : 0.09;
      bob = 0;
      squashY = p.vy < 0 ? 1.02 : 0.99;
    } else if (Math.abs(p.vx) > 40) {
      // 6-frame run cycle; runPhase advances 13/s while moving, so the
      // cycle turns at ~2.2 strides/s matching the 305px/s ground speed.
      frame = RUN_FRAMES[Math.floor(p.runPhase) % 6]!;
      const phase = p.runPhase * 1.55;
      lean = 0.02 + Math.sin(phase) * 0.012;
      bob = -Math.abs(Math.sin(phase)) * 2;
      squashY = 1;
    }
    if (p.hurtT > 0 && !p.dead) {
      frame = p.hurtT > 0.16 ? "hurt1" : "hurt2";
      lean = -0.16;
      bob = 2;
      trail = null;
      spin = null;
    }
    const blink = p.iframes > 0.25 && p.dodgeT < 0 && !p.dead && Math.floor(this.time * 16) % 2 === 0;
    return {
      x: p.x, y: p.y, dir: p.dir, time: this.time,
      frame, bob, lean, squashY, lungeX, trail,
      flash: p.flash, alpha: blink ? 0.45 : 1, spin,
    };
  }

  private bossPose(): BossPose {
    const b = this.b;
    let mode: BossPose["mode"] = "idle";
    let t = 0;
    let crouch = 0;
    // frame set carries the motion; mode still drives mild code deformation
    let frame: BossFrame = BOSS_IDLE_FRAMES[Math.floor(this.time / 0.45) % 4]!;
    if (b.state === "dead") {
      mode = "dead";
      t = clamp(b.stateT / 1.4, 0, 1);
      frame = BOSS_DEAD_FRAMES[Math.min(3, Math.floor(t * 4))]!;
    } else if (b.state === "roar") {
      mode = "roar";
      t = clamp(b.stateT / 1.15, 0, 1);
      frame = Math.floor(this.time / 0.28) % 2 === 0 ? "roar1" : "roar2";
    } else if (b.state === "telegraph") {
      if (b.attack === "slam") {
        mode = "raise";
        t = clamp(b.stateT / 0.58, 0, 1);
        frame = "slam1";
      } else if (b.attack === "sweep") {
        mode = "raise";
        t = clamp(b.stateT / 0.5, 0, 1);
        frame = "sweep1";
      } else if (b.attack === "lunge") {
        crouch = clamp(b.stateT / 0.52, 0, 1);
        frame = "grab1";
      } else {
        mode = "roar";
        t = clamp(b.stateT / 0.3, 0, 1);
        frame = "roar2";
      }
    } else if (b.state === "attack") {
      if (b.attack === "slam") {
        mode = "slam";
        t = clamp(b.stateT / 0.42, 0, 1);
        // slam1 (arms raised) descends until the 0.20s impact, then slam2
        frame = t < 0.476 ? "slam1" : "slam2";
      } else if (b.attack === "sweep") {
        mode = "sweep";
        t = clamp(b.stateT / 0.44, 0, 1);
        // sweep1 (arm cocked back) until the 0.16s hit check, then sweep2
        frame = t < 0.364 ? "sweep1" : "sweep2";
      } else if (b.attack === "lunge") {
        mode = "lunge";
        t = clamp(b.stateT / 0.55, 0, 1);
        crouch = 0.35;
        frame = t < 0.5 ? "grab2" : "grab3";
      } else {
        // spikes erupt during recover; keep the roar pose through the cast
        mode = "roar";
        t = clamp(b.stateT / 0.25, 0, 1);
        frame = "roar1";
      }
    } else if (b.state === "recover") {
      crouch = 0.3 * (1 - clamp(b.stateT / 0.85, 0, 1));
      frame = b.attack === "slam" ? "slam3" : b.attack === "sweep" ? "sweep3"
        : b.attack === "lunge" ? "grab3" : frame;
    } else if (b.state === "move") {
      const dist = Math.abs(this.p.x - b.x);
      if (dist > 241 || dist < 128) {
        frame = BOSS_MOVE_FRAMES[Math.floor(this.time / 0.32) % 4]!;
      }
    }
    // hit reaction overlays calm states only, never interrupts attacks
    if (b.flash > 0.55 && (b.state === "move" || b.state === "recover")) {
      frame = b.flash > 0.8 ? "hurt1" : "hurt2";
    }
    return {
      x: b.x, y: GROUND_Y, dir: b.dir, time: this.time,
      mode, frame, t, crouch, flash: b.flash, phase2: b.phase2, alpha: b.alpha,
      recoilX: b.recoil, flashWhite: b.flashWhiteT > 0,
    };
  }

  private drawHud(g: CanvasRenderingContext2D) {
    const p = this.p;
    const b = this.b;
    // player HP (top-left)
    g.textAlign = "left";
    g.font = "700 17px 'Noto Serif SC','Songti SC',serif";
    g.fillStyle = "#e8ecf5";
    g.shadowColor = "rgba(0,0,0,0.8)";
    g.shadowBlur = 5;
    g.fillText("灶门炭治郎", 22, 32);
    g.shadowBlur = 0;
    this.bar(g, 22, 40, 300, 15, p.hp / p.maxHp, p.hp > 38 ? "#3ecf7a" : "#e5484d");
    g.font = "600 13px system-ui, sans-serif";
    g.fillStyle = "rgba(232,236,245,0.9)";
    g.fillText(`${Math.max(0, Math.ceil(p.hp))} / ${p.maxHp}`, 330, 53);

    // skill cooldown chips under HP
    this.skillChip(g, 22, 64, "壹", "水面斩击", p.cd1, 6);
    this.skillChip(g, 128, 64, "贰", "水车", p.cd2, 10);
    this.skillChip(g, 234, 64, "闪", "闪避", p.dodgeCd, 0.85);

    // hit combo (right side; pops on each hit, timer bar drains in 2.5s)
    if (this.combo >= 2) {
      const pop = 1 + this.comboPop * 0.22;
      const cx = VIEW_W - 34;
      const cy = 118;
      g.save();
      g.translate(cx, cy);
      g.scale(pop, pop);
      g.textAlign = "right";
      g.font = "900 34px 'Noto Serif SC','Songti SC',serif";
      g.shadowColor = "rgba(0,0,0,0.85)";
      g.shadowBlur = 7;
      g.fillStyle = this.combo >= 15 ? "#ffd94d" : this.combo >= 8 ? "#ffb35c" : "#eaf6ff";
      g.fillText(`${this.combo} 连击`, 0, 0);
      g.shadowBlur = 0;
      // remaining combo window
      const frac = clamp(this.comboTimer / 2.5, 0, 1);
      g.fillStyle = "rgba(232,236,245,0.25)";
      g.fillRect(-104, 10, 104, 4);
      g.fillStyle = this.combo >= 8 ? "#ffd94d" : "#54c8f0";
      g.fillRect(-104, 10, 104 * frac, 4);
      g.restore();
    }

    // timer (top-center)
    const secs = Math.floor(this.battleMs / 1000);
    const timeText = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
    g.textAlign = "center";
    g.font = "700 21px system-ui, sans-serif";
    g.fillStyle = "rgba(232,236,245,0.95)";
    g.shadowColor = "rgba(0,0,0,0.8)";
    g.shadowBlur = 5;
    g.fillText(timeText, VIEW_W / 2, 34);
    g.shadowBlur = 0;

    // boss HP (bottom-center)
    const bw = 560;
    const bx = (VIEW_W - bw) / 2;
    const by = VIEW_H - 40;
    g.font = "700 17px 'Noto Serif SC','Songti SC',serif";
    g.fillStyle = "#f3e9ff";
    g.shadowColor = "rgba(0,0,0,0.85)";
    g.shadowBlur = 5;
    g.fillText(b.phase2 ? "手鬼 · 狂怒" : "手鬼", VIEW_W / 2, by - 8);
    g.shadowBlur = 0;
    const bossLow = b.hp > 0 && b.hp < b.maxHp * 0.25;
    const bossBarColor = bossLow
      ? (Math.sin(this.time * 7) > 0 ? "#ff5a5a" : "#a31621")
      : b.phase2 ? "#e5484d" : "#9b7ed9";
    this.bar(g, bx, by, bw, 14, b.hp / b.maxHp, bossBarColor);
    // phase marker at 50%
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.fillRect(bx + bw / 2 - 1, by - 3, 2, 20);
  }

  private bar(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, frac: number, color: string) {
    g.fillStyle = "rgba(6,8,18,0.72)";
    g.beginPath();
    g.roundRect(x - 2, y - 2, w + 4, h + 4, 5);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.16)";
    g.beginPath();
    g.roundRect(x, y, w, h, 3);
    g.fill();
    const fw = clamp(frac, 0, 1) * w;
    if (fw > 0) {
      const grad = g.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, color);
      grad.addColorStop(1, "rgba(0,0,0,0.35)");
      g.fillStyle = color;
      g.beginPath();
      g.roundRect(x, y, fw, h, 3);
      g.fill();
      g.fillStyle = grad;
      g.beginPath();
      g.roundRect(x, y, fw, h, 3);
      g.fill();
    }
    g.strokeStyle = "rgba(232,236,245,0.4)";
    g.lineWidth = 1;
    g.beginPath();
    g.roundRect(x - 2, y - 2, w + 4, h + 4, 5);
    g.stroke();
  }

  private skillChip(g: CanvasRenderingContext2D, x: number, y: number, glyph: string, label: string, cd: number, cdMax: number) {
    const w = 98;
    const h = 34;
    const ready = cd <= 0;
    g.fillStyle = ready ? "rgba(20,60,90,0.78)" : "rgba(10,12,26,0.72)";
    g.beginPath();
    g.roundRect(x, y, w, h, 8);
    g.fill();
    if (!ready) {
      g.fillStyle = "rgba(120,130,170,0.35)";
      g.beginPath();
      g.roundRect(x, y, w * clamp(cd / cdMax, 0, 1), h, 8);
      g.fill();
    }
    g.strokeStyle = ready ? "rgba(84,200,240,0.9)" : "rgba(160,170,205,0.4)";
    g.lineWidth = 1.4;
    g.beginPath();
    g.roundRect(x, y, w, h, 8);
    g.stroke();
    g.textAlign = "left";
    g.font = "800 19px 'Noto Serif SC','Songti SC',serif";
    g.fillStyle = ready ? "#aee6ff" : "rgba(200,208,230,0.65)";
    g.fillText(glyph, x + 9, y + 24);
    g.font = "600 13px system-ui, sans-serif";
    g.fillStyle = ready ? "#e8ecf5" : "rgba(200,208,230,0.7)";
    g.fillText(ready ? label : `${label} ${cd.toFixed(1)}`, x + 34, y + 22);
  }
}
