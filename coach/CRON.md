# Rendez-vous automatiques

À créer une fois le gateway Telegram lancé, en écrivant ces phrases à Hermès (il utilise son outil de tâches planifiées) ou avec `hermes cron create`. Les horaires sont calés sur un réveil vers 10h30.

1. **Le brief du matin** — « Tous les jours à 11h, envoie-moi sur Telegram la séance conseillée du jour d'après plan.json, en 5 lignes maximum, et demande-moi ma récup WHOOP. »
2. **Le rappel d'avant séance** — « Du lundi au samedi à 18h, si je n'ai pas encore fait de séance aujourd'hui, rappelle-moi laquelle est prévue, en une phrase. »
3. **Le bilan du soir** — « Tous les jours à 21h, demande-moi en une phrase comment s'est passée la séance et ce que j'ai mangé de notable, puis note-le dans coach/log. »
4. **La semaine suivante** — « Chaque dimanche à 12h, propose-moi les 5 séances de la semaine suivante à partir de la trame de plan.json, des notes de coach/log et de mes derniers résultats. Attends ma validation avant d'écrire dans plan.json. »
5. **La pesée** — « Les lundi, mercredi et vendredi à 10h45, rappelle-moi de me peser. »

Garde-les peu nombreux : trop de messages et tu couperas les notifications.

## Avec WHOOP connecté (à ajouter ensuite)
6. **La synchro** — « Toutes les 3 heures, lance `python3 coach/whoop/whoop.py sync` dans ~/coach. »
7. **Le brief dès que la récup est là** — « Tous les jours entre 10h et 13h, dès que `coach/data/whoop-latest.md` montre la récup du jour, envoie-moi sur Telegram la séance adaptée (récup, nuit, 7 derniers jours, objectifs) en 5 lignes. »
8. **L'alerte repos** — « Chaque soir à 21h, si les Repères de whoop-latest.md montrent une récup en baisse 3 jours ou 2 nuits courtes, préviens-moi en une phrase. »
