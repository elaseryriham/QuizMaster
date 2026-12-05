/**
 * EmailJS (envoi d'e-mails sans serveur). Le template « One-Time Password » utilise les variables {{email}} et {{passcode}}.
 * La Public Key EmailJS est faite pour être publique (elle ne permet que d'envoyer via votre template).
 */

export const EMAILJS = {
  serviceId: 'service_fw1ph8k',
  templateId: 'template_1lywprc',
  publicKey: 'KDpvHWHa_ZoaxRwD8'
};

/** Adresse officielle de la plateforme : adresse de contact / de réponse des e-mails de vérification. */
export const PLATFORM_EMAIL='quizmaster.plateforme@gmail.com';
/** Règles des codes OTP (le code est valable 15 minutes ; renvois limités). */
export const OTP={
 ttlMs:15*60*1000,        // durée de validité d'un code
 cooldownMs:60*1000,      // délai minimum entre deux envois pour la même adresse
 windowMs:15*60*1000,     // fenêtre de comptage des envois
 maxPerEmail:5,           // envois max par adresse dans la fenêtre
 maxGlobal:10,            // envois max (toutes adresses confondues) dans la fenêtre, pour ce navigateur
 maxTries:5               // essais de saisie max par code
};
