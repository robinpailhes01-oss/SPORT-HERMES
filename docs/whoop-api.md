# API WHOOP : ce qu'elle permet (documentation lue le 4 décembre 2026)

Sources : developer.whoop.com (API, webhooks, OAuth, app approval, rate limiting, changelog).

## Ce qu'on peut lire
- **Cycles** (`GET /v2/cycle`, scope `read:cycles`), **récupération** (`/v2/recovery`, `read:recovery`), **sommeil** (`/v2/activity/sleep`, `read:sleep`), **entraînements** (`/v2/activity/workout`, `read:workout`), profil et mesures corporelles.
- Un entraînement contient : `sport_name`, début et fin, et un `score` avec `strain`, FC moyenne et max, kilojoules, durée par zone de FC, distance et dénivelé.
- **Pas de séries, reps, kilos ni exercices.** Une séance « Strength Trainer » n'est qu'un entraînement avec un nom de sport (changelog du 1er mai 2024 : « available via the /workout endpoint »).

## Webhooks
- Événements : `workout.updated`, `workout.deleted`, `sleep.updated`, `sleep.deleted`, `recovery.updated`, `recovery.deleted`.
- Le message contient seulement des identifiants : il faut ensuite appeler l'API pour lire la donnée.
- Signature : en-têtes `X-WHOOP-Signature` et `X-WHOOP-Signature-Timestamp`, HMAC-SHA256 du timestamp suivi du corps brut avec le secret de l'app. Cinq nouvelles tentatives en une heure en cas d'échec.

## Pour un usage personnel
- Créer une app dans le tableau de bord développeur WHOOP (équipe d'abord, 5 apps maximum). Une adresse de redirection est obligatoire.
- Le niveau « Sandbox » (10 membres) suffit pour toi seul, sans demande.
- Limites : 100 requêtes par minute, 10 000 par jour.
- Pour garder la connexion, demander le scope `offline` : les jetons de rafraîchissement tournent (le nouveau remplace l'ancien) et le serveur doit donc sauvegarder chaque nouveau jeton.
- Le secret de l'app ne doit vivre que côté serveur (VPS).

## Conséquence pour le coach
- Il peut lire récup, sommeil, effort et entraînements automatiquement, mais **les charges doivent venir de Robin** (message ou photo de l'onglet « Exercices »).
- Non vérifié : si l'export « mes données » de WHOOP contient un jour le détail des exercices (le tien ne l'a pas).
