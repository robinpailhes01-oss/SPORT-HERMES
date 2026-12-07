import { useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

interface Msg {
  role: "user" | "assistant";
  content: string;
}

const KEY = "sport-hermes:agent-code";
const read = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};
const write = (v: string) => {
  try {
    if (v) localStorage.setItem(KEY, v);
    else localStorage.removeItem(KEY);
  } catch {
    /* stockage indisponible : le code sera redemandé */
  }
};

/** Petit agent en bas à droite : il modifie les séances du plan (via /api/agent). */
export function AgentChat() {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState(read);
  const [codeDraft, setCodeDraft] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => end.current?.scrollIntoView({ block: "end" }), [msgs, busy, open]);

  const send = async () => {
    const t = text.trim();
    if (!t || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: t }];
    setMsgs(next);
    setText("");
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ passcode: code, messages: next }),
      });
      const j = (await r.json().catch(() => ({}))) as { reply?: string; error?: string; changed?: boolean };
      if (r.status === 401) {
        write("");
        setCode("");
      }
      if (!r.ok || !j.reply) throw new Error(j.error ?? "L'agent ne répond pas pour le moment.");
      setMsgs([...next, { role: "assistant", content: j.reply }]);
      if (j.changed) setChanged(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      {open ? (
        <section
          role="dialog"
          aria-label="Assistant de l'app"
          className="glass flex h-[min(480px,70dvh)] w-[min(360px,calc(100vw-32px))] flex-col overflow-hidden bg-bg/90"
        >
          <header className="flex items-center justify-between border-b border-hairline px-4 py-3">
            <p className="label">Assistant</p>
            <button type="button" onClick={() => setOpen(false)} className="min-h-11 px-2 text-[12px] text-muted hover:text-text">
              Fermer
            </button>
          </header>

          {!code ? (
            <form
              className="flex flex-1 flex-col justify-center gap-3 p-4"
              onSubmit={(e) => {
                e.preventDefault();
                const v = codeDraft.trim();
                if (!v) return;
                write(v);
                setCode(v);
                setCodeDraft("");
              }}
            >
              <p className="text-[13px] leading-5 text-muted">Entre ton code d'accès pour parler à l'assistant. Il reste sur ton téléphone.</p>
              <input
                type="password"
                value={codeDraft}
                onChange={(e) => setCodeDraft(e.target.value)}
                autoComplete="off"
                aria-label="Code d'accès"
                className="min-h-11 rounded-[10px] border border-line bg-white/[0.04] px-3 text-[14px] outline-none focus:border-white/30"
              />
              {error ? <p className="text-[12px] text-rec-low">{error}</p> : null}
              <Button type="submit">Entrer</Button>
            </form>
          ) : (
            <>
              <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3" aria-live="polite">
                {msgs.length === 0 ? (
                  <p className="text-[13px] leading-5 text-muted">
                    Dis-moi ce que tu veux changer. Exemple : « remplace le bench de lundi par du développé incliné haltères » ou « raccourcis la séance
                    gainage à 25 min ».
                  </p>
                ) : null}
                {msgs.map((m, i) => (
                  <p
                    key={i}
                    className={cn(
                      "max-w-[88%] whitespace-pre-wrap rounded-[14px] px-3 py-2 text-[13px] leading-5",
                      m.role === "user" ? "ml-auto bg-white/[0.09]" : "bg-white/[0.04] text-text/90",
                    )}
                  >
                    {m.content}
                  </p>
                ))}
                {busy ? <p className="text-[12px] text-muted">Je regarde le plan…</p> : null}
                {changed ? (
                  <p className="text-[12px] text-muted">
                    Modifié. L'app se met à jour dans environ une minute.{" "}
                    <button type="button" className="underline" onClick={() => window.location.reload()}>
                      Recharger
                    </button>
                  </p>
                ) : null}
                {error ? <p className="text-[12px] text-rec-low">{error}</p> : null}
                <div ref={end} />
              </div>
              <form
                className="flex gap-2 border-t border-hairline p-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  void send();
                }}
              >
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Ta demande…"
                  aria-label="Ta demande"
                  className="min-h-11 min-w-0 flex-1 rounded-[10px] border border-line bg-white/[0.04] px-3 text-[14px] outline-none focus:border-white/30"
                />
                <Button type="submit" disabled={busy || !text.trim()}>
                  Envoyer
                </Button>
              </form>
            </>
          )}
        </section>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Ouvrir l'assistant"
        className="glass flex h-12 w-12 items-center justify-center rounded-full text-[18px] hover:bg-glass-hi"
        style={{ borderRadius: 999 }}
      >
        <span aria-hidden>{open ? "×" : "✦"}</span>
      </button>
    </div>
  );
}
