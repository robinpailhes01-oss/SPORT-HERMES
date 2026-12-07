// Petit agent de l'app : il lit et modifie les séances de public/data/plan.json (commit GitHub → Vercel redéploie).
// Variables à définir dans Vercel (jamais dans un fichier) : ANTHROPIC_API_KEY, GITHUB_TOKEN, AGENT_PASSCODE.
import { timingSafeEqual } from "node:crypto";

const REPO = process.env.GITHUB_REPO || "robinpailhes01-oss/SPORT-HERMES";
const BRANCH = process.env.GITHUB_BRANCH || process.env.VERCEL_GIT_COMMIT_REF || "claude/brave-maxwell-i7t283";
const FILE = "public/data/plan.json";
const MODEL = process.env.AGENT_MODEL || "claude-sonnet-5-5";
const MAX_STEPS = 8;

const SYSTEM = `Tu es l'assistant intégré à l'app d'entraînement de Robin (25 ans, 65 kg, prise de masse jusqu'en mars, Hyrox solo le 3 avril 2027, à l'Alpe d'Huez).
Tu parles français, tu tutoies Robin, ton amical et court, mots simples.
Tu peux lire et modifier les séances du plan (outils ci-dessous). Tu ne peux PAS modifier le code de l'app, ni les données WHOOP.
Règles : séances de 30 à 40 min (A force ~12 min, B circuit ~13 min, C cardio ~10 min) ; salle = rack, haltères, kettlebells, rameur, SkiErg (pas de sled, pas d'Echo Bike) ; le bas du corps est réservé aux jours verts ; jamais deux séances jambes lourdes d'affilée.
N'invente jamais un chiffre : si une charge ou une durée manque, pose une question courte.
Avant de modifier, lis la séance avec get_session. Garde les id des séances. Pour un bloc en tours, garde ou mets un "timer" ({rounds, restBetweenRounds, steps:[{label, work (secondes) ou reps (texte)}]}).
Après une modification, dis en une phrase ce qui a changé et que l'app se met à jour dans environ une minute.`;

const TOOLS = [
  {
    name: "list_sessions",
    description: "Liste les semaines et leurs séances (id, titre, type, durée, fait ou non).",
    input_schema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_session",
    description: "Renvoie le JSON complet d'une séance (blocs, timers, version jour rouge).",
    input_schema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
  },
  {
    name: "save_session",
    description: "Remplace une séance par une version modifiée (JSON complet, même id) et enregistre le plan.",
    input_schema: {
      type: "object",
      properties: { id: { type: "string" }, session: { type: "object" }, message: { type: "string", description: "Ce qui a changé, en une ligne" } },
      required: ["id", "session", "message"],
    },
  },
];

const gh = (path, init = {}) =>
  fetch(`https://api.github.com/repos/${REPO}/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "sport-hermes-agent",
      ...(init.headers || {}),
    },
  });

async function loadPlan() {
  const r = await gh(`contents/${FILE}?ref=${encodeURIComponent(BRANCH)}`);
  if (!r.ok) throw new Error(`GitHub (lecture) a répondu ${r.status}`);
  const j = await r.json();
  return { sha: j.sha, plan: JSON.parse(Buffer.from(j.content, "base64").toString("utf8")) };
}

const allSessions = (plan) =>
  plan.blocks.flatMap((b) => b.weeks.flatMap((w) => w.sessions.map((s) => ({ week: w, session: s }))));

async function runTool(name, input) {
  if (name === "list_sessions") {
    const { plan } = await loadPlan();
    return plan.blocks.flatMap((b) =>
      b.weeks.map((w) => ({
        week: w.id,
        start: w.start,
        status: w.status,
        focus: w.focus,
        sessions: w.sessions.map((s) => ({ id: s.id, title: s.title, type: s.type, min: s.durationMin, done: !!s.done })),
      })),
    );
  }
  if (name === "get_session") {
    const { plan } = await loadPlan();
    const hit = allSessions(plan).find((x) => x.session.id === input.id);
    if (!hit) return { error: "séance introuvable" };
    return hit.session;
  }
  if (name === "save_session") {
    const s = input.session;
    if (!s || s.id !== input.id || typeof s.title !== "string" || typeof s.type !== "string") return { error: "séance invalide : garde le même id, un titre et un type" };
    const { plan, sha } = await loadPlan();
    const hit = allSessions(plan).find((x) => x.session.id === input.id);
    if (!hit) return { error: "séance introuvable" };
    // on garde l'état « fait » tel qu'il est dans le plan
    for (const k of ["done", "doneOn", "note"]) if (hit.session[k] !== undefined && s[k] === undefined) s[k] = hit.session[k];
    const idx = hit.week.sessions.indexOf(hit.session);
    hit.week.sessions[idx] = s;
    const body = JSON.stringify(plan, null, 2) + "\n";
    JSON.parse(body);
    const r = await gh(`contents/${FILE}`, {
      method: "PUT",
      body: JSON.stringify({
        message: `Agent de l'app : ${String(input.message || "séance modifiée").slice(0, 120)}`,
        content: Buffer.from(body, "utf8").toString("base64"),
        sha,
        branch: BRANCH,
      }),
    });
    if (!r.ok) return { error: `GitHub (écriture) a répondu ${r.status}` };
    return { ok: true, note: "enregistré, l'app se met à jour dans environ une minute" };
  }
  return { error: "outil inconnu" };
}

async function claude(messages) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: 4000, system: SYSTEM, tools: TOOLS, messages }),
  });
  if (!r.ok) throw new Error(`Anthropic a répondu ${r.status}`);
  return r.json();
}

const same = (a, b) => {
  const x = Buffer.from(String(a ?? ""));
  const y = Buffer.from(String(b ?? ""));
  return x.length === y.length && timingSafeEqual(x, y);
};

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "POST seulement" });
  const { ANTHROPIC_API_KEY, GITHUB_TOKEN, AGENT_PASSCODE } = process.env;
  if (!ANTHROPIC_API_KEY || !GITHUB_TOKEN || !AGENT_PASSCODE)
    return res.status(503).json({ error: "L'agent n'est pas encore branché : il manque ANTHROPIC_API_KEY, GITHUB_TOKEN ou AGENT_PASSCODE dans Vercel." });
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  if (!same(body.passcode, AGENT_PASSCODE)) return res.status(401).json({ error: "Code incorrect." });

  const incoming = Array.isArray(body.messages) ? body.messages.slice(-12) : [];
  const messages = incoming
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  if (!messages.length || messages[messages.length - 1].role !== "user") return res.status(400).json({ error: "Message vide." });

  try {
    let changed = false;
    for (let step = 0; step < MAX_STEPS; step++) {
      const out = await claude(messages);
      messages.push({ role: "assistant", content: out.content });
      const calls = out.content.filter((c) => c.type === "tool_use");
      if (!calls.length) {
        const text = out.content.filter((c) => c.type === "text").map((c) => c.text).join("\n").trim();
        return res.status(200).json({ reply: text || "C'est fait.", changed });
      }
      const results = [];
      for (const c of calls) {
        let result;
        try {
          result = await runTool(c.name, c.input || {});
          if (c.name === "save_session" && result.ok) changed = true;
        } catch (e) {
          result = { error: String(e.message || e) };
        }
        results.push({ type: "tool_result", tool_use_id: c.id, content: JSON.stringify(result) });
      }
      messages.push({ role: "user", content: results });
    }
    return res.status(200).json({ reply: "Je tourne en rond, reformule ta demande plus simplement.", changed });
  } catch (e) {
    return res.status(502).json({ error: String(e.message || e) });
  }
}
