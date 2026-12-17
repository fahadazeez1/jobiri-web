import { Component, computed, inject, input } from '@angular/core';
import { HelperService } from '../../core/services/helper.service';

@Component({
  selector: 'app-avatar',
  template: `<span [class]="toneClass()" [style.width.px]="size()" [style.height.px]="size()" [style.font-size.px]="size() * 0.36" aria-hidden="true">{{ initials() }}</span>`,
  styles: `
    :host { display: inline-flex; flex: none; }
    span { display: grid; place-items: center; border-radius: 50%; background: var(--tone-soft); color: var(--tone); font-weight: 600; letter-spacing: 0; }
  `,
})
export class Avatar {
  private readonly helper = inject(HelperService);
  readonly name = input.required<string>();
  readonly size = input(40);
  protected readonly initials = computed(() => this.helper.initials(this.name()));
  protected readonly toneClass = computed(() => `tone-${this.helper.toneOf(this.name())}`);
}
