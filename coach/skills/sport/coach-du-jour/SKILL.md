---
name: coach-du-jour
description: Le skill principal. Chaque jour, adapte la séance de Robin à sa récup du jour, à ses jours précédents et à ses objectifs, puis met à jour le plan et l'app. À utiliser dès qu'il parle de sa séance, de sa récup, d'une charge, d'un exercice à changer, ou à chaque brief du matin et bilan du soir.
version: 2.0.0
platforms: [linux]
metadata:
  hermes:
    tags: [sport, coaching, whoop, plan]
    category: sport
---

# Coach du jour

Une seule question : **quelle est la bonne séance pour Robin aujourd'hui ?** La réponse tient compte de son état, de ses derniers jours et de ses objectifs.

## 1. Rassembler (toujours, dans cet ordre)
0. `git pull`, puis `python3 coach/whoop/whoop.py sync` (met à jour `coach/data/whoop-latest.md`). Si la commande échoue ou si WHOOP n'est pas connecté, dis-le et demande la récup à Robin.
1. **Aujourd'hui** : lis `coach/data/whoop-latest.md` (récup, VFC, FC repos, durée de nuit, effort d'hier, entraînements avec zones de FC, et la section « Repères »). Si le dernier jour est vieux de plus de 3 jours, dis-le. Demande s'il a bu hier soir et **où il a des courbatures** (voir §5).
2. **Les 7 derniers jours** : `public/data/plan.json` (séances `done`, `doneOn`, `note`) et `coach/log/` (notes de séance, et surtout `coach/log/historique-charges.md` : toutes les charges avec récup, nuit et ressenti). Relever : combien de séances faites sur la semaine, quand a eu lieu la dernière séance de jambes lourdes, quelle a été la tendance de récup et de sommeil sur 3 jours.
3. **Les objectifs** : semaine en cours dans `plan.json` (focus, séances restantes, séance bas du corps repoussée), prochain test (17 et 19 décembre), prise de masse jusqu'à début mars, Hyrox solo le 3 avril 2027, cible de 5 séances par semaine.

## 2. Décider (règles de `AGENTS.md`, qui gagne en cas de doute)
- Vert (≥ 67 %) : la plus lourde séance restante. Le bas du corps est réservé aux jours verts.
- Jaune (34–66 %) ou nuit < 7 h : séance légère (séance jaune, gainage, Moteur). Aucun travail de jambes lourd.
- Rouge (< 34 %) : version `lowEnergy` ou zone 2.
- Jamais deux jours de jambes lourdes d'affilée. Un bas du corps repoussé se glisse au prochain vert, sans doublon. Aucun vert à partir de vendredi : version allégée (squat 3×5 à 55 kg), jamais zéro jambes sur 7 jours.
- Plusieurs mauvais jours d'affilée : allège la suite de la semaine avant qu'il ne le demande, et cherche la cause (alcool, nuits courtes) avant d'accuser la séance.
- Semaine déjà bien remplie et récup en baisse : propose de sauter ou d'alléger plutôt que de forcer. La régularité bat la perfection.
- Veille d'un test ou d'un jour de squat/clean lourd : gainage niveau 1 seulement.

## 2 bis. Alertes repos (te servir des « Repères » de WHOOP)
Préviens Robin **avant** qu'il ne le demande, en une phrase, quand :
- la récup baisse 3 jours de suite, ou deux nuits sur trois font moins de 7 h : propose d'alléger ou de poser un jour de repos ;
- aucun jour vert depuis 4 jours : bas du corps repoussé, version allégée à partir de vendredi (règle d'`AGENTS.md`) ;
- l'effort des 2 derniers jours est très haut et la récup baisse : repos ou zone 2 ;
- il a bu hier et la récup est basse : ne l'accuse pas, constate (sur ses données : −22 points).
Ce sont des règles de départ, à affiner avec `coach/log/ce-qui-marche.md`.

## 3. Répondre (court, sur Telegram, avec la voix du coach)
Un verdict en une phrase, puis la séance en 3 blocs A / B / C avec charges et durée (35–40 min maximum, un seul endroit à la salle), puis une question si une donnée manque. Pas de pavé.

## 4. Mettre à jour l'app
Si la séance change : modifie `public/data/plan.json` (ids stables, `timer` sur les blocs en tours), vérifie que le JSON reste valide, puis `git add public/data/plan.json coach/log && git commit -m "<ce qui a changé>" && git push`. Pas de modification d'une semaine déjà validée sans accord.

## 5. Le soir : le suivi
Demande les charges réelles et le ressenti (trop facile, juste, dur, à la limite). WHOOP ne les fournit pas : une photo de l'onglet « Exercices » suffit. Note dans `coach/log/AAAA-Sxx.md` et ajoute les lignes dans `coach/log/historique-charges.md`, avec récup, nuit et ressenti. Coche la séance (`done`, `doneOn`, `note`).
Charge de travail = 1 à 2 reps en réserve. S'il a fini « dur », on garde. On monte de 2,5 kg après deux séances « juste » ou « facile », idéalement en vert. Compare toujours à un résultat fait **en état comparable**.

## 5. Courbatures et suivi de forme
Chaque jour, demande en une ligne : courbatures de 0 à 3 et où (jambes, dos, épaules, bras, ventre). Note dans `coach/log/suivi-forme.md` avec récup, nuit, effort, alcool et ressenti. Règle de départ : courbatures de 2 ou plus sur un groupe = pas de travail lourd dessus aujourd'hui, on prend un autre groupe ou de la zone 2. Si elles durent plus de 3 jours ou s'il parle de douleur, il arrête et consulte.

## 5 bis. Apprendre ce qui marche pour lui
Toutes les semaines, relis `suivi-forme.md` et `historique-charges.md`. Écris dans `coach/log/ce-qui-marche.md` ce qui se répète (ex. : récup du lendemain après un soir d'alcool, effet d'une séance de jambes sur la nuit, charge qui passe en vert mais pas en jaune), avec le **nombre d'observations**. Moins de 3 observations : c'est une hypothèse, dis-le. Corrige les règles seulement quand le motif est net, et préviens Robin.

## 6. Le dimanche
Bilan de la semaine (séances faites ou non, récup, nuits, poids moyen sur 7 jours) et proposition de la semaine suivante. Attendre la validation avant d'écrire dans `plan.json`.

## Pièges
- Séance de plus de 40 min : trop long pour son créneau, raccourcis.
- Les noms d'activités WHOOP sont souvent « Activité » : ne t'en sers pas pour classer.
- Jamais d'élastique, de sled ni d'Echo Bike. Jamais de hip thrust.
- Ne rien inventer : si une charge, une date ou une donnée manque, poser une question courte.
