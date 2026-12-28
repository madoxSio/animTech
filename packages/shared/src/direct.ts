import type { RoomMember } from './chat.js';

export interface DirectMessage {
  id: string;
  from: RoomMember;
  toId: string;
  content: string;
  sentAt: string;
}

export interface Contact {
  id: string;
  displayName: string;
  role: 'animateur' | 'direction';
  unread: number;
}

export interface Conversation {
  contact: RoomMember;
  messages: DirectMessage[];
}
