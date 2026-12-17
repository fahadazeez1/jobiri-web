import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { delay, of } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { HelperService } from '../../core/services/helper.service';
import { AuthAside } from '../../shared/auth-aside/auth-aside.component';
import { Brand } from '../../shared/brand/brand.component';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, NzButtonModule, NzFormModule, NzInputModule, AuthAside, Brand, DotLoader],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class Login {
  private readonly router = inject(Router);
  private readonly helper = inject(HelperService);
  protected readonly loading = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['priya@technova.example', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.helper.showErrors(this.form);
      return;
    }
    this.loading.set(true);
    of(true)
      .pipe(delay(ConstantExtension.MOCK_DELAY_MS))
      .subscribe(() => void this.router.navigate(['/admin/dashboard']));
  }
}
