export interface ChatMessage {
  from: 'hr' | 'candidate';
  text: string;
  at: string;
}

export interface Conversation {
  candidateId: string;
  unread: boolean;
  messages: ChatMessage[];
}
