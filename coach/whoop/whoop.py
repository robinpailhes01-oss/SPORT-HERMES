#!/usr/bin/env python3
"""Connexion WHOOP du coach : lecture seule (récup, sommeil, cycles, entraînements).

Trois commandes, aucune dépendance à installer (Python 3 seul) :
  python3 coach/whoop/whoop.py setup    # tu saisis le Client ID et le Client Secret (rien ne s'affiche)
  python3 coach/whoop/whoop.py connect  # une seule fois : tu autorises l'accès dans ton navigateur
  python3 coach/whoop/whoop.py sync     # met à jour coach/data/whoop-latest.md et .json

Les clés vivent dans ~/.hermes/whoop.env et ~/.hermes/whoop_tokens.json (droits 600), jamais dans le dépôt.
Les données lues vont dans coach/data/ : ce dossier est ignoré par git (données de santé).
"""
import getpass
import json
import os
import secrets
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

HOME = Path(os.environ.get("HERMES_HOME", Path.home() / ".hermes"))
ENV_FILE = HOME / "whoop.env"
TOKEN_FILE = HOME / "whoop_tokens.json"
DATA_DIR = Path(__file__).resolve().parents[1] / "data"

AUTH_URL = os.environ.get("WHOOP_AUTH_URL", "https://api.prod.whoop.com/oauth/oauth2/auth")
TOKEN_URL = os.environ.get("WHOOP_TOKEN_URL", "https://api.prod.whoop.com/oauth/oauth2/token")
API = os.environ.get("WHOOP_API_BASE", "https://api.prod.whoop.com/developer")
REDIRECT = "http://localhost:8080/callback"
# WHOOP (derrière un pare-feu) peut refuser le nom par défaut de Python : on se présente clairement
UA = {"User-Agent": "coach-hermes/1.0 (+personal use)", "Accept": "application/json"}
SCOPES = "offline read:recovery read:cycles read:sleep read:workout read:profile read:body_measurement"


# ───────────────────────── stockage des clés ─────────────────────────
def secure_write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write(text)
    os.chmod(path, 0o600)


def load_env() -> dict:
    env = {}
    if ENV_FILE.exists():
        for line in ENV_FILE.read_text().splitlines():
            if "=" in line and not line.startswith("#"):
                k, v = line.split("=", 1)
                env[k.strip()] = v.strip()
    return env


def cmd_setup() -> None:
    print("Colle le Client ID puis le Client Secret de ton application WHOOP.")
    print("Rien ne s'affiche pendant la saisie, c'est normal.")
    cid = getpass.getpass("Client ID : ").strip()
    sec = getpass.getpass("Client Secret : ").strip()
    if not cid or not sec:
        sys.exit("Il manque une valeur, rien n'a été enregistré.")
    secure_write(ENV_FILE, f"WHOOP_CLIENT_ID={cid}\nWHOOP_CLIENT_SECRET={sec}\n")
    print(f"Enregistré dans {ENV_FILE} (lisible par toi seul).")


# ───────────────────────── OAuth ─────────────────────────
def post_token(form: dict) -> dict:
    env = load_env()
    body = urllib.parse.urlencode(
        {**form, "client_id": env["WHOOP_CLIENT_ID"], "client_secret": env["WHOOP_CLIENT_SECRET"]}
    ).encode()
    req = urllib.request.Request(TOKEN_URL, data=body, headers={"Content-Type": "application/x-www-form-urlencoded", **UA})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", "replace")[:300].replace(body.decode()[:0], "")
        sys.exit(f"WHOOP a refusé la demande de jeton ({e.code}). Réponse : {detail}\nRelance « connect » pour obtenir une nouvelle autorisation.")


def save_tokens(tok: dict, old: dict | None = None) -> dict:
    # le jeton de rafraîchissement tourne : on garde toujours le dernier reçu
    out = {
        "access_token": tok["access_token"],
        "refresh_token": tok.get("refresh_token") or (old or {}).get("refresh_token"),
        "expires_at": int(time.time()) + int(tok.get("expires_in", 3600)),
    }
    secure_write(TOKEN_FILE, json.dumps(out))
    return out


def cmd_connect() -> None:
    env = load_env()
    if "WHOOP_CLIENT_ID" not in env:
        sys.exit("Lance d'abord : python3 coach/whoop/whoop.py setup")
    state = secrets.token_urlsafe(8)[:10]
    params = {
        "client_id": env["WHOOP_CLIENT_ID"],
        "response_type": "code",
        "redirect_uri": REDIRECT,
        "scope": SCOPES,
        "state": state,
    }
    got: dict = {}

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            got["code"] = (q.get("code") or [""])[0]
            got["state"] = (q.get("state") or [""])[0]
            got["error"] = (q.get("error") or [""])[0]
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.end_headers()
            self.wfile.write("C'est bon, tu peux fermer cette page et revenir au terminal.".encode())

        def log_message(self, *a):
            pass

    srv = HTTPServer(("127.0.0.1", 8080), Handler)
    print("\n1) Ouvre ce lien dans le navigateur de ton Mac et autorise l'accès :\n")
    print(AUTH_URL + "?" + urllib.parse.urlencode(params))
    print("\n2) Ensuite WHOOP te renvoie vers localhost:8080. Ça ne marche que si ton terminal Mac est connecté avec :")
    print("   ssh -L 8080:localhost:8080 ubuntu@<adresse du serveur>\n")
    print("En attente de ton autorisation…")
    srv.handle_request()
    srv.server_close()
    if got.get("error"):
        sys.exit(f"WHOOP a répondu : {got['error']}")
    if got.get("state") != state or not got.get("code"):
        sys.exit("Réponse inattendue (état ou code manquant). Rien n'a été enregistré, relance « connect ».")
    tok = post_token({"grant_type": "authorization_code", "code": got["code"], "redirect_uri": REDIRECT})
    save_tokens(tok)
    print("Connecté. Lance maintenant : python3 coach/whoop/whoop.py sync")


def access_token() -> str:
    if not TOKEN_FILE.exists():
        sys.exit("Pas encore connecté. Lance : python3 coach/whoop/whoop.py connect")
    tok = json.loads(TOKEN_FILE.read_text())
    if tok["expires_at"] - 60 > time.time():
        return tok["access_token"]
    new = post_token(
        {"grant_type": "refresh_token", "refresh_token": tok["refresh_token"], "scope": "offline"}
    )
    return save_tokens(new, tok)["access_token"]


# ───────────────────────── lecture de l'API ─────────────────────────
def get(path: str, token: str, **params) -> dict:
    url = f"{API}{path}" + ("?" + urllib.parse.urlencode(params) if params else "")
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {token}", **UA})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < 2:
                time.sleep(5 * (attempt + 1))
                continue
            sys.exit(f"WHOOP a répondu {e.code} sur {path}.")
    return {}


def collect(path: str, token: str, start: str, end: str) -> list:
    out, nxt = [], None
    while True:
        p = {"limit": 25, "start": start, "end": end}
        if nxt:
            p["nextToken"] = nxt
        page = get(path, token, **p)
        out += page.get("records", [])
        nxt = page.get("next_token")
        if not nxt:
            return out


# ───────────────────────── résumé pour le coach ─────────────────────────
def local(iso: str, offset: str) -> datetime:
    t = datetime.fromisoformat(iso.replace("Z", "+00:00"))
    sign = -1 if offset.startswith("-") else 1
    h, m = offset.lstrip("+-").split(":")
    return t.astimezone(timezone(sign * timedelta(hours=int(h), minutes=int(m))))


def zone_of(rec):
    if rec is None:
        return "inconnue"
    return "vert" if rec >= 67 else "jaune" if rec >= 34 else "rouge"


def summarize(recovery, sleeps, cycles, workouts) -> dict:
    sleeps = [s for s in sleeps if not s.get("nap")]
    by_sleep = {s["id"]: s for s in sleeps}
    days: dict = {}
    for s in sleeps:
        d = local(s["end"], s["timezone_offset"]).date().isoformat()
        sc = s.get("score") or {}
        st = sc.get("stage_summary") or {}
        asleep = (
            (st.get("total_light_sleep_time_milli", 0) + st.get("total_slow_wave_sleep_time_milli", 0) + st.get("total_rem_sleep_time_milli", 0))
            / 60000
            if st
            else None
        )
        days.setdefault(d, {})["sleep"] = {
            "asleep_min": round(asleep) if asleep is not None else None,
            "performance_pct": sc.get("sleep_performance_percentage"),
            "consistency_pct": sc.get("sleep_consistency_percentage"),
            "disturbances": st.get("disturbance_count"),
        }
    for r in recovery:
        s = by_sleep.get(r.get("sleep_id"))
        if not s or not r.get("score"):
            continue
        d = local(s["end"], s["timezone_offset"]).date().isoformat()
        sc = r["score"]
        days.setdefault(d, {})["recovery"] = {
            "pct": sc.get("recovery_score"),
            "rhr": sc.get("resting_heart_rate"),
            "hrv_ms": round(sc["hrv_rmssd_milli"], 1) if sc.get("hrv_rmssd_milli") is not None else None,
        }
    cyc_by_day = {}
    for c in cycles:
        d = local(c["start"], c["timezone_offset"]).date().isoformat()
        sc = c.get("score") or {}
        cyc_by_day[d] = {"strain": sc.get("strain"), "steps": c.get("step_count")}
    wk = []
    for w in workouts:
        sc = w.get("score") or {}
        zd = sc.get("zone_durations") or {}
        st = local(w["start"], w["timezone_offset"])
        en = local(w["end"], w["timezone_offset"])
        wk.append(
            {
                "date": st.date().isoformat(),
                "start": st.strftime("%H:%M"),
                "sport": w.get("sport_name"),
                "minutes": round((en - st).total_seconds() / 60),
                "strain": sc.get("strain"),
                "avg_hr": sc.get("average_heart_rate"),
                "max_hr": sc.get("max_heart_rate"),
                "zones_min": [round(zd.get(f"zone_{n}_milli", 0) / 60000) for n in ("zero", "one", "two", "three", "four", "five")],
                "state": w.get("score_state"),
            }
        )
    wk.sort(key=lambda x: (x["date"], x["start"]))
    return {"days": dict(sorted(days.items())), "cycles": cyc_by_day, "workouts": wk}


def signals(summary: dict) -> list:
    """Repères factuels pour le coach (les règles de décision restent dans AGENTS.md)."""
    out = []
    recs = [(d, v["recovery"]["pct"]) for d, v in summary["days"].items() if v.get("recovery") and v["recovery"]["pct"] is not None]
    if recs:
        d, pct = recs[-1]
        out.append(f"Dernière récup connue : {pct} % ({zone_of(pct)}) le {d}.")
        last3 = [p for _, p in recs[-3:]]
        if len(last3) == 3 and last3[0] > last3[1] > last3[2]:
            out.append(f"Récup en baisse 3 jours de suite : {' → '.join(str(int(p)) for p in last3)} %.")
        since_green = next((i for i, (_, p) in enumerate(reversed(recs)) if p >= 67), None)
        out.append("Aucun jour vert sur la période." if since_green is None else f"Dernier jour vert : il y a {since_green} jour(s).")
    nights = [(d, v["sleep"]["asleep_min"]) for d, v in summary["days"].items() if v.get("sleep") and v["sleep"]["asleep_min"]]
    short = [d for d, m in nights[-3:] if m < 420]
    if nights:
        out.append(f"Nuits de moins de 7 h sur les 3 dernières : {len(short)}.")
    return out


def render_md(summary: dict, sigs: list, generated: str) -> str:
    L = [f"# Données WHOOP récentes (lues le {generated})", "", "Fichier généré par `coach/whoop/whoop.py sync`. Ne pas modifier, ne pas commiter.", "", "## Repères", ""]
    L += [f"- {s}" for s in sigs] or ["- Pas assez de données."]
    L += ["", "## Jours (jour du réveil)", "", "| Jour | Récup | VFC (ms) | FC repos | Sommeil (min) | Perf. sommeil | Régularité | Effort du jour |", "|---|---|---|---|---|---|---|---|"]
    for d, v in summary["days"].items():
        r, s, c = v.get("recovery") or {}, v.get("sleep") or {}, summary["cycles"].get(d) or {}
        f = lambda x: "n.c." if x is None else x
        L.append(f"| {d} | {f(r.get('pct'))} | {f(r.get('hrv_ms'))} | {f(r.get('rhr'))} | {f(s.get('asleep_min'))} | {f(s.get('performance_pct'))} | {f(s.get('consistency_pct'))} | {f(c.get('strain'))} |")
    L += ["", "## Entraînements", "", "| Jour | Heure | Sport (nom WHOOP) | Durée | Effort | FC moy/max | Minutes en zones 0 à 5 |", "|---|---|---|---|---|---|---|"]
    for w in summary["workouts"]:
        L.append(f"| {w['date']} | {w['start']} | {w['sport']} | {w['minutes']} min | {w['strain']} | {w['avg_hr']}/{w['max_hr']} | {'/'.join(str(z) for z in w['zones_min'])} |")
    L += ["", "WHOOP ne fournit ni exercices, ni séries, ni kilos : les charges viennent de Robin (`coach/log/historique-charges.md`)."]
    return "\n".join(L) + "\n"


def cmd_sync(days: int = 14) -> None:
    token = access_token()
    now = datetime.now(timezone.utc)
    start = (now - timedelta(days=days)).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    end = now.strftime("%Y-%m-%dT%H:%M:%S.000Z")
    recovery = collect("/v2/recovery", token, start, end)
    sleeps = collect("/v2/activity/sleep", token, start, end)
    cycles = collect("/v2/cycle", token, start, end)
    workouts = collect("/v2/activity/workout", token, start, end)
    summary = summarize(recovery, sleeps, cycles, workouts)
    sigs = signals(summary)
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    stamp = now.astimezone().strftime("%Y-%m-%d %H:%M")
    (DATA_DIR / "whoop-latest.json").write_text(json.dumps({"generated": stamp, "signals": sigs, **summary}, ensure_ascii=False, indent=1))
    (DATA_DIR / "whoop-latest.md").write_text(render_md(summary, sigs, stamp))
    print(f"OK : {len(summary['days'])} jours, {len(summary['workouts'])} entraînements. Fichier : coach/data/whoop-latest.md")
    for s in sigs:
        print("-", s)


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "setup":
        cmd_setup()
    elif cmd == "connect":
        cmd_connect()
    elif cmd == "sync":
        cmd_sync(int(sys.argv[2]) if len(sys.argv) > 2 else 14)
    else:
        print(__doc__)
