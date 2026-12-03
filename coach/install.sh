#!/usr/bin/env bash
# Copie la personnalité, la mémoire et les compétences du coach dans ~/.hermes.
# À lancer depuis la racine du dépôt SPORT-HERMES, après l'installation de Hermes.
set -euo pipefail
H="${HERMES_HOME:-$HOME/.hermes}"
[ -d "$H" ] || { echo "Hermes n'est pas installé ($H introuvable)."; exit 1; }
mkdir -p "$H/memories" "$H/skills/sport"
# SOUL.md n'est jamais écrasé par Hermes : on garde une sauvegarde de l'ancien
[ -f "$H/SOUL.md" ] && cp "$H/SOUL.md" "$H/SOUL.md.bak"
cp coach/SOUL.md "$H/SOUL.md"
for f in USER.md MEMORY.md; do
  [ -f "$H/memories/$f" ] || cp "coach/memories/$f" "$H/memories/$f"
done
cp -r coach/skills/sport/. "$H/skills/sport/"
mkdir -p coach/log
echo "Coach installé dans $H. Lance Hermes depuis ce dossier pour qu'il lise AGENTS.md."
