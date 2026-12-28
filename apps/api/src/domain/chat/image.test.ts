import { describe, expect, it } from 'vitest';
import { MAX_IMAGE_BYTES, inspectImage } from './image.js';

const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
const webp = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
const svg = new TextEncoder().encode('<svg onload="alert(1)"></svg>');

describe('inspectImage', () => {
  it('reconnaît le format grâce aux premiers octets, pas au nom du fichier', () => {
    expect(inspectImage(png)).toEqual({ ok: true, value: { mime: 'image/png', size: 10 } });
    expect(inspectImage(jpeg)).toMatchObject({ ok: true, value: { mime: 'image/jpeg' } });
    expect(inspectImage(webp)).toMatchObject({ ok: true, value: { mime: 'image/webp' } });
  });

  it('refuse le SVG et tout ce qui n’est pas une image connue', () => {
    expect(inspectImage(svg)).toEqual({ ok: false, error: 'IMAGE_TYPE_NOT_ALLOWED' });
  });

  it('refuse une image vide ou trop lourde', () => {
    expect(inspectImage(new Uint8Array())).toEqual({ ok: false, error: 'IMAGE_EMPTY' });
    const big = new Uint8Array(MAX_IMAGE_BYTES + 1);
    big.set(png);
    expect(inspectImage(big)).toEqual({ ok: false, error: 'IMAGE_TOO_LARGE' });
  });
});
