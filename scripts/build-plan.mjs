// Construit le VRAI plan : public/data/plan.json  (`npm run plan:build`)
//
// Saison d'hiver 2026-2027 de Robin : 90 jours de prise de masse à 1 800 m, séances de 30–40 min
// (haltéro/force + hypertrophie + cardio), puis Hyrox solo chronométré au printemps.
// Sources des choix : docs/research/evidence.md, reddit.md, workouts-library.md.
//
// Fonctionnement : chaque semaine est « draft » (trame), puis « proposed » quand elle est
// détaillée, puis « validated » quand Robin la valide dans l'app. Seule la semaine 1 est
// détaillée ici ; les suivantes le seront la veille, selon la récup et les tests.

import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const START = "2026-12-07"; // lundi
const DAYS = 90;
const HYROX = "2027-04-03";
const YT = "https://www.youtube.com/watch?v=";

const pad = (n) => String(n).padStart(2, "0");
const ord = (d) => { const [y, m, x] = d.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, x) / 864e5); };
const day = (o) => { const t = new Date(o * 864e5); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`; };
const add = (d, n) => day(ord(d) + n);

// ─── Semaine 1 : acclimatation (RIR 2–3, pas de fractionné, cardio en zone 2) ───
const WEEK1 = [
  {
    key: "bas",
    title: "Bas du corps — Squat",
    type: "force",
    durationMin: 35,
    detail: "Squat 5×5 · fentes + SDT roumain · rameur Z2",
    blocks: [
      { label: "A · Force", minutes: 13, content: "Back squat : montée, puis 5×5 @ 62,5 kg (2–3 reps en réserve), repos 2 min" },
      { label: "B · Hypertrophie", minutes: 12, content: "Circuit, 3 tours : enchaîne les 3 exercices sans pause, repos 90 s à la fin du tour · fentes bulgares 10/jambe (2×12 kg) + SDT roumain 10 @ 50 kg + mollets debout 15" },
      { label: "C · Cardio", minutes: 10, content: "Rameur 10 min en zone 2 (tu peux parler, FC ~130–145)" },
    ],
    lowEnergy: "Squat 3×5 @ 55 kg + 15 min de rameur facile",
    source: "Squat 5×5 : CrossFit.com 02/12/2026 · mollets : recommandation WYS (étude HYROX Bath)",
  },
  {
    key: "haut",
    title: "Gainage + Haut du corps",
    type: "force",
    durationMin: 40,
    detail: "Gainage 15 min (plank row, bird dog, genoux, hollow) · bench 5×5 · circuit tractions, incliné, latérales",
    blocks: [
      { label: "Gainage · échauffement", minutes: 2, content: "Chat-vache, bird dog lent (5 par côté)", links: [{ label: "Bird dog", url: YT + "ZmW47SX0lts" }] },
      { label: "Gainage · anti-rotation", minutes: 4, content: "2 tours, repos 30 s : plank row à l'haltère léger 5/côté (pieds écartés, bassin qui ne tourne pas, 3 reps en réserve) + bird dog tenue 5 s, 6/côté",
        links: [{ label: "Plank row (renegade row)", url: YT + "qmZJhocQVlM" }, { label: "Bird dog", url: YT + "ZmW47SX0lts" }] },
      { label: "Gainage · suspension", minutes: 6, content: "3 tours, repos 45 s : toes-to-bar strict 5 reps sans élan (si ça casse : hanging knee raise 6–8) + hollow hold 20 s",
        links: [{ label: "Toes-to-bar strict", url: YT + "S2QVHl6DoNo" }, { label: "Hanging knee raise", url: YT + "TYSXSJQqBlI" }, { label: "Hollow hold", url: YT + "LBCaTGWOvQY" }] },
      { label: "Gainage · finisher", minutes: 3, content: "1 tour : planche longue 20 s + planche latérale 20 s par côté",
        links: [{ label: "Planche longue", url: YT + "4hQmAsF9iL4" }, { label: "Planche latérale", url: YT + "hAWS7C17uJY" }] },
      { label: "A · Force", minutes: 12, content: "Développé couché : montée (par exemple 30 kg ×8, 40 kg ×5, 47,5 kg ×3), puis 5×5 @ 52,5 kg (2–3 reps en réserve), repos 2 min" },
      { label: "B · Hypertrophie", minutes: 13, content: "Circuit, 3 tours : enchaîne les 3 exercices sans pause, repos 90 s à la fin du tour · tractions strictes (max −3 après les genoux) + développé incliné haltères 10 (2×18 kg) + élévations latérales 15" },
      { label: "Option cardio", minutes: 10, content: "Rameur 10 min en zone 2, seulement si tu as encore de l'énergie" },
    ],
    lowEnergy: "gainage seul (15 min), ou bench 3×5 @ 47,5 kg + tractions 3×5 + 10 min de rameur facile",
    source: "Gainage : recherche sur le tronc · bench à volume : CrossFit Linchpin 01/12/2026, adapté",
  },
  {
    key: "halt",
    title: "Haltéro + full body",
    type: "hypertrophie",
    durationMin: 35,
    detail: "E5MOM power clean · goblet squat + bras · SkiErg Z2",
    blocks: [
      { label: "A · Haltéro", minutes: 15, content: "Toutes les 5 min × 3 : 3 power cleans @ 60 → 62,5 → 65 kg (70 kg est passé le 4 déc. mais dur à 68 % de récup : on reste un cran dessous tant que ce n'est pas vert), puis dans le temps restant 8 rows haltère/bras + 10 pompes" },
      { label: "B · Hypertrophie", minutes: 12, content: "Circuit, 3 tours : enchaîne les 3 exercices sans pause, repos 90 s à la fin du tour · goblet squat 10 (un haltère lourd) + curl haltères 12 + extensions triceps 12" },
      { label: "C · Cardio", minutes: 8, content: "SkiErg 8 min en zone 2" },
    ],
    lowEnergy: "Power clean technique 5×2 @ 45 kg + 3 tours de rows/pompes, sans le front squat",
    source: "E5MOM squat cleans : CrossFit Linchpin 27/11/2026, allégé pour l'altitude",
  },
  {
    key: "moteur",
    title: "Moteur — Zone 2",
    type: "zone2",
    durationMin: 35,
    detail: "30 min d'ergs en zone 2 + 5 min de gainage",
    blocks: [
      { label: "A · Cardio", minutes: 30, content: "3 × 10 min sans pause : rameur → SkiErg → rameur, en zone 2 (respiration nasale si possible)" },
      { label: "B · Gainage", minutes: 5, content: "2 tours : planche 40 s + hollow hold 30 s + side plank 20 s/côté" },
    ],
    lowEnergy: "C'est déjà la séance des jours rouges : la faire telle quelle, plus courte si besoin",
    source: "Principe « 3 sorties faciles pour 1 de qualité » : WYS Training",
  },
  {
    key: "hybride",
    title: "Hybride — Épaules, bras, EMOM léger",
    type: "hyrox",
    durationMin: 35,
    detail: "Push press · bras/épaules · EMOM Hyrox léger",
    blocks: [
      { label: "A · Force", minutes: 10, content: "Push press 4×6 @ 40 kg (technique, pas d'échec)" },
      { label: "B · Hypertrophie", minutes: 12, content: "Circuit, 3 tours : enchaîne les 3 exercices sans pause, repos 90 s à la fin du tour · dips 8–10 + curl marteau 12 + oiseau haltères 15" },
      { label: "C · Hyrox léger", minutes: 12, content: "EMOM 12 (RPE 6, on reste frais) : 12 cal rameur / 10 thrusters haltères 2×12,5 kg / 10 fentes kettlebell" },
    ],
    lowEnergy: "Blocs A et B seulement, puis 10 min de rameur facile",
    source: "Big EMOM : WYS Training (wall ball → thrusters haltères)",
  },
];

// ─── Semaine 0 (avant le plan) : séances ajoutées au jour le jour ───
const WEEK0 = {
  start: "2026-12-01",
  end: "2026-12-06",
  focus: "Avant le plan : séances au feeling, selon la récup du jour. Le plan commence lundi 7.",
  sessions: [
    {
      key: "jambes-0212",
      title: "Jambes — Front squat & unilatéral",
      type: "force",
      durationMin: 35,
      detail: "Front squat 5×4 · fentes + goblet squat + mollets (haltères) · EMOM rameur/swings",
      blocks: [
        { label: "A · Force", minutes: 13, content: "Front squat : montée, puis 5×4 @ 57,5–60 kg (2–3 reps en réserve, récup 63 % : on ne va pas au max), repos 2 min" },
        { label: "B · Hypertrophie", minutes: 12, content: "Circuit, 3 tours : enchaîne les 3 exercices sans pause, repos 90 s à la fin du tour · tout avec les mêmes haltères, au même endroit : fentes marchées 2×16 kg, 10/jambe + goblet squat 12 avec un haltère (talons sur un disque si possible) + mollets debout 15 haltères en main" },
        { label: "C · Cardio", minutes: 10, content: "EMOM 10 à RPE 7 : minutes impaires 12 cal rameur, minutes paires 15 kettlebell swings 24 kg" },
      ],
      lowEnergy: "Front squat 3×5 @ 45 kg + fentes 2 tours + 12 min de rameur facile",
      source: "Front squat 5×3 : CrossFit.com 17/11/2026 · rameur + fentes : CrossFit.com 28/11/2026, adaptés",
    },
  ],
};

// ─── Trame des semaines suivantes (détaillées la veille) ───
const DRAFT = [
  { key: "bas", title: "Bas du corps — Squat", type: "force" },
  { key: "haut", title: "Haut du corps — Bench", type: "force" },
  { key: "halt", title: "Haltéro + full body", type: "hypertrophie" },
  { key: "moteur", title: "Moteur — cardio", type: "zone2" },
  { key: "hybride", title: "Hybride — Hyrox", type: "hyrox" },
];

const FOCUS = {
  1: "Acclimatation : 2–3 reps en réserve partout, aucun fractionné, cardio en zone 2. Mange large dès le premier jour.",
  2: "Tests de base en fin de semaine (après 10–14 jours d'altitude). Volume normal le reste du temps.",
  3: "Volume qui monte : +1 série sur les exercices principaux.",
  4: "Décharge (semaine des fêtes) : −40 % de séries, même fréquence. Deux séances suffisent si l'agenda déborde.",
  5: "Bloc volume : 12–14 séries par muscle et par semaine. Premier rappel d'intensité sur le cardio.",
  6: "Tests max de mi-parcours en fin de semaine.",
  7: "Volume haut. Introduction des wall balls (thrusters) sous fatigue.",
  8: "Volume haut. Mini-check : série lourde à RPE 8 au squat et au bench.",
  9: "Décharge.",
  10: "Intensification : charges lourdes, volume stable. Tests max en fin de semaine.",
  11: "Intensification + compromised running une fois par semaine.",
  12: "Intensification. Mini-check. Allure Hyrox en simulation partielle.",
  13: "Fin du plan : tests finaux, volume réduit. Ensuite, 4 semaines spécifiques Hyrox.",
};

// tests max (benchmarks) — base à J10–14, puis toutes les 4–5 semaines
const TESTS = [
  { date: add(START, 10), ids: ["squat-3rm", "bench-60"] },
  { date: add(START, 12), ids: ["clean", "run-5k"] },
  { date: add(START, 38), ids: ["squat-3rm", "bench-60"] },
  { date: add(START, 40), ids: ["clean", "run-5k"] },
  { date: add(START, 66), ids: ["squat-3rm", "bench-60"] },
  { date: add(START, 68), ids: ["clean", "run-5k"] },
  { date: add(START, 86), ids: ["squat-3rm", "bench-60", "clean"] },
  { date: add(START, 88), ids: ["run-5k"] },
];

const BENCHMARKS = [
  { id: "squat-3rm", label: "Back squat 3RM", unit: "kg", better: "higher", baseline: { value: 80, estimated: true, display: "80 kg" }, target: null },
  { id: "clean", label: "Clean", unit: "kg", better: "higher", baseline: { value: 80, estimated: true, display: "80 kg" }, target: null },
  { id: "bench-60", label: "Développé couché 60 kg", unit: "reps", better: "higher", baseline: { value: 7, estimated: true, display: "7 à 10 reps" }, target: null },
  { id: "run-5k", label: "5 km", unit: "s", better: "lower", baseline: { value: 1300, estimated: true, display: "≈ 21:40 (4:20/km)" }, target: null },
  { id: "hyrox", label: "Hyrox solo", unit: "s", better: "lower", baseline: null, target: null },
];

const BLOCKS = [
  { id: "b1", name: "Acclimatation · Fondations", goal: "S'installer à 1 800 m, poser la technique, manger assez, tests de base.", weeks: [1, 4] },
  { id: "b2", name: "Masse · Volume", goal: "Faire monter le volume utile : plus de séries, charges en hausse chaque semaine.", weeks: [5, 9] },
  { id: "b3", name: "Masse · Intensification", goal: "Charges lourdes, volume stable, premiers éléments Hyrox sous fatigue, tests finaux.", weeks: [10, 13] },
];

// ─── Séance gainage (jour jaune), au choix chaque semaine ───
const GAINAGE = {
  key: "gainage",
  title: "Gainage — super séries",
  type: "gainage",
  optional: true,
  durationMin: 35,
  detail: "Anti-rotation (plank row, bird dog) · suspension (toes-to-bar, hollow) · portés et sol · zone 2",
  blocks: [
    { label: "Échauffement", minutes: 4, content: "Chat-vache, rotations ouvertes 5/côté, bird dog lent 2×5, planche 15 s",
      links: [{ label: "Bird dog", url: YT + "ZmW47SX0lts" }, { label: "Planche", url: YT + "mZHi6FmOTm8" }] },
    { label: "Super série 1 · anti-rotation", minutes: 6, content: "3 tours, repos 30 s : plank row à l'haltère léger 5/côté (pieds écartés, bassin qui ne tourne pas, 3 reps en réserve) + bird dog tenue 5 s, 6/côté",
      links: [{ label: "Plank row (renegade row)", url: YT + "qmZJhocQVlM" }, { label: "Bird dog", url: YT + "ZmW47SX0lts" }] },
    { label: "Super série 2 · suspension", minutes: 6, content: "3 tours, repos 45 s : toes-to-bar strict 5 reps sans élan (jaune bas ou nuit < 7 h : hanging knee raise) + hollow hold 20 s. Vert : 4e tour",
      links: [{ label: "Toes-to-bar strict", url: YT + "S2QVHl6DoNo" }, { label: "Hanging knee raise", url: YT + "TYSXSJQqBlI" }, { label: "Hollow hold", url: YT + "LBCaTGWOvQY" }] },
    { label: "Super série 3 · portés et sol", minutes: 7, content: "3 tours, repos 45 s : suitcase carry 20 m/côté (kettlebell 16 kg) + planche latérale 20–25 s/côté + planche longue 20 s",
      links: [{ label: "Suitcase carry", url: YT + "LJaq4BS7KpE" }, { label: "Planche latérale", url: YT + "hAWS7C17uJY" }, { label: "Planche longue", url: YT + "4hQmAsF9iL4" }] },
    { label: "Zone 2", minutes: 12, content: "Rameur ou SkiErg, tu dois pouvoir parler" },
  ],
  lowEnergy: "planche, planche latérale et bird dog en 2 tours faciles, puis 20 min de zone 2",
  source: "Recherche sur le tronc et le gainage, vidéos de démonstration choisies pour chaque exercice",
};

// ─── Chronos guidés (bouton « Lancer le chrono » dans l'app) ───
const reps = (label, r) => ({ label, reps: r });
const hold = (label, s) => ({ label, work: s });
const lr = (label, make) => [make(`${label} · côté gauche`), make(`${label} · côté droit`)];
const attach = (blocks, map) => blocks.forEach((b) => { if (map[b.label]) b.timer = map[b.label]; });
const antiRot = (rounds) => ({ rounds, restBetweenRounds: 30, steps: [...lr("Plank row", (l) => reps(l, "5 · haltère léger, bassin stable")), ...lr("Bird dog", (l) => reps(l, "6 · tenue 5 s"))] });
attach(GAINAGE.blocks, {
  "Super série 1 · anti-rotation": antiRot(3),
  "Super série 2 · suspension": { rounds: 3, restBetweenRounds: 45, steps: [reps("Toes-to-bar strict", "5 reps, sans élan"), hold("Hollow hold", 20)] },
  "Super série 3 · portés et sol": { rounds: 3, restBetweenRounds: 45, steps: [...lr("Suitcase carry", (l) => reps(l, "20 m · kettlebell 16 kg")), ...lr("Planche latérale", (l) => hold(l, 20)), hold("Planche longue", 20)] },
  "Zone 2": { rounds: 1, steps: [hold("Zone 2 · rameur ou SkiErg", 720)] },
});
attach(WEEK1.find((s) => s.key === "haut").blocks, {
  "Gainage · anti-rotation": antiRot(2),
  "Gainage · suspension": { rounds: 3, restBetweenRounds: 45, steps: [reps("Toes-to-bar strict", "5 reps, sans élan"), hold("Hollow hold", 20)] },
  "Gainage · finisher": { rounds: 1, steps: [hold("Planche longue", 20), ...lr("Planche latérale", (l) => hold(l, 20))] },
  "A · Force": { rounds: 5, restBetweenRounds: 120, steps: [reps("Développé couché · 52,5 kg", "5 reps, 2 à 3 en réserve")] },
  "B · Hypertrophie": { rounds: 3, restBetweenRounds: 90, steps: [reps("Tractions strictes", "max −3"), reps("Développé incliné haltères", "10 reps · 2×18 kg"), reps("Élévations latérales", "15 reps")] },
  "Option cardio": { rounds: 1, steps: [hold("Rameur · zone 2", 600)] },
});

const weeks = [];
const toSession = (w, s) => ({
  id: `w${w}-${s.key}`, title: s.title, type: s.type, detail: s.detail, durationMin: s.durationMin ?? 35,
  blocks: s.blocks ?? null, lowEnergy: s.lowEnergy ?? null, source: s.source ?? null, ...(s.optional ? { optional: true } : {}), done: false, doneOn: null, note: null,
});
const week0 = { id: "w0", index: 0, start: WEEK0.start, end: WEEK0.end, status: "validated", focus: WEEK0.focus, sessions: [...WEEK0.sessions, GAINAGE].map((s) => toSession(0, s)), tests: [] };
for (let w = 1; w <= 13; w++) {
  const start = add(START, (w - 1) * 7);
  const end = w === 13 ? add(START, DAYS - 1) : add(start, 6);
  const detailed = w === 1;
  const sessions = [...(detailed ? WEEK1 : DRAFT).map((s) => ({
    id: `w${w}-${s.key}`,
    title: s.title,
    type: s.type,
    detail: s.detail ?? "Séance détaillée la veille de la semaine, selon ta récup et les tests.",
    durationMin: s.durationMin ?? 35,
    blocks: s.blocks ?? null,
    lowEnergy: s.lowEnergy ?? null,
    source: s.source ?? null,
    done: false,
    doneOn: null,
    note: null,
  })), toSession(w, GAINAGE)];
  const tests = TESTS.filter((t) => t.date >= start && t.date <= end).flatMap((t) =>
    t.ids.map((id) => {
      const b = BENCHMARKS.find((x) => x.id === id);
      return { id: `t-${t.date}-${id}`, date: t.date, benchmarkId: id, exercise: b.label, result: null, unit: b.unit };
    }),
  );
  weeks.push({ id: `w${w}`, index: w, start, end, status: detailed ? "proposed" : "draft", focus: FOCUS[w], sessions, tests });
}

const plan = {
  $schema: "./plan.schema.json",
  schema: "sport-hermes/plan@1",
  demo: false,
  id: "hiver-2026-masse",
  title: "Plan 90 jours — Prise de masse",
  goal: "Prendre de la masse en s'entraînant dur cet hiver à 1 800 m, en séances de 35 min, puis Hyrox solo chronométré au printemps.",
  start: START,
  end: add(START, DAYS - 1),
  event: { name: "Hyrox solo", date: HYROX, description: "Test chronométré en solo. Date à confirmer." },
  targets: {
    sessionsPerWeek: 5,
    sleepMinutes: 450,
    bedtime: "03:00", // travail 13h–18h puis 22h–2/3h
    trainingWindow: "18:15–19:45 (entre les deux services)",
    weight: { startKg: 65, gainPerWeekKg: [0.15, 0.3] },
  },
  benchmarks: BENCHMARKS,
  blocks: BLOCKS.map((b) => ({
    id: b.id,
    name: b.name,
    goal: b.goal,
    start: weeks[b.weeks[0] - 1].start,
    end: weeks[b.weeks[1] - 1].end,
    // la semaine 0 est rattachée au premier bloc (sans changer ses dates)
    weeks: [...(b.id === "b1" ? [week0] : []), ...weeks.slice(b.weeks[0] - 1, b.weeks[1])],
  })),
};

writeFileSync(resolve(ROOT, "public/data/plan.json"), JSON.stringify(plan, null, 2) + "\n");
console.log(`plan.json : ${weeks.length} semaines, ${weeks.filter((w) => w.status === "proposed").length} à valider, ${TESTS.length} jours de test`);
