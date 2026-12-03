# Installer ton coach Hermès (app sur Vercel, coach sur un VPS)

Compte 1 h 15 en tout, en plusieurs fois si besoin. Les commandes Hermes viennent de la documentation
officielle (hermes-agent.nousresearch.com/docs), relue le 3 décembre 2026.

## Comment les pièces s'articulent

```
Toi ──Telegram──▶ Coach Hermès (VPS) ──modifie plan.json──▶ GitHub ──▶ Vercel ──▶ ton app
```

- Le coach vit sur le VPS : il répond sur Telegram et envoie les rappels.
- Quand il modifie ton plan, il l'envoie sur GitHub (`git push`). Vercel redéploie l'app tout seul en environ une minute.
- Tu recharges la page : la séance modifiée apparaît. Aucun serveur web à gérer sur le VPS.

## Étape 1. Passer le dépôt GitHub en privé (2 min, à faire en premier)

Le dépôt est **public** aujourd'hui : ton profil (âge, taille, poids, horaires) et ton plan y sont lisibles par tout le monde.
Tes exports WHOOP ne sont pas dedans.

1. Ouvre le dépôt sur GitHub, puis Settings.
2. En bas de General, dans « Danger Zone », choisis « Change repository visibility », puis « Make private ».
3. Vercel continue de fonctionner. Si GitHub ou Vercel se plaint de l'accès, reconnecte le dépôt dans Vercel (Settings, Git).

## Étape 2. Le VPS

- N'importe quel petit VPS Linux (Ubuntu 24.04) suffit : Hermes n'héberge pas le modèle, il l'appelle.
  La doc ne donne pas de configuration minimale ; un VPS d'entrée de gamme (2 Go de RAM) convient pour un seul utilisateur.
- Connecte-toi en SSH, avec un utilisateur non-root.

## Étape 3. Hermes

```bash
curl -fsSL https://hermes-agent.nousresearch.com/install.sh | bash
```
```bash
source ~/.bashrc
```
```bash
hermes doctor
```

## Étape 4. Le modèle (Claude, avec tes crédits Anthropic)

```bash
hermes model
```
- Choisis **Anthropic**, crée une clé sur console.anthropic.com et colle-la quand Hermes la demande (elle est rangée dans `~/.hermes/.env`).
- Prends un modèle Sonnet dans la liste : assez fin pour modifier ton plan sans le casser, et bien moins cher qu'un Opus.
- Ne colle jamais la clé dans un chat.

## Étape 5. Telegram

1. Sur Telegram, écris à `@BotFather`, envoie `/newbot`, choisis un nom et un identifiant qui finit par `bot`. Garde le jeton.
2. Écris à `@userinfobot` pour connaître ton identifiant numérique.
3. Sur le VPS :
```bash
hermes gateway setup
```
   Donne le jeton et ton identifiant. `TELEGRAM_ALLOWED_USERS` doit contenir **uniquement** ton identifiant : sans ça, n'importe qui pourrait parler à ton agent.

## Étape 6. Donner au coach le droit d'écrire sur GitHub

Une clé réservée à ce seul dépôt, plus sûre qu'un mot de passe ou un jeton large.

```bash
ssh-keygen -t ed25519 -f ~/.ssh/coach_deploy -N "" -C "coach-hermes"
```
```bash
cat ~/.ssh/coach_deploy.pub
```
Copie la ligne affichée. Sur GitHub : dépôt, Settings, **Deploy keys**, **Add deploy key**. Colle la clé et **coche « Allow write access »**.

```bash
printf 'Host github-coach\n  HostName github.com\n  User git\n  IdentityFile ~/.ssh/coach_deploy\n  IdentitiesOnly yes\n' >> ~/.ssh/config
```
```bash
git clone git@github-coach:robinpailhes01-oss/SPORT-HERMES.git ~/coach
```
```bash
cd ~/coach && git checkout claude/brave-maxwell-i7t283 && git config user.name "Coach Hermès" && git config user.email "coach@localhost"
```

## Étape 7. Installer le coach et le lancer

```bash
cd ~/coach && bash coach/install.sh
```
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

## Étape 8. Les rendez-vous

Envoie à Hermès, une par une, les phrases de [`CRON.md`](./CRON.md).

## Étape 9. Vérifier

1. Écris-lui : « Je fais quoi aujourd'hui ? ». Il doit citer une séance de `plan.json` avec ses 3 blocs.
2. Écris : « Séance jambes faite ». Il doit la marquer dans `plan.json` et faire un `git push`.
3. Regarde dans Vercel (onglet Deployments) : un déploiement doit démarrer, puis l'app affiche la séance cochée.

S'il répond dans le vide, il ne tourne pas depuis `~/coach`. S'il ne pousse pas, vérifie que la clé de déploiement a bien l'accès en écriture.

## Tes données WHOOP dans l'app

Tes CSV ne sont **pas** dans le dépôt (ils sont dans `.gitignore`), donc l'app sur Vercel affiche aujourd'hui les données de **démonstration** pour WHOOP. Deux options :
- **A. Les ajouter au dépôt** (après l'étape 1, dépôt privé). L'app affiche alors tes vraies données. L'accès à l'app reste protégé par ta connexion Vercel, qui est active sur ton projet. Ne retire jamais cette protection et n'ajoute pas de domaine public sans me prévenir.
- **B. Les garder sur le VPS seulement.** Le coach les lit et t'en parle sur Telegram, mais l'app n'affiche pas ta récup réelle.

## Ce que cette version ne fait pas
- **WHOOP en direct** : le coach lit le dernier export CSV. La connexion à l'API WHOOP est l'étape suivante.
- **Voir tes cases cochées dans l'app** : elles restent dans ton navigateur. Dis « séance faite » sur Telegram : il la marque dans `plan.json` et l'app l'affiche cochée.
- **Tes charges et tes pesées** : il te les demande et les note dans `coach/log/`.

## Sécurité
- Le bot peut lire et écrire dans `~/coach` et lancer des commandes sur le VPS. Ne mets rien d'autre de sensible sur cette machine.
- La page Sécurité de la doc Hermes (validation des commandes du terminal) n'a pas été relue ici : lis-la avant d'ouvrir d'autres accès.
