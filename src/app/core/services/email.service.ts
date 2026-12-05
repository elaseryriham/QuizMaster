
import { Injectable, inject } from '@angular/core';
import { NotificationService } from './notification.service';
import { EMAILJS, PLATFORM_EMAIL } from '../config/email.config';

/**
 * EmailJS service
 * Envoi des codes OTP par e-mail.
 * Variables du template : {{email}}, {{passcode}}, {{time}}
 */
@Injectable({
  providedIn: 'root'
})
export class EmailService {

  private n = inject(NotificationService);

  readonly real = !!(
    EMAILJS.serviceId &&
    EMAILJS.templateId &&
    EMAILJS.publicKey
  );

  /**
   * Envoie le code OTP à l'adresse du destinataire.
   */
  async send(
    to: string,
    code: string,
    expiresAt: number
  ): Promise<boolean> {

    if (!this.real) {
      console.warn('EmailJS configuration is missing.');

      this.n.push(
        'mail.sim',
        'info',
        { email: to, code },
        20000
      );

      return true;
    }

    try {

      const time = new Date(expiresAt).toLocaleTimeString(
        [],
        {
          hour: '2-digit',
          minute: '2-digit'
        }
      );

      const payload = {
        service_id: EMAILJS.serviceId,
        template_id: EMAILJS.templateId,
        user_id: EMAILJS.publicKey,

        template_params: {
          email: to.trim().toLowerCase(),
          passcode: code,
          time: time,
          reply_to: PLATFORM_EMAIL,
          app_name: 'QuizMaster'
        }
      };

      console.log('QuizMaster: Sending OTP email...');
      console.log('Recipient:', to);

      const response = await fetch(
        'https://api.emailjs.com/api/v1.0/email/send',
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json'
          },

          body: JSON.stringify(payload)
        }
      );

      const responseText = await response.text();

      if (!response.ok) {

        console.error(
          'EmailJS Error Status:',
          response.status
        );

        console.error(
          'EmailJS Error Details:',
          responseText
        );

        throw new Error(
          `EmailJS Error ${response.status}: ${responseText}`
        );
      }

      console.log('OTP email sent successfully!');
      console.log('EmailJS response:', responseText);

      return true;

    } catch (error: unknown) {

      console.error(
        'QuizMaster OTP Email Error:',
        error
      );

      this.n.push(
        'mail.fail',
        'error'
      );

      return false;
    }
  }
}
