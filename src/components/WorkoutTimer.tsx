import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "./ui/button";
import type { BlockTimer, SessionBlock } from "@/types/plan";
import { color } from "@/lib/tokens";

type Kind = "start" | "ready" | "work" | "reps" | "rest" | "done";
interface Phase {
  kind: Kind;
  label: string;
  seconds?: number;
  reps?: string;
  round: number;
  rounds: number;
  step: number;
  steps: number;
  next?: string;
}

const READY_SECONDS = 5;

/** Déroulé complet d'un bloc : exercices chronométrés (auto) ou en reps (bouton « Fait »), repos entre les tours. */
function buildPhases(t: BlockTimer): Phase[] {
  const base = { rounds: t.rounds, steps: t.steps.length };
  const out: Phase[] = [{ kind: "start", label: "Prêt ?", round: 1, step: 1, ...base }];
  out.push({ kind: "ready", label: t.steps[0].label, seconds: READY_SECONDS, round: 1, step: 1, ...base });
  for (let r = 1; r <= t.rounds; r++) {
    t.steps.forEach((s, i) => {
      out.push(
        s.work
          ? { kind: "work", label: s.label, seconds: s.work, round: r, step: i + 1, ...base }
          : { kind: "reps", label: s.label, reps: s.reps ?? "", round: r, step: i + 1, ...base },
      );
    });
    if (r < t.rounds && t.restBetweenRounds)
      out.push({ kind: "rest", label: "Repos", seconds: t.restBetweenRounds, round: r + 1, step: 1, ...base });
  }
  out.push({ kind: "done", label: "Bloc terminé", round: t.rounds, step: t.steps.length, ...base });
  out.forEach((p, i) => {
    if (p.kind === "done") return;
    const n = out.slice(i + 1).find((q) => q.kind === "work" || q.kind === "reps");
    if (n) p.next = n.label;
  });
  return out;
}

const timed = (p: Phase) => p.seconds != null;
const fmt = (s: number) => {
  const c = Math.ceil(s);
  return c >= 60 ? `${Math.floor(c / 60)}:${String(c % 60).padStart(2, "0")}` : String(c);
};

export function WorkoutTimer({ block, onClose }: { block: SessionBlock; onClose: () => void }) {
  const phases = useMemo(() => buildPhases(block.timer!), [block.timer]);
  const [i, setI] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [paused, setPaused] = useState(false);
  const phase = phases[i];

  const endAt = useRef(0);
  const remRef = useRef(0);
  const lastTick = useRef(-1);
  const audio = useRef<AudioContext | null>(null);
  const wake = useRef<{ release: () => Promise<void> } | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  const tone = useCallback((freq: number, dur = 0.12) => {
    const ctx = audio.current;
    if (!ctx) return;
    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = freq;
      g.gain.value = 0.07;
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + dur);
    } catch {
      /* son indisponible : le chrono marche sans */
    }
  }, []);

  const cue = useCallback(
    (kind: Kind) => {
      try {
        navigator.vibrate?.(kind === "done" ? [80, 60, 80] : 60);
      } catch {
        /* pas de vibration */
      }
      if (kind === "work" || kind === "reps") tone(880);
      else if (kind === "rest") tone(523, 0.18);
      else if (kind === "done") {
        tone(660);
        window.setTimeout(() => tone(880), 160);
        window.setTimeout(() => tone(1175, 0.2), 320);
      }
    },
    [tone],
  );

  // entrée dans une phase : on arme le décompte
  useEffect(() => {
    const p = phases[i];
    if (p.seconds != null) {
      remRef.current = p.seconds;
      setRemaining(p.seconds);
      endAt.current = Date.now() + p.seconds * 1000;
      lastTick.current = -1;
    }
    if (i > 0) cue(p.kind);
  }, [i, phases, cue]);

  // décompte (basé sur l'heure réelle : pas de dérive si l'écran se met en veille un instant)
  useEffect(() => {
    if (!timed(phase) || paused) return;
    const id = window.setInterval(() => {
      const left = (endAt.current - Date.now()) / 1000;
      remRef.current = Math.max(0, left);
      setRemaining(remRef.current);
      const c = Math.ceil(left);
      if (c >= 1 && c <= 3 && c !== lastTick.current) {
        lastTick.current = c;
        tone(660, 0.06);
      }
      if (left <= 0) {
        window.clearInterval(id);
        setI((x) => Math.min(x + 1, phases.length - 1));
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [i, paused, phase, phases.length, tone]);

  // Échap ferme le chrono (et pas « retour à aujourd'hui »)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  // écran allumé pendant le chrono
  useEffect(
    () => () => {
      void wake.current?.release().catch(() => {});
      void audio.current?.close().catch(() => {});
    },
    [],
  );
  useEffect(() => closeBtn.current?.focus(), []);

  const start = () => {
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC && !audio.current) audio.current = new AC();
      void audio.current?.resume();
    } catch {
      /* pas de son */
    }
    try {
      const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
      void nav.wakeLock?.request("screen").then((l) => (wake.current = l)).catch(() => {});
    } catch {
      /* écran non maintenu */
    }
    setI(1);
  };

  const go = (to: number) => {
    setPaused(false);
    setI(Math.max(1, Math.min(to, phases.length - 1)));
  };
  const togglePause = () => {
    if (paused) endAt.current = Date.now() + remRef.current * 1000;
    setPaused((p) => !p);
  };

  const ringColor = phase.kind === "rest" ? color.strain : phase.kind === "ready" ? color.muted : color.text;
  const R = 112;
  const C = 2 * Math.PI * R;
  const frac = timed(phase) && phase.seconds ? Math.min(1, Math.max(0, remaining / phase.seconds)) : 0;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Chrono : ${block.label}`}
      className="fixed inset-0 z-[60] flex flex-col bg-bg/95 px-5 backdrop-blur-xl"
      style={{ paddingTop: "max(16px, env(safe-area-inset-top))", paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}
    >
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="label truncate">{block.label}</p>
          {phase.kind !== "start" && phase.kind !== "done" ? (
            <p className="mono text-[11px] text-muted">
              tour {phase.round}/{phase.rounds}
              {phase.kind === "rest" ? "" : ` · exercice ${phase.step}/${phase.steps}`}
            </p>
          ) : null}
        </div>
        <Button ref={closeBtn} variant="ghost" onClick={onClose}>
          Fermer
        </Button>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-6 text-center" aria-live="polite">
        {phase.kind === "start" ? (
          <>
            <h2 className="display-num text-[34px] leading-tight">{block.label}</h2>
            <p className="mono text-[12px] text-muted">
              {phases[0].rounds} tour{phases[0].rounds > 1 ? "s" : ""} · {phases[0].steps} exercice{phases[0].steps > 1 ? "s" : ""}
            </p>
            <Button className="h-14 px-10 text-[16px]" onClick={start}>
              Démarrer
            </Button>
            <p className="max-w-[300px] text-[12px] leading-5 text-muted">
              Le chrono garde l'écran allumé et fait un bip à chaque changement. Pense à monter le son.
            </p>
          </>
        ) : phase.kind === "done" ? (
          <>
            <h2 className="display-num text-[38px]" style={{ color: color.recHigh }}>
              Bloc terminé
            </h2>
            <p className="text-[14px] text-muted">Bien joué. Coche la séance dans l'app quand tout est fait.</p>
            <Button className="h-14 px-10 text-[16px]" onClick={onClose}>
              Fermer
            </Button>
          </>
        ) : phase.kind === "reps" ? (
          <>
            <p className="label">À faire</p>
            <h2 className="display-num text-[34px] leading-tight">{phase.label}</h2>
            <p className="display-num text-[44px]" style={{ color: color.strain }}>
              {phase.reps}
            </p>
            <Button className="h-16 px-12 text-[18px]" onClick={() => go(i + 1)}>
              Fait
            </Button>
          </>
        ) : (
          <>
            <p className="label">{phase.kind === "ready" ? "Prépare-toi" : phase.kind === "rest" ? "Repos" : "Tiens"}</p>
            <div className="relative" style={{ width: 260, height: 260 }}>
              <svg width={260} height={260} viewBox="0 0 260 260" className="-rotate-90" aria-hidden>
                <circle cx={130} cy={130} r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={10} />
                <circle
                  cx={130}
                  cy={130}
                  r={R}
                  fill="none"
                  stroke={ringColor}
                  strokeWidth={10}
                  strokeLinecap="round"
                  strokeDasharray={`${C * frac} ${C}`}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="display-num text-[84px]" aria-label={`${Math.ceil(remaining)} secondes`}>
                  {fmt(remaining)}
                </span>
              </div>
            </div>
            <h2 className="display-num max-w-[320px] text-[26px] leading-tight">{phase.kind === "rest" ? "Respire" : phase.label}</h2>
            {phase.next && phase.kind === "rest" ? <p className="text-[13px] text-muted">Ensuite : {phase.next}</p> : null}
            {phase.kind === "work" && phase.next && phases[i + 1]?.kind !== "done" ? (
              <p className="text-[13px] text-muted">Ensuite : {phase.next}</p>
            ) : null}
          </>
        )}
      </main>

      {timed(phase) ? (
        <footer className="flex items-center justify-center gap-3">
          <Button onClick={() => go(i - 1)} disabled={i <= 1} variant="ghost">
            Précédent
          </Button>
          <Button onClick={togglePause} className="min-w-[132px]">
            {paused ? "Reprendre" : "Pause"}
          </Button>
          <Button onClick={() => go(i + 1)} variant="ghost">
            Passer
          </Button>
        </footer>
      ) : phase.kind === "reps" ? (
        <footer className="flex justify-center">
          <Button onClick={() => go(i - 1)} disabled={i <= 1} variant="ghost">
            Précédent
          </Button>
        </footer>
      ) : null}
    </div>,
    document.body,
  );
}
