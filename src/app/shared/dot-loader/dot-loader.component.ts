import { Component } from '@angular/core';

/** Button loading state. The login button is the reference for how to use it. */
@Component({
  selector: 'app-dot-loader',
  template: `<span class="dots" role="status" aria-label="Please wait"><i></i><i></i><i></i></span>`,
  styles: `
    .dots { display: inline-flex; align-items: center; gap: 5px; min-width: 40px; height: 20px; justify-content: center; }
    i { width: 6px; height: 6px; border-radius: 50%; background: currentColor; animation: dot 1s infinite ease-in-out; }
    i:nth-child(2) { animation-delay: 0.15s; }
    i:nth-child(3) { animation-delay: 0.3s; }
    @keyframes dot { 0%, 100% { opacity: 0.25; } 50% { opacity: 1; } }
  `,
})
export class DotLoader {}
