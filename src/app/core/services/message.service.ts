import { Injectable, computed, inject } from '@angular/core';
import { CONVERSATIONS } from '../data/mock-activity';
import { ChatMessage, Conversation } from '../models/conversation.model';
import { DemoStoreService } from './demo-store.service';

/** Chats between HR and candidates. Nothing is really sent in the prototype. */
@Injectable({ providedIn: 'root' })
export class MessageService {
  private readonly state = inject(DemoStoreService).savedSignal<Conversation[]>('conversations', CONVERSATIONS);

  /** Newest chat first. */
  readonly conversations = computed(() =>
    [...this.state()].sort((first, second) => this.lastTime(second).localeCompare(this.lastTime(first))),
  );
  readonly unreadCount = computed(() => this.state().filter((chat) => chat.unread).length);

  find(candidateId: string): Conversation | undefined {
    return this.state().find((chat) => chat.candidateId === candidateId);
  }

  markRead(candidateId: string): void {
    if (this.find(candidateId)?.unread) {
      this.state.update((chats) => chats.map((chat) => (chat.candidateId === candidateId ? { ...chat, unread: false } : chat)));
    }
  }

  send(candidateIds: string[], text: string): void {
    const message: ChatMessage = { from: 'hr', text: text.trim(), at: new Date().toISOString() };
    const wanted = new Set(candidateIds);
    this.state.update((chats) => {
      const existing = new Set(chats.map((chat) => chat.candidateId));
      const started = candidateIds
        .filter((id) => !existing.has(id))
        .map((candidateId): Conversation => ({ candidateId, unread: false, messages: [message] }));
      const updated = chats.map((chat) => (wanted.has(chat.candidateId) ? { ...chat, messages: [...chat.messages, message] } : chat));
      return [...started, ...updated];
    });
  }

  private lastTime(chat: Conversation): string {
    return chat.messages.at(-1)?.at ?? '';
  }
}
