import { Component, computed, inject, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { Candidate } from '../../core/models/candidate.model';
import { ContentService } from '../../core/services/content.service';
import { HelperService } from '../../core/services/helper.service';
import { MessageService } from '../../core/services/message.service';

/** Writes one message to several people. */
@Component({
  selector: 'app-message-dialog',
  imports: [FormsModule, NzButtonModule, NzInputModule, NzModalModule],
  template: `
    <nz-modal [nzVisible]="people().length > 0" [nzTitle]="title()" [nzFooter]="null" (nzOnCancel)="people.set([])">
      <ng-container *nzModalContent>
        <div class="chips">
          @for (template of templates; track template.label) {
            <button nz-button nzSize="small" (click)="text.set(template.value)">{{ template.label }}</button>
          }
        </div>
        <textarea nz-input rows="5" [(ngModel)]="text" aria-label="Message" placeholder="Write your message"></textarea>
        <p class="muted small">Each person gets their own message. Prototype: nothing leaves this browser.</p>
        <div class="actions end">
          <button nz-button (click)="people.set([])">Cancel</button>
          <button nz-button nzType="primary" [disabled]="helper.isEmpty(text())" (click)="send()">Send message</button>
        </div>
      </ng-container>
    </nz-modal>
  `,
  styles: `
    textarea { margin: 12px 0 8px; }
    .end { justify-content: flex-end; margin-top: 16px; }
  `,
})
export class MessageDialog {
  private readonly contentService = inject(ContentService);
  private readonly messageService = inject(MessageService);
  private readonly toast = inject(NzMessageService);
  protected readonly helper = inject(HelperService);

  readonly people = model.required<Candidate[]>();
  readonly sent = output<void>();

  protected readonly templates = this.contentService.content().messageTemplates;
  protected readonly text = signal('');
  protected readonly title = computed(() => {
    const people = this.people();
    return people.length === 1 ? `Message ${people[0].name}` : `Message ${people.length} people`;
  });

  protected send(): void {
    const people = this.people();
    this.messageService.send(people.map((person) => person.id), this.text()).subscribe(() => {
      this.toast.success(people.length === 1 ? `Message sent to ${people[0].name}` : `Message sent to ${people.length} people`);
      this.text.set('');
      this.people.set([]);
      this.sent.emit();
    });
  }
}
