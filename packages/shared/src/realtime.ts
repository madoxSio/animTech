import { z } from 'zod';
import type { ActivitySummary } from './activity.js';
import type { RoomMember } from './chat.js';

export interface NewsItem {
  id: string;
  title: string;
  body: string;
  publishedAt: string;
}

export const PublishNewsRequestSchema = z.object({
  title: z.string(),
  body: z.string(),
});
export type PublishNewsRequest = z.infer<typeof PublishNewsRequestSchema>;

export type NotificationKind = 'message' | 'enrollment' | 'news' | 'moderation' | 'planning' | 'infirmary';

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  text: string;
  link: string;
  createdAt: string;
  read: boolean;
}

export interface NotificationsSnapshot {
  items: NotificationItem[];
  unread: number;
}

export interface DashboardActivity extends ActivitySummary {
  present: number;
  messagesToday: number;
}

export interface DashboardSnapshot {
  generatedAt: string;
  online: RoomMember[];
  activities: DashboardActivity[];
}

export interface ServerSentEvents {
  'news:snapshot': NewsItem[];
  news: NewsItem;
  'notifications:snapshot': NotificationsSnapshot;
  notification: NotificationItem;
  'notifications:read': Record<string, never>;
  dashboard: DashboardSnapshot;
  'planning:changed': { weekStart: string };
  'infirmary:changed': Record<string, never>;
}

export type ServerSentEventName = keyof ServerSentEvents;
