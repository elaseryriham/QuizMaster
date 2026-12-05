/**
 * Adresse du backend IA (proxy OpenAI, voir dossier /server). La clé OpenAI n'est JAMAIS dans le frontend : elle reste dans le .env du serveur.
 * En développement, `ng serve` redirige /api vers http://localhost:3000 (proxy.conf.json). En production, servez /api derrière le même domaine
 * ou mettez ici l'URL complète du serveur (ex. 'https://api.mon-site.com/api/ai/tutor' + ALLOWED_ORIGINS côté serveur).
 */
export const AI_TUTOR_URL='/api/ai/tutor';
