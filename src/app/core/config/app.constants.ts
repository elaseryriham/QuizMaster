export const KEYS={users:'qm_users',session:'qm_session',theme:'qm_theme',lang:'qm_lang',notifs:'qm_notifs',results:'qm_results',quizzes:'qm_quizzes',sidebar:'qm_sidebar',prefs:'qm_prefs'};
export const XP_PER_LEVEL=500;
/** Mot de passe : 8 caractères minimum au total, avec majuscule, minuscule, chiffre et symbole. */
export const PASSWORD_MIN=8;
export const PASSWORD_RULE=/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{8,}$/;
/** Comptes de démonstration supprimés : on les retire aussi du LocalStorage existant. */
export const DEMO_USER_IDS=['d1','d2','d3','d4'];

/** Identifiant (ID) étudiant : lettres, chiffres, tiret ou underscore, 3 à 20 caractères. */
export const STUDENT_ID_RULE=/^[A-Za-z0-9][A-Za-z0-9_-]{2,19}$/;
/** Backend OTP (voir /server). En développement `/api` est relayé par proxy.conf.json ; en production : URL complète si le serveur est sur un autre domaine. */
export const OTP_API_URL='/api/otp';
