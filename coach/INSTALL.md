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
Choisis **Anthropic** : tu as déjà des crédits API.
- Crée une clé sur console.anthropic.com, puis colle-la quand `hermes model` la demande (elle est rangée dans `~/.hermes/.env` sous `ANTHROPIC_API_KEY`).
- Prends un modèle Sonnet dans la liste proposée : assez fin pour modifier ton plan sans le casser, et nettement moins cher qu'un Opus pour des messages quotidiens.
- Le ton « à la Grok » vient de `SOUL.md`, pas du modèle.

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

## 9. Ton app sur le VPS (pour que le coach la mette à jour)
L'app lit `plan.json` à chaque ouverture. Si elle est servie depuis le VPS, toute modification du coach apparaît dès que tu recharges la page.

```bash
cd ~/coach && npm install && npm run build
```
```bash
sudo apt install -y caddy
```
```bash
caddy hash-password
```
Copie le résultat, puis remplace le contenu de `/etc/caddy/Caddyfile` (adapte `TON_DOMAINE`, `TON_UTILISATEUR` et le mot de passe chiffré) :
```
TON_DOMAINE {
	basic_auth {
		robin MOT_DE_PASSE_CHIFFRE
	}
	# les données sont lues en direct dans le dépôt : pas besoin de reconstruire l'app
	handle /data/* {
		root * /home/TON_UTILISATEUR/coach/public
		file_server
	}
	handle {
		root * /home/TON_UTILISATEUR/coach/dist
		file_server
	}
}
```
```bash
sudo systemctl reload caddy
```
- Avec un nom de domaine pointé sur le VPS, Caddy active le HTTPS tout seul. Sans domaine, n'expose pas l'app : le mot de passe et tes données de santé passeraient en clair.
- Cette partie n'a pas été testée sur un vrai serveur : si Caddy refuse le fichier, envoie-moi le message d'erreur.

## Ce que cette V1 ne fait pas
- **WHOOP en direct** : il lit le dernier export CSV. La connexion à l'API WHOOP est l'étape suivante.
- **Voir tes cases cochées** : elles restent dans ton navigateur. Dis-lui « séance faite » sur Telegram : il la marque dans `plan.json` et l'app l'affiche cochée.
- **Tes charges et tes pesées** : il te les demande et les note dans `coach/log/`.

## Sécurité
- Le bot peut lire et écrire dans `~/coach` et lancer des commandes sur le VPS. Ne mets rien d'autre de sensible sur cette machine.
- La page Sécurité de la doc Hermes (validation des commandes du terminal) n'a pas été relue ici : lis-la avant d'ouvrir d'autres accès.
