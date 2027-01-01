import { expect, test } from '@playwright/test';

test('les icônes du raccourci mobile sont servies sans être connecté', async ({ page, request }) => {
  await page.goto('/login');
  const href = async (rel: string) =>
    (await page.locator(`link[rel="${rel}"]`).first().getAttribute('href'))!;

  const manifest = await request.get(await href('manifest'), { maxRedirects: 0 });
  expect(manifest.status()).toBe(200);
  const { icons } = (await manifest.json()) as { icons: { src: string }[] };
  expect(icons).toHaveLength(3);

  for (const src of [await href('apple-touch-icon'), ...icons.map((icon) => icon.src)]) {
    const res = await request.get(src, { maxRedirects: 0 });
    expect(res.status(), src).toBe(200);
    expect(res.headers()['content-type'], src).toBe('image/png');
  }
});
