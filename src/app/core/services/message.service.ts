import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Conversation } from '../models/conversation.model';

/** Chats between HR and candidates. They are saved, but no email is sent yet. */
@Injectable({ providedIn: 'root' })
export class MessageService {
  private readonly http = inject(HttpClient);
  private readonly state = signal<Conversation[]>([]);

  /** Newest chat first. */
  readonly conversations = computed(() =>
    [...this.state()].sort((first, second) => this.lastTime(second).localeCompare(this.lastTime(first))),
  );
  readonly unreadCount = computed(() => this.state().filter((chat) => chat.unread).length);

  load(): Observable<Conversation[]> {
    return this.http.get<Conversation[]>('/api/conversations').pipe(tap((chats) => this.state.set(chats)));
  }

  find(candidateId: string): Conversation | undefined {
    return this.state().find((chat) => chat.candidateId === candidateId);
  }

  markRead(candidateId: string): void {
    if (this.find(candidateId)?.unread) {
      this.state.update((chats) => chats.map((chat) => (chat.candidateId === candidateId ? { ...chat, unread: false } : chat)));
      this.http.put<void>(`/api/conversations/${candidateId}/read`, null).subscribe();
    }
  }

  send(candidateIds: string[], text: string): Observable<Conversation[]> {
    return this.http.post<Conversation[]>('/api/conversations/messages', { candidateIds, text }).pipe(
      tap((saved) => {
        const changed = new Set(saved.map((chat) => chat.candidateId));
        this.state.update((chats) => [...saved, ...chats.filter((chat) => !changed.has(chat.candidateId))]);
      }),
    );
  }

  private lastTime(chat: Conversation): string {
    return chat.messages.at(-1)?.at ?? '';
  }
}
