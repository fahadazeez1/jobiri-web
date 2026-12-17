import { Component, computed, inject, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { FormQuestion } from '../../core/models/form-question.model';
import { FormValue, FormValues } from '../../core/models/form-value.model';
import { FormService } from '../../core/services/form.service';

/** Shows HR's form. The candidate page and HR's preview both use it, so they always match. */
@Component({
  selector: 'app-form-fields',
  imports: [FormsModule, NzInputModule, NzInputNumberModule],
  templateUrl: './form-fields.component.html',
  styleUrl: './form-fields.component.scss',
})
export class FormFields {
  private readonly formService = inject(FormService);

  readonly questions = input.required<FormQuestion[]>();
  readonly values = model.required<FormValues>();
  readonly showErrors = input(false);

  protected readonly rows = computed(() =>
    this.questions().map((question) => {
      const value = this.values()[question.id] ?? null;
      const chosen = new Set(Array.isArray(value) ? value : [value]);
      return {
        question,
        value,
        number: typeof value === 'number' ? value : null,
        fieldId: `field-${question.id}`,
        choices: this.formService.choices(question).map((name) => ({ name, chosen: chosen.has(name) })),
        missing: this.showErrors() && this.formService.isMissing(question, value),
      };
    }),
  );

  protected set(id: string, value: FormValue): void {
    this.values.update((values) => ({ ...values, [id]: value }));
  }

  protected toggle(id: string, choice: string): void {
    const current = this.values()[id];
    const list = Array.isArray(current) ? current : [];
    this.set(id, list.includes(choice) ? list.filter((item) => item !== choice) : [...list, choice]);
  }
}
