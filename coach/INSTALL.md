# Installer ton coach Hermès sur un VPS

Compte 30 à 45 minutes. Les commandes viennent de la documentation officielle de Hermes Agent
(hermes-agent.nousresearch.com/docs), relue le 3 décembre 2026.

## 1. Le VPS
- N'importe quel petit VPS Linux (Ubuntu 24.04) suffit : Hermes n'héberge pas le modèle, il l'appelle.
  La doc ne donne pas de configuration minimale ; un VPS d'entrée de gamme (2 Go de RAM) convient pour un seul utilisateur.
- Connecte-toi en SSH, puis crée un utilisateur non-root si ton hébergeur ne l'a pas fait.

## 2. Hermes
```bash
curl -fsSL https://hermes-agent.nousresearch.com/install.sh | bash
```
```bash
source ~/.bashrc
```
```bash
hermes doctor
```

## 3. Le modèle
```bash
hermes model
```
Deux choix cohérents :
- **xAI (Grok)** si tu veux le vrai ton Grok : il faut une clé API xAI (`XAI_API_KEY` dans `~/.hermes/.env`).
  Choisis le modèle dans la liste proposée : xAI a retiré d'anciens modèles en mai 2026, ne recopie pas un nom vu ailleurs.
- **Anthropic (Claude)** pour la fiabilité sur les fichiers et le plan : clé API dans `ANTHROPIC_API_KEY`.
  La personnalité « à la Grok » vient de `SOUL.md`, elle fonctionne avec les deux.

Les clés se saisissent dans le terminal du VPS, jamais dans un chat.

## 4. Telegram
1. Sur Telegram, écris à `@BotFather`, envoie `/newbot`, choisis un nom et un identifiant qui finit par `bot`. Garde le jeton.
2. Écris à `@userinfobot` pour connaître ton identifiant numérique.
3. Sur le VPS :
```bash
hermes gateway setup
```
   Donne le jeton et ton identifiant. `TELEGRAM_ALLOWED_USERS` doit contenir **uniquement** ton identifiant :
   sans ça, n'importe qui pourrait parler à ton agent.

## 5. Le coach
```bash
git clone https://github.com/robinpailhes01-oss/SPORT-HERMES.git ~/coach
```
```bash
cd ~/coach && git checkout claude/brave-maxwell-i7t283 && bash coach/install.sh
```
Le dépôt est privé : GitHub te demandera de t'authentifier (jeton d'accès personnel ou clé SSH de déploiement).

Dépose ensuite tes CSV WHOOP dans `~/coach/public/data/` (ils ne sont pas dans le dépôt).

## 6. Le lancer en service
Hermes lit `AGENTS.md` dans le dossier où il démarre : il doit donc tourner depuis `~/coach`.
```bash
cd ~/coach && hermes gateway install
```
```bash
hermes gateway start
```
```bash
hermes gateway status
```
Sur Telegram, envoie `/sethome` à ton bot : c'est là qu'arriveront les messages automatiques.

## 7. Les rendez-vous
Envoie à Hermès, une par une, les phrases de [`CRON.md`](./CRON.md).

## 8. Vérifier
Écris-lui : « Je fais quoi aujourd'hui ? ». Il doit citer une séance de `plan.json` avec ses 3 blocs.
S'il répond dans le vide, il ne tourne pas depuis `~/coach`.

## Ce que cette V1 ne fait pas
- **WHOOP en direct** : il lit le dernier export CSV. La connexion à l'API WHOOP (jeton, webhook sur le port 8644) est l'étape suivante.
- **Mettre à jour l'app web** : il modifie `plan.json` sur le VPS ; l'app publiée ne change que quand elle est republiée.
- **Tes charges** : il te les demande après la séance et les note dans `coach/log/`.

## Sécurité
- Le bot peut lire et écrire dans `~/coach` et lancer des commandes sur le VPS. Ne mets rien d'autre de sensible sur cette machine.
- La page Sécurité de la doc Hermes (validation des commandes du terminal) n'a pas été relue ici : lis-la avant d'ouvrir d'autres accès.
