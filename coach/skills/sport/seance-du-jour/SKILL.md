---
name: seance-du-jour
description: Choisir, adapter ou remplacer la séance de Robin pour aujourd'hui, et faire le bilan après. À utiliser dès qu'il parle de sa séance, de sa récup, d'un exercice à changer ou d'une charge.
version: 1.0.0
platforms: [linux]
metadata:
  hermes:
    tags: [sport, coaching]
    category: sport
---

# Séance du jour

## Quand l'utiliser
- « Je fais quoi aujourd'hui ? », « ma récup est à X % », « change-moi cet exercice », « j'ai fait ma séance ».

## Procédure
1. Lis `public/data/plan.json` et trouve la semaine qui contient la date du jour. Repère les séances non faites.
2. Demande ou lis la récup du jour (dernier cycle de `public/data/physiological_cycles.csv`, s'il date d'aujourd'hui). Demande aussi ce qu'il a fait la veille s'il ne l'a pas dit.
3. Choisis la séance : vert → la plus lourde restante ; jaune → séance légère (séance jaune, séance gainage (AGENTS.md) ou Moteur), jamais de jambes lourdes ; le bas du corps est réservé aux jours verts ; rouge → la version `lowEnergy` ou la séance Moteur. Jamais deux jours de jambes lourdes à la suite.
4. Donne la séance en 3 blocs (A, B, C) avec les charges, en un message court. Le bloc B est un circuit : 3 exercices enchaînés, 90 s de repos à la fin du tour, 3 tours, au même endroit.
5. S'il veut changer un exercice : propose un remplaçant qui travaille le même muscle, avec le matériel de sa salle, sans mobiliser une station de plus. Mets à jour `plan.json`.
6. Après la séance : demande les charges réelles série par série et le ressenti (trop facile, juste, dur). Note-les dans `coach/log/AAAA-Sxx.md` avec sa récup et sa nuit du jour. Monte de 2,5 kg seulement après deux séances « juste » ou « facile », idéalement en vert ; s'il a fini « dur », garde la charge. WHOOP ne fournit pas ces données : une photo de l'onglet « Exercices » suffit.

## Pièges
- Séance de plus de 40 min : c'est trop pour son créneau, raccourcis.
- Ne te fie pas au nom des activités WHOOP : presque la moitié sont notées « Activité » sans type.
- Récup basse le lendemain : vérifie d'abord l'alcool et la durée de la nuit avant d'accuser la séance.

## Vérification
- La séance tient en 35 min, n'utilise que son matériel, et `plan.json` reste valide (ids inchangés).
