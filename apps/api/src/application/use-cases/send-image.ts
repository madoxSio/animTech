import { type ImageError, inspectImage } from '../../domain/chat/image.js';
import { type Message, type MessageError, createMessage } from '../../domain/chat/message.js';
import { type Result, fail } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { Clock } from '../ports/clock.js';
import type { IdGenerator } from '../ports/id-generator.js';
import { type ImageStorage, messageImageKey } from '../ports/image-storage.js';
import type { MessageRepository } from '../ports/message-repository.js';
import type { PresenceStore } from '../ports/presence-store.js';

export type SendImageError = ImageError | MessageError | 'NOT_IN_ROOM';

export class SendImage {
  constructor(
    private readonly messages: MessageRepository,
    private readonly images: ImageStorage,
    private readonly presence: PresenceStore,
    private readonly newId: IdGenerator,
    private readonly now: Clock,
  ) {}

  async execute(
    user: User,
    roomId: string,
    bytes: Uint8Array,
    caption = '',
  ): Promise<Result<Message, SendImageError>> {
    const members = await this.presence.members(roomId);
    if (!members.includes(user.id)) return fail('NOT_IN_ROOM');

    const image = inspectImage(bytes);
    if (!image.ok) return image;

    const result = createMessage({
      id: this.newId(),
      roomId,
      authorId: user.id,
      content: caption,
      sentAt: this.now(),
      image: image.value,
    });
    if (!result.ok) return result;

    await this.images.put(messageImageKey(result.value.id), { mime: image.value.mime, bytes });
    await this.messages.save(result.value);
    return result;
  }
}
