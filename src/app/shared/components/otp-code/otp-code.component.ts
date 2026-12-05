
import {
  Component,
  DestroyRef,
  OnInit,
  inject,
  input,
  output,
  signal
} from '@angular/core';

import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  OtpPurpose,
  OtpService,
  SendResult
} from '../../../core/services/otp.service';

import { TPipe } from '../../pipes/t.pipe';

@Component({
  selector: 'qm-otp-code',
  imports: [ReactiveFormsModule, TPipe],
  templateUrl: './otp-code.component.html',
  styleUrl: './otp-code.component.scss'
})
export class OtpCodeComponent implements OnInit {

  purpose = input.required<OtpPurpose>();
  email = input.required<string>();
  deliver = input(true);

  verified = output<void>();
  back = output<void>();

  private otp = inject(OtpService);
  private destroyRef = inject(DestroyRef);

  code = new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.pattern(/^\d{6}$/)
    ]
  });

  form = new FormGroup({
    code: this.code
  });

  busy = signal(false);
  wait = signal(0);
  touched = signal(false);

  error = signal<{
    k: string;
    p?: Record<string, string | number>
  } | null>(null);

  info = signal(false);

  // Initialisation après réception des Inputs Angular
  ngOnInit(): void {

    const tick = () => {
      this.wait.set(
        this.otp.cooldownLeft(
          this.purpose(),
          this.email()
        )
      );
    };

    tick();

    const timer = setInterval(tick, 1000);

    this.destroyRef.onDestroy(() => {
      clearInterval(timer);
    });
  }

  /** Garde uniquement les chiffres du code OTP */
  clean(): void {
    const value = this.code.value
      .replace(/\D/g, '')
      .slice(0, 6);

    if (value !== this.code.value) {
      this.code.setValue(value);
    }
  }

  /** Vérification du code */
  async verify(): Promise<void> {

    this.info.set(false);

    if (this.code.invalid) {
      this.touched.set(true);
      this.error.set({
        k: 'otp.err.format'
      });
      return;
    }

    this.busy.set(true);

    const result = await this.otp.verify(
      this.purpose(),
      this.email(),
      this.code.value
    );

    this.busy.set(false);

    if (result === 'ok') {
      this.error.set(null);
      this.verified.emit();
    } else {
      this.error.set({
        k: 'forgot.err.' +
          (result === 'none' ? 'bad' : result)
      });
    }
  }

  /** Renvoi du code OTP */
  async resend(): Promise<void> {

    if (this.busy() || this.wait() > 0) {
      return;
    }

    this.busy.set(true);
    this.info.set(false);

    const result: SendResult = await this.otp.send(
      this.purpose(),
      this.email(),
      this.deliver()
    );

    this.busy.set(false);

    this.wait.set(
      this.otp.cooldownLeft(
        this.purpose(),
        this.email()
      )
    );

    if (result.ok) {

      this.error.set(null);
      this.info.set(true);

      this.code.reset('');
      this.touched.set(false);

    } else if (result.reason === 'cooldown') {

      this.error.set({
        k: 'otp.err.cooldown',
        p: { s: result.waitSec }
      });

    } else if (result.reason === 'limit') {

      this.error.set({
        k: 'otp.err.limit',
        p: {
          m: Math.max(
            1,
            Math.ceil(result.waitSec / 60)
          )
        }
      });
    }
  }
}
