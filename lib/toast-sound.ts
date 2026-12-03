"use client";

let sharedCtx: AudioContext | null = null;
let lastChimeAt = 0;

/** Collapse the toast wrapper + bridge firing the same alert twice. */
const CHIME_DEDUP_MS = 280;
/** Push echo arriving just after the in-app alert should not ring again. */
const ORDER_ECHO_MS = 2200;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!ctor) return null;
  if (!sharedCtx || sharedCtx.state === "closed") {
    sharedCtx = new ctor();
  }
  return sharedCtx;
}

/**
 * Run during a pointer/key gesture so WebAudio is allowed to start (autoplay policy).
 * Order alerts are operational, so reduced-motion does not mute them.
 */
let keepAlive: { ctx: AudioContext; osc: OscillatorNode } | null = null;
let lastAudibleAt = 0;

/**
 * A near-silent tone keeps the audio device awake so an order siren can still
 * play for a while after the staff member switches to another app.
 */
function keepAlertAudioAlive(ctx: AudioContext): void {
  if (keepAlive && keepAlive.ctx === ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 28;
    gain.gain.value = 0.00004;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    keepAlive = { ctx, osc };
  } catch {
    /* ignore */
  }
}

export function unlockToastAudio(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    /* ignore */
  }
  keepAlertAudioAlive(ctx);
  try {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = 440;
    gain.gain.setValueAtTime(0.00001, t0);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.001);
  } catch {
    /* ignore: primes graph on Safari */
  }
}

/** Near full scale. Triangle stays clean; a short attack keeps it from clicking. */
function pulse(ctx: AudioContext, start: number, freq: number, dur: number, peak: number): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.03);
}

/**
 * Compress, add a presence bump, then makeup gain so the alert sits near full scale
 * instead of a quiet peak-and-fade.
 */
let alertBus: { ctx: AudioContext; input: GainNode } | null = null;

function getAlertBus(ctx: AudioContext): GainNode {
  if (alertBus && alertBus.ctx === ctx) return alertBus.input;
  const input = ctx.createGain();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.knee.value = 3;
  comp.ratio.value = 12;
  comp.attack.value = 0.002;
  comp.release.value = 0.05;
  const presence = ctx.createBiquadFilter();
  presence.type = "peaking";
  presence.frequency.value = 2500;
  presence.Q.value = 0.7;
  presence.gain.value = 5;
  const makeup = ctx.createGain();
  makeup.gain.value = 2.4;
  input.connect(comp);
  comp.connect(presence);
  presence.connect(makeup);
  makeup.connect(ctx.destination);
  alertBus = { ctx, input };
  return input;
}

/** Square blip that stays loud for the whole note — the cheap-speaker POS timbre. */
function posBlip(ctx: AudioContext, dest: AudioNode, start: number, freq: number, dur: number): void {
  const fundamental = ctx.createOscillator();
  const bite = ctx.createOscillator();
  const fundamentalGain = ctx.createGain();
  const biteGain = ctx.createGain();
  const envelope = ctx.createGain();

  fundamental.type = "square";
  bite.type = "square";
  fundamental.frequency.setValueAtTime(freq, start);
  bite.frequency.setValueAtTime(freq * 2, start);
  fundamentalGain.gain.value = 0.74;
  biteGain.gain.value = 0.26;

  const attackEnd = start + 0.006;
  const holdEnd = start + Math.max(dur * 0.72, 0.02);
  const releaseEnd = start + Math.max(dur, 0.05);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(1, attackEnd);
  envelope.gain.setValueAtTime(1, Math.max(holdEnd, attackEnd + 0.008));
  envelope.gain.exponentialRampToValueAtTime(0.0001, Math.max(releaseEnd, holdEnd + 0.016));

  fundamental.connect(fundamentalGain);
  bite.connect(biteGain);
  fundamentalGain.connect(envelope);
  biteGain.connect(envelope);
  envelope.connect(dest);

  const stopAt = releaseEnd + 0.03;
  fundamental.start(start);
  bite.start(start);
  fundamental.stop(stopAt);
  bite.stop(stopAt);
}

/** One loud two-note chime — used for ordinary toasts so they are actually audible. */
function scheduleBeep(ctx: AudioContext, toastType: string): void {
  const t0 = ctx.currentTime + 0.01;
  if (toastType === "error") {
    pulse(ctx, t0, 392, 0.2, 0.82);
    pulse(ctx, t0 + 0.16, 294, 0.28, 0.88);
    return;
  }
  pulse(ctx, t0, 784, 0.16, 0.82);
  pulse(ctx, t0 + 0.14, 1046, 0.24, 0.9);
}

/**
 * Zomato-POS style new-order alert: a bright square-wave major arpeggio
 * (C6–E6–G6–C7) fired three times so it carries across a noisy counter.
 */
function scheduleOrderAlert(ctx: AudioContext): void {
  const dest = getAlertBus(ctx);
  const t0 = ctx.currentTime + 0.02;
  const phrase: Array<[number, number]> = [
    [1046.5, 0.09],
    [1318.5, 0.09],
    [1568.0, 0.09],
    [2093.0, 0.16],
  ];
  const phraseGap = 0.14;
  const phraseLen = phrase.reduce((sum, [, dur]) => sum + dur, 0) + phraseGap;
  for (let burst = 0; burst < 3; burst++) {
    let t = t0 + burst * phraseLen;
    for (const [freq, dur] of phrase) {
      posBlip(ctx, dest, t, freq, dur);
      t += dur;
    }
  }
}

function runWhenAudible(ctx: AudioContext, play: () => void): void {
  const run = () => {
    try {
      if (ctx.state === "running") lastAudibleAt = Date.now();
      play();
    } catch {
      /* ignore */
    }
  };
  if (ctx.state === "running") {
    run();
    return;
  }
  try {
    void ctx.resume().then(run).catch(run);
  } catch {
    run();
  }
}

/** True when an alert just played, so a late push echo can stay quiet. */
export function orderAlertPlayedRecently(windowMs = ORDER_ECHO_MS): boolean {
  return Date.now() - lastChimeAt < windowMs;
}

/** Plays a short chime. Call from user input handlers when possible; otherwise relies on prior unlock. */
export function playToastSound(toastType?: string): void {
  if (typeof window === "undefined") return;

  const now = Date.now();
  if (now - lastChimeAt < CHIME_DEDUP_MS) return;
  lastChimeAt = now;

  const ctx = getCtx();
  if (!ctx) return;
  const type = toastType ?? "normal";
  runWhenAudible(ctx, () => scheduleBeep(ctx, type));
}

/** Loud Zomato-style POS burst for order and team alerts managers must not miss. */
export function playOrderAlert(opts?: { force?: boolean }): void {
  if (typeof window === "undefined") return;

  const now = Date.now();
  if (opts?.force) {
    if (now - lastAudibleAt < 700) return;
  } else if (now - lastChimeAt < CHIME_DEDUP_MS) {
    return;
  }
  lastChimeAt = now;

  const ctx = getCtx();
  if (!ctx) return;
  runWhenAudible(ctx, () => scheduleOrderAlert(ctx));
}
