import { Injectable, computed, inject } from '@angular/core';
import { ContentService } from './content.service';

@Injectable({ providedIn: 'root' })
export class BillingService {
  private readonly content = inject(ContentService).content;
  readonly plans = computed(() => this.content().plans);
  readonly invoices = computed(() => this.content().invoices);
}
