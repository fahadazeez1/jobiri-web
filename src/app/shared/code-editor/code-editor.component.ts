import { Component, computed, input, model } from '@angular/core';

interface Token {
  text: string;
  kind: string;
}

const INDENT = '  ';
const TOKENS =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\b(\d+(?:\.\d+)?)\b|\b(function|return|const|let|var|for|while|do|if|else|of|in|new|class|switch|case|break|continue|true|false|null|undefined|typeof|try|catch|throw|async|await)\b/g;
const KINDS = ['comment', 'string', 'number', 'keyword'];

/** A light code editor: line numbers, colours and Tab to indent. Press Escape, then Tab, to leave it. */
@Component({
  selector: 'app-code-editor',
  template: `
    <div class="lines num" aria-hidden="true">@for (line of lines(); track line) {<span>{{ line }}</span>}</div>
    <div class="code">
      <pre aria-hidden="true">@for (token of tokens(); track $index) {<span [class]="token.kind">{{ token.text }}</span>}{{ '\n' }}</pre>
      @if (!readonly()) {
        <textarea
          [value]="code()" [attr.aria-label]="label()" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off"
          (input)="onInput($event)" (keydown)="onKey($event)"
        ></textarea>
      }
    </div>
  `,
  styles: `
    :host { display: grid; grid-template-columns: auto minmax(0, 1fr); border-radius: 2px; background: #1a1d23; overflow: auto; font: 13.5px/21px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; tab-size: 2; }
    :host:focus-within { outline: 2px solid var(--accent); outline-offset: 2px; }
    .lines { position: sticky; left: 0; z-index: 1; padding: 14px 10px 14px 14px; background: #1a1d23; color: #9ca3af; text-align: right; user-select: none; }
    .lines span { display: block; }
    .code { display: grid; min-width: max-content; }
    pre, textarea { grid-area: 1 / 1; margin: 0; padding: 14px 18px 14px 6px; border: 0; font: inherit; tab-size: inherit; letter-spacing: 0; white-space: pre; }
    pre { color: #e5e7eb; pointer-events: none; overflow: visible; }
    :host(.readonly) pre { pointer-events: auto; }
    textarea { width: 100%; height: 100%; background: transparent; color: transparent; caret-color: #fff; outline: 0; resize: none; overflow: hidden; }
    textarea::selection { background: rgb(102 102 242 / 45%); }
    .comment { color: #9ca3af; font-style: normal; }
    .string { color: #86efac; }
    .number { color: #fcd34d; }
    .keyword { color: #a5b4fc; }
  `,
  host: { '[class.readonly]': 'readonly()' },
})
export class CodeEditor {
  readonly code = model.required<string>();
  readonly label = input('Code');
  readonly readonly = input(false);

  private leaving = false;

  protected readonly lines = computed(() => this.code().split('\n').map((_, index) => index + 1));
  protected readonly tokens = computed(() => this.tokenise(this.code()));

  protected onInput(event: Event): void {
    if (event.target instanceof HTMLTextAreaElement) {
      this.code.set(event.target.value);
    }
  }

  protected onKey(event: KeyboardEvent): void {
    const field = event.target;
    if (event.key === 'Tab' && !event.shiftKey && !this.leaving && field instanceof HTMLTextAreaElement) {
      event.preventDefault();
      field.setRangeText(INDENT, field.selectionStart, field.selectionEnd, 'end');
      this.code.set(field.value);
    }
    this.leaving = event.key === 'Escape';
  }

  private tokenise(code: string): Token[] {
    const tokens: Token[] = [];
    let end = 0;
    for (const match of code.matchAll(TOKENS)) {
      tokens.push({ text: code.slice(end, match.index), kind: '' });
      tokens.push({ text: match[0], kind: KINDS[match.slice(1).findIndex((group) => group !== undefined)] });
      end = match.index + match[0].length;
    }
    return [...tokens, { text: code.slice(end), kind: '' }].filter((token) => token.text);
  }
}
