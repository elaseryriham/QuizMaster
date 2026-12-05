# QuizMaster
Frontend-only Angular 21 quiz platform (Signals, Reactive Forms, lazy routes, JSON + LocalStorage).

## Install & run
    npm install
    npm start          # http://localhost:4200
    npm run build      # production build


## How to test
1. Register (duplicates + weak passwords are rejected). There are no demo accounts anymore: the leaderboard only lists real registered users who have played.
2. Catalogue → search/filter/sort → start a quiz. Switch browser tab mid-quiz: question is marked wrong and locked.
3. Results → XP, streak, badges; Dashboard, Leaderboard, Rewards, Statistics, History update.
4. Create a quiz (FormArray), then Export/Import JSON.
5. "Campus Network Lab" quiz tests geolocation (allow, deny, or be >1500 km from Rabat).
6. Live Quiz: create a game code, share it, and others enter it (no fake players). Works between tabs/windows of the same browser.
7. QuizMaster AI: use the suggested questions after completing a few quizzes.
8. Settings: theme, language (AR = RTL), change password, delete account.

## Simulated / limits
- Live Quiz: synchronised through LocalStorage (same browser only). Real multi-device play needs a backend (WebSocket/Firebase) — only `live-quiz.service.ts` has to change.
- AI: tutor for the quizzes you have finished, powered by OpenAI through the small backend in `server/` (see « Tuteur IA » below).
- Passwords are only base64-encoded in LocalStorage (demo, NOT secure).
- Data: 13 quizzes with 2–4 questions each (not 25); add more in src/assets/data/quizzes.json.
- Notification preferences are stored but only partly applied; sounds are not implemented.
- Shared components (navbar, timer, etc.) and separate sub-components from the original tree are folded into feature components; their folders are empty.
- Not browser-tested; compiles with `ng build`.


## Changes of this version
- Notifications: clear full-sentence messages, bigger text, delete one / all.
- History: delete one / all results, "Back to history" button on a result.
- Passwords: 8+ chars (upper, lower, digit, symbol), an eye button on EACH field, copy/cut/paste/drag/context-menu disabled (paste stays allowed on the login field for password managers).
- Sign up: form → 6-digit code e-mailed (EmailJS) → the account is only created once the code is validated. Forgot password: e-mail → 6-digit code (15 min, 5 tries) → new password → automatic login → Dashboard. See « Vérification par e-mail (OTP) » below.
- Export: JSON / PDF / Word, one or several quizzes, or only the quizzes you took. PDF = browser print dialog ("Save as PDF"); Word = `.doc` (HTML) file that Word opens.
- Import: JSON, PDF (pdf.js), Word `.docx`, TXT/MD. Questions/answers are detected by **rules (regex), not by a real AI model** — see `core/utils/quiz-text-parser.ts`. Choose which detected quizzes to import.
- Quiz rules: exactly 4 choices per question; no "previous" button; leaving the tab/window or timeout moves to the next question (last question = automatic submit).
- New "My quizzes" tab (delete one, several or all), collapsible sidebar (state remembered), 10 new badges.
- Language: quizzes, questions, answers, explanations, categories, difficulty levels and AI chat follow the selected language (FR complete; AR: titles, explanations, categories, difficulty, UI — question/answer wording stays in English).

Run `npm install` (new dependency: `pdfjs-dist`) then `npm start`.

## Vérification par e-mail (OTP) avec EmailJS
Identifiants déjà renseignés dans `src/app/core/config/email.config.ts` (Service `service_fw1ph8k`, Template `template_1lywprvc`, Public Key). Le template envoie les variables **`{{email}}`** (destinataire = adresse saisie par l'utilisateur) et **`{{passcode}}`** ; sont aussi transmis `{{time}}` (heure d'expiration), `{{reply_to}}` (= quizmaster.plateforme@gmail.com) et `{{app_name}}`. Pour que l'adresse de la plateforme apparaisse comme « Reply To », renseignez `{{reply_to}}` dans le champ *Reply To* du template (dashboard EmailJS).
- Code à 6 chiffres, valable **15 min**, 5 essais max, un renvoi invalide l'ancien code.
- Renvoi : 60 s entre deux envois, 5 envois / 15 min par adresse (10 au total par navigateur) — limites mémorisées, donc non contournables en rechargeant la page.
- Inscription : aucun compte n'est créé avant la validation du code ; le compte créé porte `emailVerified: true`.
- Mot de passe oublié : le nouveau mot de passe n'est accepté qu'après validation d'un code non expiré.
- Code : `core/services/otp.service.ts` (logique), `shared/components/otp-code/` (écran de saisie partagé).
Limite : sans serveur, le code est généré et vérifié dans le navigateur (OK pour un projet de formation ; en production, faites-le côté serveur).

## Tuteur IA (OpenAI) — backend sécurisé
La clé OpenAI ne doit **jamais** être dans le frontend. Elle vit dans `server/.env` :
1. `cp server/.env.example server/.env` puis renseignez `OPENAI_API_KEY` (et éventuellement `OPENAI_MODEL`).
2. Terminal 1 : `npm run server` (Node 20.6+, aucune dépendance) → http://localhost:3000
3. Terminal 2 : `npm start` (le proxy `proxy.conf.json` redirige `/api` vers le serveur).
- Le frontend n'envoie que le contexte du quiz terminé (questions, choix, réponse de l'utilisateur, bonne réponse, correction).
- Le serveur impose le périmètre (quiz terminé uniquement), refuse les questions hors sujet, limite la taille des requêtes, le débit par IP (30 / 10 min) et les origines autorisées (`ALLOWED_ORIGINS`).
- En production : déployez `server/` (ou adaptez-le en fonction serverless), définissez `OPENAI_API_KEY` / `ALLOWED_ORIGINS` côté hébergeur et ajustez `AI_TUTOR_URL` dans `core/config/ai.config.ts`.
