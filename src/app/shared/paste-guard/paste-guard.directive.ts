import { Directive, input, output } from '@angular/core';
import { ConstantExtension } from '../../core/constants/constant-extension';

export interface PasteGuardEvent {
  label: string;
  characters: number;
  /** The start of the text, so HR can see what it was. */
  sample: string;
}

const SAMPLE_LENGTH = 60;

/** Put this around a test. It reports copied questions, pasted or dropped text, and text that appears all at once. */
@Directive({
  selector: '[appPasteGuard]',
  host: {
    '(copy)': 'onCopy($event)',
    '(cut)': 'onCopy($event)',
    '(paste)': 'onInsert($event, $event.clipboardData)',
    '(drop)': 'onInsert($event, $event.dataTransfer)',
    '(beforeinput)': 'onBeforeInput($event)',
  },
})
export class PasteGuard {
  readonly blockPaste = input(true);
  readonly caught = output<PasteGuardEvent>();

  /** Moving your own code around is fine. */
  private ownText = '';

  protected onCopy(event: Event): void {
    const field = event.target;
    if (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement) {
      this.ownText = field.value.slice(field.selectionStart ?? 0, field.selectionEnd ?? 0);
      return;
    }
    this.report('Copied the question', document.getSelection()?.toString() ?? '');
  }

  protected onInsert(event: Event, data: DataTransfer | null): void {
    const text = this.clean(data?.getData('text/plain') ?? '');
    if (!text || text === this.clean(this.ownText)) {
      return;
    }
    if (this.blockPaste()) {
      event.preventDefault();
    }
    this.report(this.blockPaste() ? 'Tried to paste' : 'Pasted text', text);
  }

  /** Catches tools that type a whole answer in one go. */
  protected onBeforeInput(event: InputEvent): void {
    const fromPaste = event.inputType === 'insertFromPaste' || event.inputType === 'insertFromDrop';
    const text = event.data ?? '';
    if (!fromPaste && text.length >= ConstantExtension.SUDDEN_TEXT_LENGTH) {
      if (this.blockPaste()) {
        event.preventDefault();
      }
      this.report('Added text all at once', text);
    }
  }

  private report(label: string, text: string): void {
    const sample = text.trim().replace(/\s+/g, ' ');
    if (sample) {
      this.caught.emit({ label, characters: text.length, sample: sample.slice(0, SAMPLE_LENGTH) });
    }
  }

  private clean(text: string): string {
    return text.replace(/\r\n/g, '\n');
  }
}
