import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { catchError, finalize, map, of, switchMap } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { JobLevel } from '../../core/models/job-level.model';
import { HelperService } from '../../core/services/helper.service';
import { JobService } from '../../core/services/job.service';
import { MasterLookupService } from '../../core/services/master-lookup.service';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';

@Component({
  selector: 'app-job-create',
  imports: [ReactiveFormsModule, RouterLink, NzButtonModule, NzFormModule, NzInputModule, NzInputNumberModule, NzSelectModule, DotLoader],
  templateUrl: './job-create.component.html',
  styleUrl: './job-create.component.scss',
})
export class JobCreate {
  private readonly router = inject(Router);
  private readonly helper = inject(HelperService);
  private readonly jobService = inject(JobService);
  private readonly masterLookupService = inject(MasterLookupService);

  protected readonly maxTagCount = ConstantExtension.MAX_TAG_COUNT;
  protected readonly departments = this.masterLookupService.getLookup('department');
  protected readonly workModes = this.masterLookupService.getLookup('workMode');
  protected readonly employmentTypes = this.masterLookupService.getLookup('employmentType');
  protected readonly experienceLevels = this.masterLookupService.getLookup('experience');
  protected readonly jobLevels = this.masterLookupService.getLookup('jobLevel');
  protected readonly skills = this.masterLookupService.getLookup('skill');
  protected readonly perks = this.masterLookupService.getLookup('perk');
  protected readonly loading = signal(false);
  protected readonly writing = signal(false);

  protected readonly form = inject(NonNullableFormBuilder).group({
    title: ['', [Validators.required]],
    department: ['Engineering', [Validators.required]],
    location: ['', [Validators.required]],
    workMode: ['Hybrid', [Validators.required]],
    employmentType: ['Full-time', [Validators.required]],
    experience: ['2–5 years', [Validators.required]],
    // No default, so HR always chooses. The AI's questions get easier or harder from it.
    level: [null as JobLevel | null, [Validators.required]],
    salary: [''],
    openings: [1, [Validators.required]],
    perks: [[] as string[]],
    skills: [[] as string[], [Validators.required]],
    description: ['', [Validators.required, Validators.minLength(40)]],
    requirements: ['', [Validators.required]],
  });

  protected fillSample(): void {
    this.form.setValue({
      title: 'DevOps Engineer',
      department: 'Engineering',
      location: 'Hyderabad',
      workMode: 'Hybrid',
      employmentType: 'Full-time',
      experience: '2–5 years',
      level: 'mid',
      salary: '₹12–18 lakh a year',
      openings: 2,
      perks: ['Health cover', 'Learning budget', 'Flexible hours'],
      skills: ['Docker', 'AWS', 'Kafka', 'PostgreSQL'],
      description: 'You will keep our booking platform running and make releases faster and safer for six engineering teams.',
      requirements: '2 or more years running services on AWS\nComfortable with Docker and Linux\nYou have handled a live incident',
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.helper.showErrors(this.form);
      return;
    }
    this.loading.set(true);
    const value = this.form.getRawValue();
    this.jobService
      .createJob({
        ...value,
        salary: value.salary || 'Not shared',
        requirements: value.requirements.split('\n').map((line) => line.trim()).filter((line) => line),
        status: 'draft',
        postedOn: null,
        closesOn: null,
        hiringManager: ConstantExtension.ADMIN_NAME,
        responsibilities: [],
        steps: [
          { id: 's1', type: 'assessment', name: `${value.title} assessment`, description: '10 questions, 10 minutes', passMark: 8 },
          { id: 's2', type: 'ai-interview', name: 'AI interview', description: '15 minutes by video', passMark: 7.5 },
        ],
        shortlistSize: 2,
      })
      .pipe(
        switchMap((job) => {
          this.writing.set(true);
          // The job is saved already. Without AI questions, HR can still write them on the next pages.
          return this.jobService.writeAllQuestions(job.id).pipe(catchError(() => of(undefined)), map(() => job));
        }),
        finalize(() => {
          this.loading.set(false);
          this.writing.set(false);
        }),
      )
      .subscribe((job) => void this.router.navigate(['/admin/jobs', job.id, 'flow']));
  }
}
