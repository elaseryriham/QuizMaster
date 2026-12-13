# QuizMaster
Plateforme de quiz Angular 21 (Signals, Reactive Forms, routes lazy, JSON + LocalStorage) pour **étudiants** et **professeurs**.

## Installation
    npm install
    npm start          # http://localhost:4200
    npm run build      # build de production
    npm run server:install && npm run server   # backend OTP (voir plus bas) — nécessaire pour l'inscription et la récupération professeur

## Rôles
| | Professeur | Étudiant |
|---|---|---|
| Accès | Compte (Connexion / Inscription) + mot de passe + **OTP** | Formulaire : nom, prénom, e-mail, ID — **ni mot de passe, ni OTP** |
| Vérification OTP | Code envoyé par e-mail | — |
| Espace dédié | **Espace professeur** : liste des étudiants, profil, quiz faits, résultats, réponses détaillées | Dashboard, quiz, classement… |

- Un étudiant déjà venu retrouve son compte en saisissant le **même e-mail ET le même ID**. Un e-mail ou un ID déjà pris par quelqu'un d'autre est refusé (et ceux d'un professeur sont réservés).
- Les comptes créés avant cette version sont considérés comme des comptes **professeur**.
- L'ID est affiché dans la barre de navigation (en haut). Le classement liste les **étudiants** (prénom + nom saisis à l'accès).

## Paramètres (une seule rubrique de la sidebar)
Profil · Paramètres du compte (thème, langue, notifications, mot de passe pour les professeurs) · Déconnexion · Suppression du compte. L'ancienne route `/profil` redirige vers `/parametres`.

## Authentification professeur : OTP par e-mail
À l'inscription et lors du « mot de passe oublié », le professeur reçoit un code à 6 chiffres **par e-mail**. L'espace étudiant n'est pas concerné.

- **Inscription** : nom complet, e-mail, mot de passe + confirmation. Le compte n'est créé qu'après validation du code. Un ID `PRF-xxxxxx` est généré automatiquement (affiché dans la barre de navigation).
- **Mot de passe oublié** : e-mail du compte → code → nouveau mot de passe. Même écran que le compte existe ou non (aucune fuite d'information).
- **Règles** (modifiables dans `server/.env`) : code valable 10 min, 5 essais, 60 s entre deux envois (bouton « Renvoyer le code »), 5 envois / 15 min par adresse, plafond quotidien global, limitation par IP.
- **Sécurité** : le code est généré, haché (HMAC-SHA256), vérifié et expiré **uniquement par le backend**. Le navigateur ne le connaît jamais ; aucune clé n'est dans Angular. Après un code correct, le serveur délivre une preuve à usage unique (liée à l'adresse vérifiée) que l'application « consomme » pour créer le compte / changer le mot de passe.
- Si EmailJS n'est pas configuré ou si le backend est arrêté, l'inscription est bloquée avec un message clair. **Rien n'est simulé.**

### Backend (`server/`, Node.js + Express + EmailJS)
    npm install && npm run server:install     # une fois
    cp server/.env.example server/.env        # puis renseigner EmailJS
    npm run server                            # http://localhost:3000 — `npm start` relaie /api via proxy.conf.json
    npm run server:test                       # 14 tests automatisés (appel EmailJS intercepté)

Variables EmailJS (`server/.env`) : `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY`. Dans EmailJS : *Account → Security* → activer **« Allow EmailJS API for non-browser applications »** et récupérer la **Private Key** (*Account → API keys*). Le template utilise `{{email}}`, `{{passcode}}`, `{{time}}`.

Production : déployer `server/` en HTTPS, ajouter l'URL du site dans `ALLOWED_ORIGINS`, `TRUST_PROXY=1` derrière un proxy, et pointer `OTP_API_URL` (`src/app/core/config/app.constants.ts`) vers le backend si le domaine diffère. Les codes sont en mémoire : pour plusieurs instances, remplacer `OtpStore` par un store partagé (Redis).

## Passage d'un quiz
Dès qu'une réponse est choisie, elle est enregistrée puis le quiz passe seul à la question suivante (fondu), sans bouton « Suivant » et sans correction. Les clics suivants sont bloqués pendant l'enchaînement. « Passer » laisse une question sans réponse. La correction (vert = juste, rouge = faux, bonne réponse affichée), le score et le pourcentage apparaissent à la fin, sur la page de résultats.

## Import / Export des quiz
- **Export** : inchangé (JSON, PDF, Word).
- **Import** : **JSON (.json) uniquement**, 5 Mo max. Le fichier est contrôlé avant l'import : JSON valide, structure (titre, catégorie, ≥ 1 question, exactement 4 choix distincts, une seule bonne réponse, difficulté/durée/points valides). Les quiz invalides sont ignorés avec la raison affichée. Astuce : exportez un quiz en JSON pour obtenir le modèle.

## Contenu des quiz
Catégories générales (Culture générale, Histoire, Géographie, Sciences, Mathématiques, Littérature et langues, Arts et musique, Sports) + les catégories informatiques d'origine. Ajoutez des quiz dans `src/assets/data/quizzes.json` (+ `cat.<nom>` / `catd.<nom>` dans `src/assets/i18n/*.json` pour une nouvelle catégorie).

## Limites
- Pas de backend de données : comptes, résultats et quiz sont dans le **LocalStorage du navigateur**. L'espace professeur ne voit donc que les étudiants ayant utilisé **le même navigateur / appareil**. Un suivi multi-appareils demande une base de données et une API.
- Étudiants sans mot de passe : toute personne connaissant l'e-mail **et** l'ID d'un étudiant peut ouvrir son espace.
- Mots de passe en base64 dans le LocalStorage (démo, NON sécurisé). Les comptes restent dans le navigateur : le backend garantit l'authenticité et l'usage unique du code OTP, mais ne stocke pas les comptes (pour une vraie sécurité multi-appareils, il faudrait une base de données côté serveur).
- Live Quiz synchronisé via LocalStorage (même navigateur uniquement).
- MasterQuiz AI (assistant IA) a été supprimé.
