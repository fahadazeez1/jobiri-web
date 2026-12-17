import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { delay, of } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { HelperService } from '../../core/services/helper.service';
import { AuthAside } from '../../shared/auth-aside/auth-aside.component';
import { Brand } from '../../shared/brand/brand.component';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, NzButtonModule, NzFormModule, NzIconModule, NzInputModule, NzSelectModule, AuthAside, Brand, DotLoader],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
})
export class Register {
  private readonly router = inject(Router);
  private readonly helper = inject(HelperService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly step = signal<'company' | 'team'>('company');
  protected readonly loading = signal(false);
  protected readonly roles = ['HR admin', 'Recruiter', 'Interviewer'];

  protected readonly companyForm = this.fb.group({
    company: ['', [Validators.required]],
    name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  protected readonly teamForm = this.fb.group({
    members: this.fb.array([this.newMember()]),
  });

  protected get members() {
    return this.teamForm.controls.members;
  }

  protected submitCompany(): void {
    if (this.companyForm.invalid) {
      this.helper.showErrors(this.companyForm);
      return;
    }
    this.save(() => this.step.set('team'));
  }

  protected submitTeam(): void {
    if (this.teamForm.invalid) {
      this.helper.showErrors(this.teamForm);
      return;
    }
    this.save(() => void this.router.navigate(['/admin/dashboard']));
  }

  protected addMember(): void {
    this.members.push(this.newMember());
  }

  protected removeMember(index: number): void {
    this.members.removeAt(index);
  }

  private newMember() {
    return this.fb.group({ email: ['', [Validators.email]], role: ['Recruiter'] });
  }

  private save(next: () => void): void {
    this.loading.set(true);
    of(true)
      .pipe(delay(ConstantExtension.MOCK_DELAY_MS))
      .subscribe(() => {
        this.loading.set(false);
        next();
      });
  }
}
