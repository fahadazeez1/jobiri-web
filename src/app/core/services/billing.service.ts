import { Injectable } from '@angular/core';
import { INVOICES, PLANS } from '../data/mock-data';
import { Invoice } from '../models/invoice.model';
import { Plan } from '../models/plan.model';

@Injectable({ providedIn: 'root' })
export class BillingService {
  readonly plans: Plan[] = PLANS;
  readonly invoices: Invoice[] = INVOICES;
}
