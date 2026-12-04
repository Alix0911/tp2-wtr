# TP2 WTR : sondages en direct

Dépôt Git : https://github.com/Alix0911/tp2-wtr

## Lancement

```bash
docker compose up --build -d
```

- Page participant : http://localhost:3000
- Page animateur : http://localhost:3000/admin.html
- Serveur socket.io : http://localhost:3001
- Token de test de l'animateur : `test-anim`


Les salles sont `Salle 1`, `Salle 2` et `Salle 3`.


## Événements socket.io

Sens : C → S = du client vers le serveur, S → C = du serveur vers le client.

Les demandes du client reçoivent une réponse directe (acknowledgement) :
`{ "ok": true }` ou `{ "ok": false, "error": "raison" }`.

### Participants : namespace `/`

Connexion : `io("http://localhost:3001", { auth: { pseudo } })`.
Si le pseudo est absent, vide ou déjà pris par un participant connecté, la connexion est refusée.
Le navigateur reçoit `connect_error` avec la raison : `Pseudo manquant` ou `Pseudo déjà pris`.

| Événement | Sens | Données | Réponse / effet |
|---|---|---|---|
| `rooms` | S → C | `string[]` : liste des salles | envoyé à la connexion |
| `join-room` | C → S | `room: string` | entre dans la salle et quitte l'ancienne. Refus : `Salle inconnue` |
| `presence` | S → C | `{ room: string, pseudos: string[] }` | envoyé aux membres de la salle à chaque arrivée, départ ou déconnexion |
| `poll` | S → C | `{ poll: Poll, results: { [choix]: nombre } }` | envoyé à la salle à l'ouverture, à chaque vote et à la clôture, et à l'arrivant avec le dernier sondage de la salle |
| `vote` | C → S | `{ pollId: number, choice: string }` | refus : `Sondage inconnu`, `Sondage clos`, `Vous n'êtes pas dans la salle de ce sondage`, `Choix inconnu`, `Vous avez déjà voté` |

### Animateur : namespace `/admin`

Connexion : `io("http://localhost:3001/admin", { auth: { token } })`.
Si le token est faux, le navigateur reçoit `connect_error` avec la raison : `Token invalide`.

| Événement | Sens | Données | Réponse / effet |
|---|---|---|---|
| `rooms` | S → C | `string[]` : liste des salles | envoyé à la connexion |
| `poll` | S → C | `{ poll: Poll, results: { [choix]: nombre } }` | état de tous les sondages à la connexion, puis à chaque ouverture, vote et clôture |
| `open-poll` | C → S | `{ room: string, question: string, choices: string[] }` | ouvre un sondage. Refus : `Salle inconnue`, `Question vide`, `Il faut entre 2 et 4 choix`, `Un choix est vide ou invalide`, `Deux choix sont identiques`, `Un sondage est déjà ouvert dans cette salle` |
| `close-poll` | C → S | `room: string` | clôt le sondage et envoie les résultats finaux à la salle. Refus : `Aucun sondage ouvert dans cette salle` |

Les participants ne peuvent pas utiliser `open-poll` ni `close-poll`, car ces événements
n'existent que dans le namespace `/admin`.

## Exigences

- [x] F1 : pseudo vérifié à la connexion, refus affiché
- [x] F2 : 3 salles, une seule salle à la fois
- [x] F3 : liste des présents à jour
- [x] F4 : espace animateur protégé par token
- [x] F5 : ouverture d'un sondage avec confirmation ou refus
- [x] F6 : clôture et résultats finaux
- [x] F7 : sondage reçu à l'ouverture et à l'arrivée dans la salle
- [x] F8 : vote validé par le serveur, avec réponse directe
- [x] F9 : résultats en direct pour la salle et l'animateur seulement
- [x] F10 : un vote par pseudo et par sondage, même après une reconnexion

## Bonus

- [ ] B1 : retour automatique après une coupure réseau
- [ ] B2 : durée du sondage et clôture automatique
- [x] B3 : présents et votants par salle pour l'animateur
- [ ] B4 : message privé à un participant