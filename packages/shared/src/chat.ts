import type { Contact, Conversation, DirectMessage } from './direct.js';
import type { ActivityRoster, EnrollmentChange, EnrollmentPayload } from './enrollment.js';

export interface ChatMessage {
  id: string;
  roomId: string;
  author: { id: string; displayName: string };
  content: string;
  sentAt: string;
  image: { url: string; mime: string } | null;
}

export interface RoomMember {
  id: string;
  displayName: string;
}

export interface RoomSnapshot {
  roomId: string;
  history: ChatMessage[];
  members: RoomMember[];
  roster: ActivityRoster;
  banned: RoomMember[];
}

export interface KickPayload {
  roomId: string;
  userId: string;
  reason?: string;
}

export interface RoomKicked {
  roomId: string;
  by: RoomMember;
  reason: string | null;
}

export interface RoomTyping {
  roomId: string;
  user: RoomMember;
  typing: boolean;
}

export type Ack<T> = { ok: true; data: T } | { ok: false; error: string };

export interface ClientToServerEvents {
  'room:join': (payload: { roomId: string; since?: string }, ack: (res: Ack<RoomSnapshot>) => void) => void;
  'room:leave': (payload: { roomId: string }) => void;
  'room:typing': (payload: { roomId: string; typing: boolean }) => void;
  'room:message': (
    payload: { roomId: string; content: string },
    ack: (res: Ack<ChatMessage>) => void,
  ) => void;
  'room:image': (
    payload: { roomId: string; data: ArrayBuffer; caption?: string },
    ack: (res: Ack<ChatMessage>) => void,
  ) => void;
  'enrollment:add': (payload: EnrollmentPayload, ack: (res: Ack<EnrollmentChange>) => void) => void;
  'enrollment:remove': (payload: EnrollmentPayload, ack: (res: Ack<EnrollmentChange>) => void) => void;
  'dm:contacts': (ack: (res: Ack<Contact[]>) => void) => void;
  'dm:history': (payload: { withUserId: string }, ack: (res: Ack<Conversation>) => void) => void;
  'dm:send': (payload: { toUserId: string; content: string }, ack: (res: Ack<DirectMessage>) => void) => void;
  'dm:read': (payload: { withUserId: string }) => void;
  'moderation:kick': (payload: KickPayload, ack: (res: Ack<{ banned: RoomMember[] }>) => void) => void;
  'moderation:unban': (
    payload: { roomId: string; userId: string },
    ack: (res: Ack<{ banned: RoomMember[] }>) => void,
  ) => void;
}

export interface ServerToClientEvents {
  'room:message': (message: ChatMessage) => void;
  'room:presence': (payload: { roomId: string; members: RoomMember[] }) => void;
  'room:typing': (payload: RoomTyping) => void;
  'enrollment:changed': (payload: EnrollmentChange) => void;
  'room:kicked': (payload: RoomKicked) => void;
  'dm:message': (message: DirectMessage) => void;
  'dm:read': (payload: { withUserId: string }) => void;
}
