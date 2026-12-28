import { type News, type NewsError, createNews } from '../../domain/news/news.js';
import { createNotification } from '../../domain/notification/notification.js';
import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { Clock } from '../ports/clock.js';
import type { EventBus } from '../ports/event-bus.js';
import type { IdGenerator } from '../ports/id-generator.js';
import type { NewsRepository } from '../ports/news-repository.js';
import type { NotificationRepository } from '../ports/notification-repository.js';
import type { UserRepository } from '../ports/user-repository.js';

export type PublishNewsError = NewsError | 'FORBIDDEN';

export class PublishNews {
  constructor(
    private readonly news: NewsRepository,
    private readonly users: UserRepository,
    private readonly notifications: NotificationRepository,
    private readonly bus: EventBus,
    private readonly newId: IdGenerator,
    private readonly now: Clock,
  ) {}

  async execute(
    author: User,
    input: { title: string; body: string },
  ): Promise<Result<News, PublishNewsError>> {
    if (author.role !== 'direction') return fail('FORBIDDEN');

    const result = createNews({ ...input, id: this.newId(), authorId: author.id, publishedAt: this.now() });
    if (!result.ok) return result;
    const news = result.value;
    await this.news.save(news);

    const recipients = (await this.users.listIds()).filter((id) => id !== author.id);
    const notifications = recipients.map((userId) =>
      createNotification({
        id: this.newId(),
        userId,
        kind: 'news',
        text: `Nouvelle annonce : ${news.title}`,
        link: '/news',
        createdAt: news.publishedAt,
      }),
    );
    await this.notifications.saveMany(notifications);

    await this.bus.publish({ type: 'news.published', news });
    await Promise.all(
      notifications.map((notification) => this.bus.publish({ type: 'notification.created', notification })),
    );
    return ok(news);
  }
}
