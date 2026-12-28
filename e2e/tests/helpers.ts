import { type Page, test as base, expect } from '@playwright/test';

export const ACCOUNTS = {
  direction: { email: 'direction@animtech.test', password: 'Direction123!' },
  lea: { email: 'lea@animtech.test', password: 'Animateur123!' },
  karim: { email: 'karim@animtech.test', password: 'Animateur123!' },
} as const;

type Account = { email: string; password: string };

export async function login(page: Page, account: Account): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Mot de passe').fill(account.password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/activities$/);
}

export const test = base.extend<{ openAs: (account: Account) => Promise<Page> }>({
  openAs: async ({ browser }, use) => {
    const contexts: Awaited<ReturnType<typeof browser.newContext>>[] = [];
    await use(async (account) => {
      const context = await browser.newContext();
      contexts.push(context);
      const page = await context.newPage();
      await login(page, account);
      return page;
    });
    await Promise.all(contexts.map((c) => c.close()));
  },
});

export async function joinRoom(page: Page, title: string): Promise<void> {
  await page.getByRole('link', { name: new RegExp(title) }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
}

export const members = (page: Page) => page.getByLabel('Membres en ligne');
export const messages = (page: Page) => page.getByLabel('Messages');

export async function say(page: Page, text: string): Promise<void> {
  await page.getByLabel('Message', { exact: true }).fill(text);
  await page.getByRole('button', { name: 'Envoyer' }).click();
}
