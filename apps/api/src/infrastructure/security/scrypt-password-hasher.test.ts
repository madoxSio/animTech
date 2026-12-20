import { describe, expect, it } from 'vitest';
import { ScryptPasswordHasher } from './scrypt-password-hasher.js';

describe('ScryptPasswordHasher', () => {
  const hasher = new ScryptPasswordHasher();

  it('vérifie le bon mot de passe et refuse un autre', async () => {
    const hash = await hasher.hash('Animateur123!');
    expect(hash).not.toContain('Animateur123!');
    expect(await hasher.verify('Animateur123!', hash)).toBe(true);
    expect(await hasher.verify('autre', hash)).toBe(false);
  });
});
