import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { MessageRepository, StoredImage } from '../ports/message-repository.js';
import type { RoomBanRepository } from '../ports/room-ban-repository.js';

export class GetMessageImage {
  constructor(
    private readonly messages: MessageRepository,
    private readonly bans: RoomBanRepository,
  ) {}

  async execute(
    user: User,
    messageId: string,
  ): Promise<Result<StoredImage, 'IMAGE_NOT_FOUND' | 'ROOM_BANNED'>> {
    const image = await this.messages.findImage(messageId);
    if (!image) return fail('IMAGE_NOT_FOUND');
    if (await this.bans.isBanned(image.roomId, user.id)) return fail('ROOM_BANNED');
    return ok(image);
  }
}
