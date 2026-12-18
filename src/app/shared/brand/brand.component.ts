import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Hajiri's two people and bowl, mirrored, so the two products read as one family. */
@Component({
  selector: 'app-brand',
  imports: [RouterLink],
  template: `
    <a [routerLink]="link()">
      <svg viewBox="0 0 870 818" aria-hidden="true">
        <circle cx="201" cy="235" r="120" fill="#00e8a2" />
        <circle cx="669" cy="173" r="173" fill="#6666f2" />
        <path d="M0 422h397v396A397 396 0 0 1 0 422z" fill="#ffa408" />
        <path d="M474 422h396a396 396 0 0 1-396 396z" fill="#ff3736" />
      </svg>
      Hiring Portal Demo
    </a>
  `,
  styles: `
    a { display: inline-flex; align-items: center; gap: 9px; color: #000; font-size: 18px; font-weight: 700; line-height: 1; white-space: nowrap; transition: none; }
    svg { width: 32px; height: 30px; }
  `,
})
export class Brand {
  readonly link = input('/');
}
