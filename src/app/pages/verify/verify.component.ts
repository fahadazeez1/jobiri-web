import { Component, inject, input, signal } from '@angular/core';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { delay, of } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { ApplicationFlowService } from '../../core/services/application-flow.service';
import { ApplicationService } from '../../core/services/application.service';
import { CandidateService } from '../../core/services/candidate.service';
import { HelperService } from '../../core/services/helper.service';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';

const SAMPLE_NAMES = ['Riya Kapoor', 'Arjun Nair', 'Meera Joshi', 'Kabir Sethi', 'Ananya Rao'];

@Component({
  selector: 'app-verify',
  imports: [FormsModule, ReactiveFormsModule, NzButtonModule, NzFormModule, NzInputModule, DotLoader],
  templateUrl: './verify.component.html',
  styleUrl: './verify.component.scss',
})
export class Verify {
  private readonly router = inject(Router);
  private readonly helper = inject(HelperService);
  private readonly candidateService = inject(CandidateService);
  private readonly applicationService = inject(ApplicationService);
  private readonly flow = inject(ApplicationFlowService);

  readonly jobId = input.required<string>();

  protected readonly demoOtp = ConstantExtension.DEMO_OTP;
  protected readonly otpLength = ConstantExtension.OTP_LENGTH;
  protected readonly codeSent = signal(false);
  /** This email already has an application. They continue it, and cannot take a step twice. */
  protected readonly returning = signal(false);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly code = signal('');

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^\+?[0-9 ]{10,16}$/)]],
  });

  protected fillSample(): void {
    this.form.setValue({ ...this.nextSamplePerson(), phone: '+91 90000 12345' });
  }

  protected sendCode(): void {
    if (this.form.invalid) {
      this.helper.showErrors(this.form);
      return;
    }
    this.error.set('');
    this.wait(() => {
      this.returning.set(!!this.candidateService.findByEmail(this.jobId(), this.form.getRawValue().email));
      this.codeSent.set(true);
    });
  }

  protected verify(): void {
    this.error.set('');
    this.wait(() => {
      if (this.code() !== this.demoOtp) {
        this.error.set('That code is not correct. Check it and try again.');
        return;
      }
      const { name, email, phone } = this.form.getRawValue();
      const earlier = this.candidateService.findByEmail(this.jobId(), email);
      this.applicationService.start(this.jobId(), earlier?.name ?? name, email, phone, earlier?.id ?? null);
      void this.router.navigate(['/apply', this.jobId(), this.flow.nextPage()]);
    });
  }

  protected changeEmail(): void {
    this.codeSent.set(false);
    this.code.set('');
    this.error.set('');
  }

  /** Each person gets one attempt, so every try needs someone new. */
  private nextSamplePerson(): { name: string; email: string } {
    for (let attempt = 0; ; attempt++) {
      const name = SAMPLE_NAMES[attempt % SAMPLE_NAMES.length];
      const round = Math.floor(attempt / SAMPLE_NAMES.length);
      const email = `${name.toLowerCase().replace(' ', '.')}${round || ''}@example.com`;
      if (!this.candidateService.findByEmail(this.jobId(), email)) {
        return { name, email };
      }
    }
  }

  private wait(next: () => void): void {
    this.loading.set(true);
    of(true)
      .pipe(delay(ConstantExtension.MOCK_DELAY_MS))
      .subscribe(() => {
        this.loading.set(false);
        next();
      });
  }
}
