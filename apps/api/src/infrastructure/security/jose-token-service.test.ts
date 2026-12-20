import { describe, expect, it } from 'vitest';
import { JoseTokenService } from './jose-token-service.js';

const secret = 'a'.repeat(32);

describe('JoseTokenService', () => {
  it('relit les informations du jeton qu’il a signé', async () => {
    const service = new JoseTokenService(secret, 60);
    const token = await service.issue({ userId: 'u1', role: 'direction' });
    expect(await service.verify(token)).toEqual({ userId: 'u1', role: 'direction' });
  });

  it('refuse un jeton signé avec une autre clé', async () => {
    const token = await new JoseTokenService('b'.repeat(32), 60).issue({ userId: 'u1', role: 'animateur' });
    expect(await new JoseTokenService(secret, 60).verify(token)).toBeNull();
  });
});
