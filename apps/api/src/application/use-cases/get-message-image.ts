import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import { type ImageStorage, type StoredImage, messageImageKey } from '../ports/image-storage.js';
import type { MessageRepository } from '../ports/message-repository.js';
import type { RoomBanRepository } from '../ports/room-ban-repository.js';

export class GetMessageImage {
  constructor(
    private readonly messages: MessageRepository,
    private readonly images: ImageStorage,
    private readonly bans: RoomBanRepository,
  ) {}

  async execute(
    user: User,
    messageId: string,
  ): Promise<Result<StoredImage, 'IMAGE_NOT_FOUND' | 'ROOM_BANNED'>> {
    const message = await this.messages.findById(messageId);
    if (!message?.image) return fail('IMAGE_NOT_FOUND');
    if (await this.bans.isBanned(message.roomId, user.id)) return fail('ROOM_BANNED');
    const image = await this.images.get(messageImageKey(message.id));
    return image ? ok(image) : fail('IMAGE_NOT_FOUND');
  }
}
