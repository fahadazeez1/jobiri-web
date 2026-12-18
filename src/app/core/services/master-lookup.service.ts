import { Injectable, inject } from '@angular/core';
import { LookupType } from '../models/app-content.model';
import { LookupItem } from '../models/lookup-item.model';
import { ContentService } from './content.service';

@Injectable({ providedIn: 'root' })
export class MasterLookupService {
  private readonly contentService = inject(ContentService);

  getLookup(type: LookupType): LookupItem[] {
    return this.contentService.content().lookups[type];
  }
}
